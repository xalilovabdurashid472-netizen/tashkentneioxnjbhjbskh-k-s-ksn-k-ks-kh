/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import type {CameraMode, WorldCollider} from '../shared/types/game';
import type {VehiclePhysicsState} from './physics';

const _desiredPos = new THREE.Vector3();
const _desiredLook = new THREE.Vector3();
const _smoothedLook = new THREE.Vector3(0, 1.2, 68);

export interface FreeOrbitState {
  yaw: number;
  pitch: number;
  distance: number;
  dragging: boolean;
}

/**
 * Pulls a camera position forward along the ray from the anchor (car or character)
 * so the camera never clips inside buildings or solid structures.
 */
export function avoidBuildingOverlap(
  anchorX: number,
  anchorZ: number,
  desired: THREE.Vector3,
  colliders: WorldCollider[],
  margin = 0.85,
): void {
  if (!colliders.length) return;
  const dx = desired.x - anchorX;
  const dz = desired.z - anchorZ;
  const fullDist = Math.hypot(dx, dz);
  if (fullDist < 0.5) return;

  const steps = 16;
  let safeT = 1;
  for (let s = 1; s <= steps; s++) {
    const t = s / steps;
    const px = anchorX + dx * t;
    const pz = anchorZ + dz * t;
    let blocked = false;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (c.height < 2.5) continue;
      if (c.kind === 'circle') {
        const r = (c.radius || 1) + margin;
        if (Math.hypot(px - c.x, pz - c.z) < r) {
          blocked = true;
          break;
        }
      } else if (c.kind === 'box') {
        const hw = (c.halfW || 1) + margin;
        const hd = (c.halfD || 1) + margin;
        if (Math.abs(px - c.x) < hw && Math.abs(pz - c.z) < hd) {
          blocked = true;
          break;
        }
      }
    }
    if (blocked) {
      safeT = Math.max(0.28, (s - 1) / steps);
      break;
    }
  }

  if (safeT < 1) {
    desired.x = anchorX + dx * safeT;
    desired.z = anchorZ + dz * safeT;
    // Lift gently when tucked closer to a wall so player keeps clear sightline
    desired.y += (1 - safeT) * 1.4;
  }
}

/**
 * Updates the active camera smoothly across 5 modes:
 * - chase: elevated third-person driving cam with far road visibility
 * - far: wide cinematic vista chase cam
 * - hood: low bonnet speed cam
 * - salon: first-person driver cockpit view
 * - free: manual orbit camera around the car
 * Plus a graceful turntable showcase when on the Main Menu.
 */
export function updateGameCamera(
  camera: THREE.PerspectiveCamera,
  car: VehiclePhysicsState,
  mode: CameraMode,
  isMenu: boolean,
  elapsed: number,
  dt: number,
  freeOrbit: FreeOrbitState,
  reducedMotion: boolean,
  colliders: WorldCollider[] = [],
): void {
  const safeDt = Math.min(dt, 0.05);
  const fwdX = -Math.sin(car.heading);
  const fwdZ = -Math.cos(car.heading);
  const rightX = Math.cos(car.heading);
  const rightZ = -Math.sin(car.heading);

  if (isMenu) {
    const orbitAngle = reducedMotion ? 0.55 : elapsed * 0.22 + 0.55;
    const dist = 7.4;
    _desiredPos.set(
      car.x + Math.sin(orbitAngle) * dist,
      2.45,
      car.z + Math.cos(orbitAngle) * dist,
    );
    avoidBuildingOverlap(car.x, car.z, _desiredPos, colliders, 1.0);
    _desiredLook.set(car.x, 0.98, car.z - 0.6);
    const alpha = 1 - Math.exp(-3.5 * safeDt);
    camera.position.lerp(_desiredPos, alpha);
    _smoothedLook.lerp(_desiredLook, alpha);
    camera.lookAt(_smoothedLook);
    const targetFov = 48;
    camera.fov += (targetFov - camera.fov) * alpha;
    camera.updateProjectionMatrix();
    return;
  }

  let targetFov = 56 + Math.min(14, car.speedKmh * 0.08) + (car.nitroActive ? 6 : 0);
  let posLambda = 7.8;
  let lookLambda = 11.5;

  if (mode === 'chase') {
    const dist = 7.8 + Math.min(1.8, car.speedKmh * 0.01);
    _desiredPos.set(car.x - fwdX * dist, 3.25, car.z - fwdZ * dist);
    avoidBuildingOverlap(car.x, car.z, _desiredPos, colliders, 0.9);
    _desiredLook.set(car.x + fwdX * 14.0, 1.15, car.z + fwdZ * 14.0);
  } else if (mode === 'far') {
    const dist = 12.6 + Math.min(2.2, car.speedKmh * 0.012);
    _desiredPos.set(car.x - fwdX * dist, 5.4, car.z - fwdZ * dist);
    avoidBuildingOverlap(car.x, car.z, _desiredPos, colliders, 1.0);
    _desiredLook.set(car.x + fwdX * 16.5, 1.25, car.z + fwdZ * 16.5);
    targetFov = 52 + Math.min(10, car.speedKmh * 0.045);
  } else if (mode === 'hood') {
    _desiredPos.set(car.x + fwdX * 0.65, 1.38, car.z + fwdZ * 0.65);
    _desiredLook.set(car.x + fwdX * 28, 1.05, car.z + fwdZ * 28);
    posLambda = 28;
    lookLambda = 28;
    targetFov = 66 + Math.min(12, car.speedKmh * 0.07);
  } else if (mode === 'salon') {
    _desiredPos.set(
      car.x - rightX * 0.35 + fwdX * 0.08,
      1.22,
      car.z - rightZ * 0.35 + fwdZ * 0.08,
    );
    _desiredLook.set(
      car.x - rightX * 0.25 + fwdX * 26,
      1.12,
      car.z - rightZ * 0.25 + fwdZ * 26,
    );
    posLambda = 35;
    lookLambda = 30;
    targetFov = 68;
  } else {
    const horiz = Math.cos(freeOrbit.pitch) * freeOrbit.distance;
    const vert = Math.sin(freeOrbit.pitch) * freeOrbit.distance;
    const worldAngle = car.heading + freeOrbit.yaw;
    _desiredPos.set(
      car.x + Math.sin(worldAngle) * horiz,
      Math.max(1.2, 1.2 + vert),
      car.z + Math.cos(worldAngle) * horiz,
    );
    avoidBuildingOverlap(car.x, car.z, _desiredPos, colliders, 0.9);
    _desiredLook.set(car.x, 1.05, car.z);
    targetFov = 56;
  }

  const posAlpha = 1 - Math.exp(-posLambda * safeDt);
  const lookAlpha = 1 - Math.exp(-lookLambda * safeDt);
  camera.position.lerp(_desiredPos, posAlpha);
  _smoothedLook.lerp(_desiredLook, lookAlpha);
  camera.lookAt(_smoothedLook);

  camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-5 * safeDt));
  camera.updateProjectionMatrix();
}
