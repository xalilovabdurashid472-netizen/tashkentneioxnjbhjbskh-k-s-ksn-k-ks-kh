/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import {VEHICLE_CATALOG} from '../shared/constants/catalog';
import type {MinimapBlip} from '../shared/types/game';
import type {ProceduralTextureSet} from './textures';
import {buildPolicePatrolRig, buildVehicleBySpec, type PoliceRig} from './vehicles/vehicleFactory';
import type {CarRig} from './vehicles/zarafshonS4';

export interface TrafficAgent {
  rig: CarRig;
  axis: 'ns' | 'ew';
  laneOffset: number;
  dir: 1 | -1;
  pos: number;
  x: number;
  z: number;
  heading: number;
  speed: number;
  baseSpeed: number;
}

export interface PoliceAgent {
  rig: PoliceRig;
  x: number;
  z: number;
  heading: number;
  speed: number;
  patrolAxis: 'ns' | 'ew';
  patrolDir: 1 | -1;
  patrolOffset: number;
  chasing: boolean;
}

export interface TrafficPoliceSystem {
  group: THREE.Group;
  blips: MinimapBlip[];
  wantedLevel: number;
  nearestPoliceDist: number;
  arrestProgress: number;
  escapeProgress: number;
  hitCooldown: number;
  update: (
    dt: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    playerSpeedKmh: number,
    playerDrifting: boolean,
    headlightsNight: boolean,
    trafficEnabled: boolean,
    policeEnabled: boolean,
    isPlaying: boolean,
    onWantedChange: (level: number, reason?: string) => void,
    onBusted: (stars: number) => void,
    onEscaped: () => void,
    onPlayerBump: (pushX: number, pushZ: number, strength: number) => void,
  ) => void;
  clearWanted: () => void;
  dispose: () => void;
}

function wrapAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

export function createTrafficAndPoliceSystem(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): TrafficPoliceSystem {
  const group = new THREE.Group();
  group.name = 'TrafficAndPoliceLayer';

  // 1. Live AI City Traffic (7 sculpted vehicles on Tashkent avenues)
  const trafficConfigs: Array<{
    specIdx: number;
    color: string;
    axis: 'ns' | 'ew';
    laneOffset: number;
    dir: 1 | -1;
    startPos: number;
    speed: number;
  }> = [
    {specIdx: 0, color: '#EAE6DC', axis: 'ns', laneOffset: -5.4, dir: 1, startPos: -90, speed: 12.5},
    {specIdx: 1, color: '#D64545', axis: 'ns', laneOffset: 5.4, dir: -1, startPos: 120, speed: 11.2},
    {specIdx: 2, color: '#E8EDF2', axis: 'ns', laneOffset: -5.4, dir: 1, startPos: 60, speed: 9.8},
    {specIdx: 3, color: '#1E293B', axis: 'ew', laneOffset: 5.4, dir: 1, startPos: -110, speed: 13.0},
    {specIdx: 4, color: '#2456D6', axis: 'ew', laneOffset: -5.4, dir: -1, startPos: 95, speed: 14.0},
    {specIdx: 5, color: '#1FC7B6', axis: 'ew', laneOffset: 5.4, dir: 1, startPos: 45, speed: 11.8},
    {specIdx: 6, color: '#E9B44C', axis: 'ns', laneOffset: 5.4, dir: -1, startPos: -48, speed: 13.5},
  ];

  const traffic: TrafficAgent[] = trafficConfigs.map((cfg) => {
    const baseSpec = VEHICLE_CATALOG[cfg.specIdx % VEHICLE_CATALOG.length];
    const rig = buildVehicleBySpec({...baseSpec, bodyColor: cfg.color}, textures, isSoftwareGl, false);
    const x = cfg.axis === 'ns' ? cfg.laneOffset : cfg.startPos;
    const z = cfg.axis === 'ns' ? cfg.startPos : cfg.laneOffset;
    const heading =
      cfg.axis === 'ns' ? (cfg.dir > 0 ? Math.PI : 0) : cfg.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
    rig.root.position.set(x, 0, z);
    rig.root.rotation.y = heading;
    group.add(rig.root);
    return {
      rig,
      axis: cfg.axis,
      laneOffset: cfg.laneOffset,
      dir: cfg.dir,
      pos: cfg.startPos,
      x,
      z,
      heading,
      speed: cfg.speed,
      baseSpeed: cfg.speed,
    };
  });

  // 2. Two Active YPX Politsiya Patrol Cars
  const policeSpec = VEHICLE_CATALOG[0];
  const policeConfigs: Array<{axis: 'ns' | 'ew'; offset: number; start: number; dir: 1 | -1}> = [
    {axis: 'ns', offset: -5.4, start: -52, dir: 1},
    {axis: 'ew', offset: -5.4, start: 68, dir: -1},
  ];
  const police: PoliceAgent[] = policeConfigs.map((cfg) => {
    const rig = buildPolicePatrolRig(policeSpec, textures, isSoftwareGl);
    const x = cfg.axis === 'ns' ? cfg.offset : cfg.start;
    const z = cfg.axis === 'ns' ? cfg.start : cfg.offset;
    const heading =
      cfg.axis === 'ns' ? (cfg.dir > 0 ? Math.PI : 0) : cfg.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
    rig.root.position.set(x, 0, z);
    rig.root.rotation.y = heading;
    group.add(rig.root);
    return {
      rig,
      x,
      z,
      heading,
      speed: 12,
      patrolAxis: cfg.axis,
      patrolDir: cfg.dir,
      patrolOffset: cfg.offset,
      chasing: false,
    };
  });

  const system: TrafficPoliceSystem = {
    group,
    blips: [],
    wantedLevel: 0,
    nearestPoliceDist: 999,
    arrestProgress: 0,
    escapeProgress: 0,
    hitCooldown: 0,
    clearWanted: () => {
      system.wantedLevel = 0;
      system.arrestProgress = 0;
      system.escapeProgress = 0;
      for (const p of police) p.chasing = false;
    },
    update: (
      dt,
      elapsed,
      playerX,
      playerZ,
      playerSpeedKmh,
      playerDrifting,
      headlightsNight,
      trafficEnabled,
      policeEnabled,
      isPlaying,
      onWantedChange,
      onBusted,
      onEscaped,
      onPlayerBump,
    ) => {
      system.blips = [];
      if (system.hitCooldown > 0) system.hitCooldown -= dt;

      // Update AI Traffic Cars (smart spacing for player + other traffic cars ahead!)
      for (const t of traffic) {
        t.rig.root.visible = trafficEnabled;
        if (!trafficEnabled) continue;

        const distToPlayer = Math.hypot(t.x - playerX, t.z - playerZ);
        const forwardX = -Math.sin(t.heading);
        const forwardZ = -Math.cos(t.heading);
        const toPx = playerX - t.x;
        const toPz = playerZ - t.z;
        const aheadDot = toPx * forwardX + toPz * forwardZ;
        let blocking = distToPlayer < 13 && aheadDot > 0.5 && Math.abs(toPx * forwardZ - toPz * forwardX) < 3.6;

        if (!blocking) {
          for (const other of traffic) {
            if (other === t) continue;
            const ox = other.x - t.x;
            const oz = other.z - t.z;
            const oDist = Math.hypot(ox, oz);
            if (oDist < 12 && ox * forwardX + oz * forwardZ > 0.8 && Math.abs(ox * forwardZ - oz * forwardX) < 2.6) {
              blocking = true;
              break;
            }
          }
        }

        const targetSpeed = blocking ? 0 : t.baseSpeed;
        t.speed += (targetSpeed - t.speed) * Math.min(1, dt * 4.8);
        t.pos += t.dir * t.speed * dt;
        if (t.pos > 168) t.pos = -168;
        if (t.pos < -168) t.pos = 168;

        // Avoid driving through central fountain island smoothly
        const curveOut = Math.abs(t.pos) < 28 ? Math.sign(t.laneOffset || 1) * (26 - Math.abs(t.pos) * 0.4) * 0.35 : 0;
        if (t.axis === 'ns') {
          t.x = t.laneOffset + curveOut;
          t.z = t.pos;
          t.heading = t.dir > 0 ? Math.PI : 0;
        } else {
          t.x = t.pos;
          t.z = t.laneOffset + curveOut;
          t.heading = t.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
        }

        t.rig.root.position.set(t.x, 0, t.z);
        t.rig.root.rotation.y = t.heading;
        t.rig.setLights(headlightsNight, blocking, false, false);
        const spin = elapsed * t.speed * 0.85;
        t.rig.wheelMeshes.fl.rotation.x = -spin;
        t.rig.wheelMeshes.fr.rotation.x = -spin;
        t.rig.wheelMeshes.rl.rotation.x = -spin;
        t.rig.wheelMeshes.rr.rotation.x = -spin;

        // Collision pushback with player car
        if (isPlaying && distToPlayer < 3.9 && system.hitCooldown <= 0) {
          system.hitCooldown = 0.65;
          const nx = (playerX - t.x) / Math.max(0.1, distToPlayer);
          const nz = (playerZ - t.z) / Math.max(0.1, distToPlayer);
          const strength = Math.min(1, 0.25 + playerSpeedKmh / 110);
          onPlayerBump(nx * 5.2, nz * 5.2, strength);
          if (policeEnabled && playerSpeedKmh > 35 && system.wantedLevel < 3) {
            system.wantedLevel = Math.min(3, system.wantedLevel + 1);
            system.escapeProgress = 0;
            onWantedChange(system.wantedLevel, 'Yo‘l-transport hodisasi sodir etildi!');
          }
        }

        system.blips.push({x: t.x, z: t.z, kind: 'traffic'});
      }

      // Update YPX Police Patrol Cars
      let nearest = 999;
      if (!policeEnabled) {
        for (const p of police) {
          p.rig.root.visible = false;
          p.rig.setSirenLights(false, elapsed);
        }
        if (system.wantedLevel > 0) system.clearWanted();
        system.nearestPoliceDist = 999;
        return;
      }

      for (const p of police) {
        p.rig.root.visible = true;
        const dist = Math.hypot(playerX - p.x, playerZ - p.z);
        if (dist < nearest) nearest = dist;

        // Detect speeding or reckless drift near YPX patrol
        if (isPlaying && system.hitCooldown <= 0 && system.wantedLevel === 0) {
          if (dist < 42 && playerSpeedKmh > 118) {
            system.wantedLevel = 1;
            system.escapeProgress = 0;
            system.hitCooldown = 1.8;
            onWantedChange(1, 'Tezlikni oshirdingiz! YPX quvmoqda.');
          } else if (dist < 30 && playerDrifting && playerSpeedKmh > 48) {
            system.wantedLevel = 1;
            system.escapeProgress = 0;
            system.hitCooldown = 1.8;
            onWantedChange(1, 'Xavfli drift! YPX sizni to‘xtatmoqchi.');
          }
        }

        p.chasing = system.wantedLevel > 0;

        if (p.chasing && isPlaying) {
          // Active pursuit steering toward player
          const targetHeading = Math.atan2(-(playerX - p.x), -(playerZ - p.z));
          const deltaH = wrapAngle(targetHeading - p.heading);
          p.heading += Math.max(-2.1 * dt, Math.min(2.1 * dt, deltaH * 3.0 * dt));
          const chaseSpeed = dist > 26 ? 21 + system.wantedLevel * 3.5 : dist < 9 ? 5.5 : 15;
          p.speed += (chaseSpeed - p.speed) * Math.min(1, dt * 3.2);
          p.x += -Math.sin(p.heading) * p.speed * dt;
          p.z += -Math.cos(p.heading) * p.speed * dt;

          // Keep outside central fountain island
          const rCenter = Math.hypot(p.x, p.z);
          if (rCenter < 17) {
            p.x = (p.x / Math.max(0.1, rCenter)) * 17;
            p.z = (p.z / Math.max(0.1, rCenter)) * 17;
          }
          p.x = Math.max(-182, Math.min(182, p.x));
          p.z = Math.max(-182, Math.min(182, p.z));
        } else {
          // Calm boulevard patrol
          const curSpeed = 11.5;
          p.speed += (curSpeed - p.speed) * Math.min(1, dt * 2.5);
          if (p.patrolAxis === 'ns') {
            p.z += p.patrolDir * p.speed * dt;
            if (p.z > 155) p.patrolDir = -1;
            if (p.z < -155) p.patrolDir = 1;
            const curve = Math.abs(p.z) < 28 ? -10 * (1 - Math.abs(p.z) / 28) : 0;
            p.x = p.patrolOffset + curve;
            p.heading = p.patrolDir > 0 ? Math.PI : 0;
          } else {
            p.x += p.patrolDir * p.speed * dt;
            if (p.x > 155) p.patrolDir = -1;
            if (p.x < -155) p.patrolDir = 1;
            const curve = Math.abs(p.x) < 28 ? -10 * (1 - Math.abs(p.x) / 28) : 0;
            p.z = p.patrolOffset + curve;
            p.heading = p.patrolDir > 0 ? -Math.PI / 2 : Math.PI / 2;
          }
        }

        p.rig.root.position.set(p.x, 0, p.z);
        p.rig.root.rotation.y = p.heading;
        p.rig.setLights(headlightsNight || p.chasing, false, false, false);
        p.rig.setSirenLights(p.chasing, elapsed);
        const spin = elapsed * p.speed * 0.9;
        p.rig.wheelMeshes.fl.rotation.x = -spin;
        p.rig.wheelMeshes.fr.rotation.x = -spin;
        p.rig.wheelMeshes.rl.rotation.x = -spin;
        p.rig.wheelMeshes.rr.rotation.x = -spin;

        // Bumper push on close ram
        if (isPlaying && dist < 4.0 && system.hitCooldown <= 0) {
          system.hitCooldown = 0.85;
          const nx = (playerX - p.x) / Math.max(0.1, dist);
          const nz = (playerZ - p.z) / Math.max(0.1, dist);
          onPlayerBump(nx * 5.6, nz * 5.6, 0.55);
          if (system.wantedLevel < 3) {
            system.wantedLevel = Math.min(3, system.wantedLevel + 1);
            onWantedChange(system.wantedLevel, 'YPX mashinasiga urildingiz! Qidiruv kuchaydi.');
          }
        }

        system.blips.push({x: p.x, z: p.z, kind: 'police', alert: p.chasing});
      }

      system.nearestPoliceDist = Math.round(nearest);

      // Arrest / Escape progression when wanted
      if (system.wantedLevel > 0 && isPlaying) {
        if (nearest < 13 && playerSpeedKmh < 19) {
          system.arrestProgress = Math.min(1, system.arrestProgress + dt * 0.45);
          system.escapeProgress = Math.max(0, system.escapeProgress - dt * 0.25);
          if (system.arrestProgress >= 1) {
            const stars = system.wantedLevel;
            system.clearWanted();
            onBusted(stars);
          }
        } else if (nearest > 78) {
          system.arrestProgress = Math.max(0, system.arrestProgress - dt * 0.3);
          system.escapeProgress = Math.min(1, system.escapeProgress + dt * 0.12);
          if (system.escapeProgress >= 1) {
            system.clearWanted();
            onEscaped();
          }
        } else {
          system.arrestProgress = Math.max(0, system.arrestProgress - dt * 0.25);
          system.escapeProgress = Math.max(0, system.escapeProgress - dt * 0.08);
        }
      }
    },
    dispose: () => {
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
    },
  };

  return system;
}
