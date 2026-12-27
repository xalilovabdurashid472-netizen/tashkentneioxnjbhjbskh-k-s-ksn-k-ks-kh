/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  TransmissionMode,
  TurnSignal,
  VehicleSpec,
  WeatherKind,
  WorldCollider,
} from '../shared/types/game';
import {SPAWN_POSE, WORLD_HALF_EXTENT} from './world/worldData';

export interface CarInput {
  throttle: number; // 0..1
  brake: number; // 0..1
  steer: number; // -1 (left) .. +1 (right)
  handbrake: boolean;
  nitro: boolean;
}

export interface VehiclePhysicsState {
  x: number;
  z: number;
  vx: number;
  vz: number;
  heading: number; // radians; 0 = facing -Z (North)
  yawRate: number;
  steerAngle: number;
  wheelSpin: number;
  pitch: number; // chassis suspension pitch
  roll: number; // chassis suspension roll
  rpm: number;
  gear: number; // -1=R, 0=N, 1..6
  speedKmh: number;
  fuel: number; // 0..100
  nitro: number; // 0..100
  damage: number; // 0..100
  engineOn: boolean;
  headlightsOn: boolean;
  handbrakeOn: boolean;
  absActive: boolean;
  espActive: boolean;
  turboBoost: number;
  nitroActive: boolean;
  isDrifting: boolean;
  driftAmount: number;
  brakingVisual: boolean;
  turnSignal: TurnSignal;
  lastImpactStrength: number;
}

export function createInitialVehicleState(): VehiclePhysicsState {
  return {
    x: SPAWN_POSE.x,
    z: SPAWN_POSE.z,
    vx: 0,
    vz: 0,
    heading: SPAWN_POSE.heading,
    yawRate: 0,
    steerAngle: 0,
    wheelSpin: 0,
    pitch: 0,
    roll: 0,
    rpm: 850,
    gear: 1,
    speedKmh: 0,
    fuel: 86,
    nitro: 100,
    damage: 0,
    engineOn: true,
    headlightsOn: true,
    handbrakeOn: false,
    absActive: false,
    espActive: false,
    turboBoost: 0,
    nitroActive: false,
    isDrifting: false,
    driftAmount: 0,
    brakingVisual: false,
    turnSignal: 'off',
    lastImpactStrength: 0,
  };
}

export function stepVehiclePhysics(
  s: VehiclePhysicsState,
  input: CarInput,
  spec: VehicleSpec,
  colliders: WorldCollider[],
  dt: number,
  opts: {
    transmission: TransmissionMode;
    absEnabled: boolean;
    espEnabled: boolean;
    weather: WeatherKind;
  },
): void {
  const safeDt = Math.min(dt, 0.05);
  s.lastImpactStrength = 0;

  // Unit basis vectors: forward = (0,0,-1) rotated by heading around +Y
  const fwdX = -Math.sin(s.heading);
  const fwdZ = -Math.cos(s.heading);
  const rightX = Math.cos(s.heading);
  const rightZ = -Math.sin(s.heading);

  // Decompose current velocity into car local frame
  let vFwd = s.vx * fwdX + s.vz * fwdZ;
  let vLat = s.vx * rightX + s.vz * rightZ;

  // Steering input smoothing (less angle at very high speeds for stability)
  const speedMs = Math.hypot(s.vx, s.vz);
  const maxSteer = 0.52 - Math.min(0.24, speedMs * 0.0055);
  const targetSteer = input.steer * maxSteer;
  const steerLerp = 1 - Math.exp(-10 * safeDt);
  s.steerAngle += (targetSteer - s.steerAngle) * steerLerp;

  const canDrive = s.engineOn && s.fuel > 0.1;
  s.handbrakeOn = input.handbrake;
  const weatherGrip = opts.weather === 'rain' ? 0.78 : opts.weather === 'cloudy' ? 0.94 : 1.0;

  // Nitro boost
  const wantsNitro = input.nitro && s.nitro > 1 && canDrive && input.throttle > 0.1 && s.gear >= 1;
  s.nitroActive = wantsNitro;
  if (wantsNitro) {
    s.nitro = Math.max(0, s.nitro - safeDt * 24);
  } else {
    s.nitro = Math.min(100, s.nitro + safeDt * 4.5);
  }

  // Longitudinal acceleration & braking
  const maxSpeedMs = spec.maxSpeedKmh / 3.6;
  const prevVFwd = vFwd;
  s.absActive = false;
  s.brakingVisual = false;

  if (opts.transmission === 'auto') {
    if (input.brake > 0.1 && vFwd < 0.8 && s.gear !== -1) {
      s.gear = -1;
    } else if (input.throttle > 0.1 && vFwd > -0.8 && s.gear === -1) {
      s.gear = 1;
    }
  }

  if (s.gear === -1) {
    // Reverse gear
    if (canDrive && input.brake > 0.05) {
      vFwd -= input.brake * (spec.accelerationForce * 0.55) * safeDt;
      if (vFwd < -13.5) vFwd = -13.5;
    }
    if (input.throttle > 0.05) {
      s.brakingVisual = true;
      vFwd += input.throttle * spec.brakeForce * safeDt;
      if (vFwd > 0) vFwd = 0;
    }
  } else {
    // Forward gears
    if (canDrive && input.throttle > 0.02) {
      const gearBoost = s.gear === 1 ? 1.25 : s.gear === 2 ? 1.05 : s.gear === 3 ? 0.88 : 0.72;
      const speedFactor = Math.max(0.22, 1 - (Math.abs(vFwd) / (maxSpeedMs * 1.15)) ** 1.4);
      const nitroMult = wantsNitro ? 1.55 : 1.0;
      const force = input.throttle * spec.accelerationForce * gearBoost * speedFactor * nitroMult * weatherGrip;
      vFwd += force * safeDt;
      s.fuel = Math.max(0, s.fuel - safeDt * (0.045 + input.throttle * 0.12 + (wantsNitro ? 0.18 : 0)));
    }
    if (input.brake > 0.02) {
      s.brakingVisual = true;
      let brakeStrength = input.brake * spec.brakeForce;
      if (opts.absEnabled && vFwd > 5 && input.brake > 0.65) {
        s.absActive = true;
        brakeStrength *= 0.94 + Math.sin(performance.now() * 0.055) * 0.06;
      }
      if (vFwd > 0) {
        vFwd = Math.max(0, vFwd - brakeStrength * safeDt);
      } else if (opts.transmission === 'auto' && input.brake > 0.1) {
        s.gear = -1;
      }
    }
  }

  // Handbrake deceleration
  if (input.handbrake) {
    s.brakingVisual = true;
    if (Math.abs(vFwd) > 0.1) {
      vFwd -= Math.sign(vFwd) * 14 * safeDt;
    } else {
      vFwd = 0;
    }
  }

  // Natural rolling resistance + aerodynamic drag
  const rollingDrag = 0.9 + Math.abs(vFwd) * 0.012;
  if (Math.abs(vFwd) > 0.05) {
    vFwd -= Math.sign(vFwd) * rollingDrag * safeDt;
  } else if (input.throttle < 0.02 && input.brake < 0.02) {
    vFwd = 0;
  }

  // Cap top speed
  const cap = wantsNitro ? maxSpeedMs * 1.18 : maxSpeedMs;
  if (vFwd > cap) vFwd += (cap - vFwd) * (1 - Math.exp(-5 * safeDt));

  // Steering & yaw dynamics (bicycle-inspired with slip & drift)
  const dirSign = vFwd >= -0.2 ? 1 : -1;
  const turnFactor = Math.min(1, Math.abs(vFwd) / 6.5);
  const driftBias = input.handbrake ? 1.52 : 1.0;
  // Positive steerAngle (right) decreases heading; negative steerAngle (left) increases heading
  const desiredYaw = -s.steerAngle * 2.35 * turnFactor * dirSign * driftBias;
  const yawResponse = input.handbrake ? 6.5 : 8.5;
  s.yawRate += (desiredYaw - s.yawRate) * (1 - Math.exp(-yawResponse * safeDt));
  s.heading += s.yawRate * safeDt;

  // Lateral grip vs drift slip
  const lateralGripBase = input.handbrake ? 1.65 : 7.8;
  const lateralGrip = lateralGripBase * weatherGrip;
  s.espActive = false;
  let effectiveGrip = lateralGrip;
  if (opts.espEnabled && !input.handbrake && Math.abs(vLat) > 2.2 && Math.abs(vFwd) > 7) {
    s.espActive = true;
    effectiveGrip *= 1.38;
  }
  vLat *= Math.exp(-effectiveGrip * safeDt);

  const slipAngle = Math.abs(vLat);
  s.driftAmount = Math.max(0, Math.min(1, (slipAngle - 1.3) / 6.5));
  s.isDrifting = s.driftAmount > 0.16 && speedMs > 5;

  // Recombine back into world velocity
  const newFwdX = -Math.sin(s.heading);
  const newFwdZ = -Math.cos(s.heading);
  const newRightX = Math.cos(s.heading);
  const newRightZ = -Math.sin(s.heading);

  s.vx = newFwdX * vFwd + newRightX * vLat;
  s.vz = newFwdZ * vFwd + newRightZ * vLat;

  // Integrate world position
  s.x += s.vx * safeDt;
  s.z += s.vz * safeDt;

  // Perimeter soft boundary (keeps player inside Tashkent district)
  const limit = WORLD_HALF_EXTENT - 4;
  if (Math.abs(s.x) > limit) {
    s.x = Math.sign(s.x) * limit;
    s.vx *= -0.3;
    s.lastImpactStrength = Math.max(s.lastImpactStrength, Math.abs(s.vx) * 0.08);
  }
  if (Math.abs(s.z) > limit) {
    s.z = Math.sign(s.z) * limit;
    s.vz *= -0.3;
    s.lastImpactStrength = Math.max(s.lastImpactStrength, Math.abs(s.vz) * 0.08);
  }

  // Collisions against buildings, roundabout island, TV tower, fuel pumps
  const carRadius = 1.68;
  for (const col of colliders) {
    if (col.kind === 'circle' && col.radius) {
      const dx = s.x - col.x;
      const dz = s.z - col.z;
      const dist = Math.hypot(dx, dz);
      const minDist = col.radius + carRadius;
      if (dist < minDist && dist > 0.001) {
        const nx = dx / dist;
        const nz = dz / dist;
        s.x = col.x + nx * minDist;
        s.z = col.z + nz * minDist;
        const vn = s.vx * nx + s.vz * nz;
        if (vn < 0) {
          s.vx -= 1.32 * vn * nx;
          s.vz -= 1.32 * vn * nz;
          s.vx *= 0.82;
          s.vz *= 0.82;
          const impact = Math.abs(vn) / 14;
          s.lastImpactStrength = Math.max(s.lastImpactStrength, impact);
          if (impact > 0.35) {
            s.damage = Math.min(100, s.damage + impact * 2.2);
          }
        }
      }
    } else if (col.kind === 'box' && col.halfW && col.halfD) {
      const closestX = Math.max(col.x - col.halfW, Math.min(s.x, col.x + col.halfW));
      const closestZ = Math.max(col.z - col.halfD, Math.min(s.z, col.z + col.halfD));
      const dx = s.x - closestX;
      const dz = s.z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < carRadius * carRadius) {
        const dist = Math.sqrt(distSq) || 0.001;
        const nx = dx / dist;
        const nz = dz / dist;
        const overlap = carRadius - dist;
        s.x += nx * overlap;
        s.z += nz * overlap;
        const vn = s.vx * nx + s.vz * nz;
        if (vn < 0) {
          s.vx -= 1.35 * vn * nx;
          s.vz -= 1.35 * vn * nz;
          s.vx *= 0.78;
          s.vz *= 0.78;
          const impact = Math.abs(vn) / 14;
          s.lastImpactStrength = Math.max(s.lastImpactStrength, impact);
          if (impact > 0.35) {
            s.damage = Math.min(100, s.damage + impact * 2.6);
          }
        }
      }
    }
  }

  // Update speedometer & automatic gearbox
  s.speedKmh = Math.abs(vFwd) * 3.6;
  const wheelCircumference = 2 * Math.PI * 0.34;
  s.wheelSpin += (vFwd / wheelCircumference) * Math.PI * 2 * safeDt;

  if (opts.transmission === 'auto' && s.gear >= 1) {
    const thresholds = [0, 32, 62, 98, 138, 178];
    let targetGear = 1;
    for (let g = 1; g < thresholds.length; g++) {
      if (s.speedKmh > thresholds[g]) targetGear = g + 1;
    }
    s.gear = targetGear;
  }

  // RPM calculation based on current gear speed ratio
  if (!s.engineOn) {
    s.rpm += (0 - s.rpm) * (1 - Math.exp(-5 * safeDt));
    s.turboBoost = 0;
  } else if (s.gear === 0) {
    const targetRpm = 850 + input.throttle * 4900;
    s.rpm += (targetRpm - s.rpm) * (1 - Math.exp(-7 * safeDt));
    s.turboBoost = Math.max(0, input.throttle - 0.35) * 0.7;
  } else {
    const maxForGear = s.gear === -1 ? 42 : [0, 44, 80, 122, 166, 204, 250][s.gear] || 220;
    const ratio = Math.min(1.04, Math.abs(s.speedKmh) / maxForGear);
    const targetRpm = Math.max(850, 950 + ratio * (spec.redlineRpm - 950) + (wantsNitro ? 450 : 0));
    s.rpm += (targetRpm - s.rpm) * (1 - Math.exp(-9 * safeDt));
    s.turboBoost = Math.max(0, Math.min(1, (s.rpm - 2600) / 3600) * input.throttle + (wantsNitro ? 0.35 : 0));
  }

  // Smooth suspension pitch (accel/brake weight transfer) and cornering roll
  const longAccel = (vFwd - prevVFwd) / safeDt;
  const targetPitch = Math.max(-0.048, Math.min(0.048, -longAccel * 0.0028));
  const targetRoll = Math.max(-0.062, Math.min(0.062, (vLat * 0.005) + s.yawRate * Math.abs(vFwd) * 0.0018));
  const suspLerp = 1 - Math.exp(-8.5 * safeDt);
  s.pitch += (targetPitch - s.pitch) * suspLerp;
  s.roll += (targetRoll - s.roll) * suspLerp;
}
