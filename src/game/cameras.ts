/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import type {CameraMode} from '../shared/types/game';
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
 * Updates the active camera smoothly across 5 modes:
 * - chase: dynamic third-person driving cam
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
): void {
  const safeDt = Math.min(dt, 0.05);
  const fwdX = -Math.sin(car.heading);
  const fwdZ = -Math.cos(car.heading);
  const rightX = Math.cos(car.heading);
  const rightZ = -Math.sin(car.heading);

  if (isMenu) {
    // Showcase turntable slowly orbiting the Zarafshon S4 in front of the Tashkent skyline
    const orbitAngle = reducedMotion ? 0.55 : elapsed * 0.22 + 0.55;
    const dist = 7.4;
    _desiredPos.set(
      car.x + Math.sin(orbitAngle) * dist,
      2.35,
      car.z + Math.cos(orbitAngle) * dist,
    );
    _desiredLook.set(car.x, 0.95, car.z - 0.6);
    const alpha = 1 - Math.exp(-3.5 * safeDt);
    camera.position.lerp(_desiredPos, alpha);
    _smoothedLook.lerp(_desiredLook, alpha);
    camera.lookAt(_smoothedLook);
    const targetFov = 48;
    camera.fov += (targetFov - camera.fov) * alpha;
    camera.updateProjectionMatrix();
    return;
  }

  let targetFov = 58 + Math.min(18, car.speedKmh * 0.095) + (car.nitroActive ? 7 : 0);
  let posLambda = 7.5;
  let lookLambda = 11.0;

  if (mode === 'chase') {
    const dist = 7.1 + Math.min(1.6, car.speedKmh * 0.008);
    _desiredPos.set(car.x - fwdX * dist, 2.85, car.z - fwdZ * dist);
    _desiredLook.set(car.x + fwdX * 7.5, 1.18, car.z + fwdZ * 7.5);
  } else if (mode === 'far') {
    const dist = 11.8 + Math.min(2.2, car.speedKmh * 0.012);
    _desiredPos.set(car.x - fwdX * dist, 4.9, car.z - fwdZ * dist);
    _desiredLook.set(car.x + fwdX * 10, 1.25, car.z + fwdZ * 10);
    targetFov = 54 + Math.min(12, car.speedKmh * 0.05);
  } else if (mode === 'hood') {
    _desiredPos.set(car.x + fwdX * 0.65, 1.38, car.z + fwdZ * 0.65);
    _desiredLook.set(car.x + fwdX * 26, 1.05, car.z + fwdZ * 26);
    posLambda = 28;
    lookLambda = 28;
    targetFov = 68 + Math.min(14, car.speedKmh * 0.08);
  } else if (mode === 'salon') {
    // Driver eye position (left-hand drive: offset -0.36 rightX)
    _desiredPos.set(
      car.x - rightX * 0.36 + fwdX * 0.08,
      1.26,
      car.z - rightZ * 0.36 + fwdZ * 0.08,
    );
    _desiredLook.set(
      car.x - rightX * 0.25 + fwdX * 24,
      1.16,
      car.z - rightZ * 0.25 + fwdZ * 24,
    );
    posLambda = 35;
    lookLambda = 30;
    targetFov = 70;
  } else {
    // Free orbit camera around the car
    const horiz = Math.cos(freeOrbit.pitch) * freeOrbit.distance;
    const vert = Math.sin(freeOrbit.pitch) * freeOrbit.distance;
    const worldAngle = car.heading + freeOrbit.yaw;
    _desiredPos.set(
      car.x + Math.sin(worldAngle) * horiz,
      Math.max(1.1, 1.1 + vert),
      car.z + Math.cos(worldAngle) * horiz,
    );
    _desiredLook.set(car.x, 1.0, car.z);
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
