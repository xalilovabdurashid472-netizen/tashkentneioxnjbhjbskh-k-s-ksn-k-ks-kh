/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import type {VehicleSpec} from '../../shared/types/game';
import type {ProceduralTextureSet} from '../textures';
import type {CarRig} from './zarafshonS4';

export interface PoliceRig extends CarRig {
  setSirenLights: (active: boolean, t: number) => void;
}

type BodyStyle = 'sedan' | 'sport' | 'suv' | 'electric' | 'minivan' | 'police';

interface ShapeMeta {
  body: THREE.Shape;
  cabin: THREE.Shape;
  width: number;
  cabinWidth: number;
  wheelZ: [number, number];
  wheelX: number;
  wheelR: number;
  bodyY: number;
  cabinY: number;
  cabinZ: number;
  roofY: number;
  roofLen: number;
  rearZ: number;
  frontZ: number;
  hoodY: number;
  beltY: number;
}

function createBodyShape(style: BodyStyle): ShapeMeta {
  const body = new THREE.Shape();
  const cabin = new THREE.Shape();

  if (style === 'suv') {
    body.moveTo(-2.3, 0.44);
    body.quadraticCurveTo(-2.38, 0.72, -2.24, 1.0);
    body.quadraticCurveTo(-2.06, 1.15, -1.6, 1.18);
    body.quadraticCurveTo(-1.18, 1.22, -0.82, 1.22);
    body.lineTo(1.88, 1.2);
    body.quadraticCurveTo(2.26, 1.15, 2.34, 0.88);
    body.lineTo(2.28, 0.44);
    body.closePath();

    cabin.moveTo(-1.05, 0);
    cabin.quadraticCurveTo(-0.7, 0.64, -0.44, 0.72);
    cabin.lineTo(1.52, 0.72);
    cabin.quadraticCurveTo(1.96, 0.66, 2.04, 0);
    cabin.closePath();

    return {
      body, cabin, width: 1.98, cabinWidth: 1.62,
      wheelZ: [-1.42, 1.4], wheelX: 0.99, wheelR: 0.42,
      bodyY: 0.79, cabinY: 1.54, cabinZ: 0.34,
      roofY: 1.88, roofLen: 1.92, rearZ: 2.34, frontZ: -2.35,
      hoodY: 1.12, beltY: 1.15,
    };
  }

  if (style === 'minivan') {
    body.moveTo(-2.06, 0.34);
    body.quadraticCurveTo(-2.16, 0.62, -1.96, 1.02);
    body.quadraticCurveTo(-1.68, 1.2, -1.04, 1.26);
    body.lineTo(1.86, 1.24);
    body.quadraticCurveTo(2.16, 1.16, 2.18, 0.84);
    body.lineTo(2.12, 0.34);
    body.closePath();

    cabin.moveTo(-1.72, 0);
    cabin.quadraticCurveTo(-1.38, 0.68, -1.1, 0.78);
    cabin.lineTo(1.74, 0.78);
    cabin.quadraticCurveTo(2.04, 0.7, 2.02, 0);
    cabin.closePath();

    return {
      body, cabin, width: 1.86, cabinWidth: 1.6,
      wheelZ: [-1.28, 1.32], wheelX: 0.93, wheelR: 0.34,
      bodyY: 0.78, cabinY: 1.58, cabinZ: 0.14,
      roofY: 1.96, roofLen: 2.55, rearZ: 2.16, frontZ: -2.14,
      hoodY: 1.06, beltY: 1.18,
    };
  }

  if (style === 'sport') {
    body.moveTo(-2.28, 0.24);
    body.quadraticCurveTo(-2.38, 0.46, -2.06, 0.66);
    body.quadraticCurveTo(-1.65, 0.79, -0.82, 0.85);
    body.lineTo(1.16, 0.87);
    body.quadraticCurveTo(2.18, 0.88, 2.3, 0.62);
    body.lineTo(2.24, 0.26);
    body.closePath();

    cabin.moveTo(-1.02, 0);
    cabin.quadraticCurveTo(-0.46, 0.5, 0.18, 0.54);
    cabin.quadraticCurveTo(0.84, 0.5, 1.52, 0);
    cabin.closePath();

    return {
      body, cabin, width: 1.96, cabinWidth: 1.46,
      wheelZ: [-1.42, 1.34], wheelX: 1.0, wheelR: 0.35,
      bodyY: 0.56, cabinY: 1.14, cabinZ: 0.16,
      roofY: 1.39, roofLen: 1.08, rearZ: 2.3, frontZ: -2.31,
      hoodY: 0.72, beltY: 0.86,
    };
  }

  if (style === 'electric') {
    body.moveTo(-2.22, 0.28);
    body.quadraticCurveTo(-2.32, 0.56, -1.96, 0.78);
    body.quadraticCurveTo(-1.42, 0.92, -0.78, 0.95);
    body.lineTo(1.32, 0.95);
    body.quadraticCurveTo(2.2, 0.89, 2.28, 0.6);
    body.lineTo(2.22, 0.28);
    body.closePath();

    cabin.moveTo(-1.12, 0);
    cabin.quadraticCurveTo(-0.42, 0.6, 0.35, 0.62);
    cabin.quadraticCurveTo(1.12, 0.58, 1.74, 0);
    cabin.closePath();

    return {
      body, cabin, width: 1.88, cabinWidth: 1.48,
      wheelZ: [-1.38, 1.35], wheelX: 0.96, wheelR: 0.35,
      bodyY: 0.62, cabinY: 1.25, cabinZ: 0.18,
      roofY: 1.55, roofLen: 1.4, rearZ: 2.28, frontZ: -2.27,
      hoodY: 0.82, beltY: 0.96,
    };
  }

  // Sculpted modern sedan / YPX police patrol
  body.moveTo(-2.24, 0.28);
  body.quadraticCurveTo(-2.34, 0.58, -2.14, 0.8);
  body.quadraticCurveTo(-1.82, 0.92, -0.92, 0.97);
  body.lineTo(1.24, 0.97);
  body.quadraticCurveTo(2.16, 0.93, 2.28, 0.66);
  body.lineTo(2.22, 0.28);
  body.closePath();

  cabin.moveTo(-1.05, 0);
  cabin.quadraticCurveTo(-0.42, 0.58, 0.26, 0.62);
  cabin.quadraticCurveTo(0.86, 0.59, 1.44, 0);
  cabin.closePath();

  return {
    body, cabin, width: 1.86, cabinWidth: 1.44,
    wheelZ: [-1.38, 1.34], wheelX: 0.95, wheelR: 0.34,
    bodyY: 0.64, cabinY: 1.26, cabinZ: 0.14,
    roofY: 1.57, roofLen: 1.18, rearZ: 2.28, frontZ: -2.29,
    hoodY: 0.85, beltY: 0.97,
  };
}

/**
 * Builds a realistic multi-part wheel with curved Lathe tire profile,
 * perforated brake rotor disc, twin-spoke alloy blades, rim lip, center cap & lug nuts.
 */
function createRealisticWheel(
  radius: number,
  width: number,
  tireMat: THREE.Material,
  rimMat: THREE.Material,
  darkAlloyMat: THREE.Material,
  accentMat: THREE.Material,
  rotorMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();

  const tirePts = [
    new THREE.Vector2(radius * 0.62, -width * 0.46),
    new THREE.Vector2(radius * 0.88, -width * 0.52),
    new THREE.Vector2(radius * 0.98, -width * 0.42),
    new THREE.Vector2(radius, -width * 0.28),
    new THREE.Vector2(radius, width * 0.28),
    new THREE.Vector2(radius * 0.98, width * 0.42),
    new THREE.Vector2(radius * 0.88, width * 0.52),
    new THREE.Vector2(radius * 0.62, width * 0.46),
  ];
  const tireGeo = new THREE.LatheGeometry(tirePts, 30);
  tireGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  g.add(tire);

  // Dark inner wheel barrel
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.64, radius * 0.64, width * 0.84, 24, 1, true),
    darkAlloyMat,
  );
  barrel.rotation.z = Math.PI / 2;
  g.add(barrel);

  // Inner metallic brake rotor disc (visible behind spokes!)
  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.48, radius * 0.48, 0.04, 22),
    rotorMat,
  );
  rotor.rotation.z = Math.PI / 2;
  rotor.position.x = 0.015;
  g.add(rotor);

  // Sculpted outer rim lip ring (both sides)
  const lipGeo = new THREE.TorusGeometry(radius * 0.645, 0.024, 10, 28);
  lipGeo.rotateY(Math.PI / 2);
  for (const side of [-1, 1]) {
    const lip = new THREE.Mesh(lipGeo, rimMat);
    lip.position.x = side * (width * 0.39);
    g.add(lip);
  }

  // 5 Twin-Spoke sporty concave blades
  for (let i = 0; i < 5; i++) {
    const baseAng = (i / 5) * Math.PI * 2;
    for (const off of [-0.11, 0.11]) {
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.12, radius * 0.56, 0.028),
        rimMat,
      );
      const ang = baseAng + off;
      const rMid = radius * 0.35;
      spoke.position.set(0.06, Math.cos(ang) * rMid, Math.sin(ang) * rMid);
      spoke.rotation.x = ang;
      g.add(spoke);
    }
  }

  // Center hub & 5 lug nuts
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.072, width * 0.52, 16),
    rimMat,
  );
  hub.rotation.z = Math.PI / 2;
  g.add(hub);
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, width * 0.56, 14),
    accentMat,
  );
  cap.rotation.z = Math.PI / 2;
  g.add(cap);

  return g;
}

function buildCoreRig(
  spec: VehicleSpec,
  style: BodyStyle,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
  isPlayer: boolean,
): {rig: CarRig; shapeMeta: ShapeMeta} {
  const root = new THREE.Group();
  root.name = `Vehicle_${spec.id}`;
  const chassis = new THREE.Group();
  root.add(chassis);

  const meta = createBodyShape(style);

  // Soft ambient contact shadow grounded under tires
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(meta.width * 1.46, (meta.rearZ - meta.frontZ) * 1.18),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.038;
  root.add(shadow);

  // Premium clearcoat automotive PBR materials
  const bodyPaint = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(style === 'police' ? '#F6F7FA' : spec.bodyColor),
    metalness: style === 'police' ? 0.22 : 0.44,
    roughness: style === 'police' ? 0.16 : 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const trimDark = new THREE.MeshStandardMaterial({color: 0x131720, metalness: 0.28, roughness: 0.52});
  const glossBlack = new THREE.MeshPhysicalMaterial({color: 0x0b0f17, metalness: 0.45, roughness: 0.14, clearcoat: 0.8});
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(style === 'police' ? '#1FC7B6' : spec.accentColor),
    metalness: 0.62,
    roughness: 0.24,
  });
  const chromeMat = new THREE.MeshStandardMaterial({color: 0xe6edf6, metalness: 0.96, roughness: 0.12});
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0d1b2c,
    metalness: 0.15,
    roughness: 0.05,
    transparent: true,
    opacity: isSoftwareGl ? 0.56 : 0.46,
    depthWrite: false,
  });
  const interiorLeather = new THREE.MeshStandardMaterial({color: 0x3a2a20, roughness: 0.58});
  const interiorDark = new THREE.MeshStandardMaterial({color: 0x161c26, roughness: 0.82});
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xf9fbff,
    emissive: 0xeef6ff,
    emissiveIntensity: 2.2,
    roughness: 0.06,
  });
  const drlMat = new THREE.MeshStandardMaterial({
    color: 0xeef8ff,
    emissive: style === 'police' ? 0x38bdf8 : 0x1fc7b6,
    emissiveIntensity: 1.8,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0x8a1111,
    emissive: 0xff2222,
    emissiveIntensity: 1.0,
    roughness: 0.16,
  });
  const signalLeftMat = new THREE.MeshStandardMaterial({color: 0x6b4510, emissive: 0xffaa22, emissiveIntensity: 0});
  const signalRightMat = new THREE.MeshStandardMaterial({color: 0x6b4510, emissive: 0xffaa22, emissiveIntensity: 0});

  // 1. Sculpted Main Body Shell (deeply beveled smooth curves)
  const bodyGeo = new THREE.ExtrudeGeometry(meta.body, {
    depth: meta.width - 0.18,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.09,
    bevelSegments: 5,
    curveSegments: 22,
  });
  bodyGeo.center();
  bodyGeo.rotateY(-Math.PI / 2);
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyPaint);
  bodyMesh.position.y = meta.bodyY;
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  chassis.add(bodyMesh);

  // Subtle sculpted hood power-dome (curves gently across the hood)
  const hoodDome = new THREE.Mesh(
    new THREE.SphereGeometry(meta.width * 0.42, 18, 12),
    bodyPaint,
  );
  hoodDome.scale.set(0.95, 0.16, 0.92);
  hoodDome.position.set(0, meta.hoodY + 0.03, -1.35);
  chassis.add(hoodDome);

  // 2. Tapered Tumblehome Cabin Greenhouse (curves inward smoothly toward roof!)
  const cabinGeo = new THREE.ExtrudeGeometry(meta.cabin, {
    depth: meta.cabinWidth - 0.16,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.07,
    bevelSegments: 4,
    curveSegments: 18,
  });
  cabinGeo.center();
  cabinGeo.rotateY(-Math.PI / 2);
  // Apply realistic tumblehome taper: top vertices narrow inward smoothly!
  const posAttr = cabinGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    const t = Math.max(0, Math.min(1, (y + 0.35) / 0.72));
    posAttr.setX(i, posAttr.getX(i) * (1 - t * 0.16));
  }
  cabinGeo.computeVertexNormals();

  const cabinGlass = new THREE.Mesh(cabinGeo, glassMat);
  cabinGlass.position.set(0, meta.cabinY, meta.cabinZ);
  cabinGlass.renderOrder = 2;
  chassis.add(cabinGlass);

  // Smooth Curved Metallic Roof Panel (Sphere-scaled arc, zero box cap!)
  const roofShell = new THREE.Mesh(
    new THREE.SphereGeometry(meta.cabinWidth * 0.46, 20, 12),
    style === 'police'
      ? new THREE.MeshPhysicalMaterial({color: 0x13284d, roughness: 0.2, metalness: 0.42, clearcoat: 0.95})
      : bodyPaint,
  );
  roofShell.scale.set(0.95, 0.18, meta.roofLen / (meta.cabinWidth * 0.85));
  roofShell.position.set(0, meta.roofY - 0.03, meta.cabinZ + (style === 'suv' ? 0.08 : 0.04));
  roofShell.castShadow = true;
  chassis.add(roofShell);

  // Shark-fin roof antenna
  const sharkFin = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 4), glossBlack);
  sharkFin.scale.set(0.45, 1.0, 1.8);
  sharkFin.position.set(0, meta.roofY + 0.08, meta.cabinZ + meta.roofLen * 0.34);
  chassis.add(sharkFin);

  // Rounded A/B/C pillars framing the glass smoothly
  for (const side of [-1, 1]) {
    const aCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * (meta.cabinWidth * 0.51), meta.beltY, -0.82),
      new THREE.Vector3(side * (meta.cabinWidth * 0.43), meta.roofY - 0.02, -0.34),
    ]);
    const aPillar = new THREE.Mesh(new THREE.TubeGeometry(aCurve, 6, 0.034, 8, false), glossBlack);
    chassis.add(aPillar);

    const bPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, meta.roofY - meta.beltY, 8), glossBlack);
    bPillar.position.set(side * (meta.cabinWidth * 0.46), (meta.roofY + meta.beltY) * 0.5, 0.18);
    chassis.add(bPillar);

    // Flared sculpted wheel-arch fenders
    const archGeo = new THREE.TorusGeometry(meta.wheelR + 0.075, 0.072, 10, 24, Math.PI);
    archGeo.rotateY(Math.PI / 2);
    for (const wz of meta.wheelZ) {
      const arch = new THREE.Mesh(archGeo, style === 'suv' ? trimDark : bodyPaint);
      arch.position.set(side * (meta.width * 0.49), meta.wheelR + 0.025, wz);
      chassis.add(arch);
    }

    // Sculpted side rocker blade + accent spear
    const skirtCurve = new THREE.CylinderGeometry(0.055, 0.068, 2.38, 10);
    skirtCurve.rotateX(Math.PI / 2);
    const skirt = new THREE.Mesh(skirtCurve, glossBlack);
    skirt.scale.set(1.2, 0.72, 1.0);
    skirt.position.set(side * (meta.width * 0.51), meta.wheelR * 0.8, 0);
    chassis.add(skirt);

    const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 2.28, 8), accentMat);
    spear.rotation.x = Math.PI / 2;
    spear.position.set(side * (meta.width * 0.535), meta.bodyY * 0.74, 0);
    chassis.add(spear);

    // Rear chrome door handle
    const rHandle = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.13, 4, 8), chromeMat);
    rHandle.rotation.x = Math.PI / 2;
    rHandle.position.set(side * (meta.width * 0.525), meta.bodyY + 0.25, 0.68);
    chassis.add(rHandle);

    // Passenger side aerodynamic mirror
    if (side === 1) {
      const mCap = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 10), bodyPaint);
      mCap.scale.set(1.3, 0.62, 0.85);
      mCap.position.set(side * (meta.width * 0.58), meta.beltY + 0.12, -0.58);
      chassis.add(mCap);
    }
  }

  // 3. Hinged Opening Driver Door (Left side, swings smoothly on `setDoorOpen`!)
  const driverDoorPivot = new THREE.Group();
  driverDoorPivot.position.set(-meta.width * 0.505, meta.bodyY + 0.06, -0.68);
  chassis.add(driverDoorPivot);

  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.96), bodyPaint);
  doorPanel.position.set(-0.01, 0.02, 0.48);
  driverDoorPivot.add(doorPanel);

  const doorHandle = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.13, 4, 8), chromeMat);
  doorHandle.rotation.x = Math.PI / 2;
  doorHandle.position.set(-0.048, 0.19, 0.72);
  driverDoorPivot.add(doorHandle);

  const driverMirror = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 10), bodyPaint);
  driverMirror.scale.set(1.3, 0.62, 0.85);
  driverMirror.position.set(-0.14, 0.29, 0.1);
  driverDoorPivot.add(driverMirror);

  // 4. Sculpted Front Fascia: Slatted Hex Grille, Splitter, Intakes & Projector Headlights
  const grilleBezel = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.03, 8, 6),
    chromeMat,
  );
  grilleBezel.scale.set(1.35, 0.42, 1.0);
  grilleBezel.position.set(0, meta.bodyY - 0.08, meta.frontZ + 0.01);
  chassis.add(grilleBezel);

  const grilleBack = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.4, 0.06, 6), glossBlack);
  grilleBack.rotation.x = Math.PI / 2;
  grilleBack.scale.set(1.32, 1.0, 0.41);
  grilleBack.position.set(0, meta.bodyY - 0.08, meta.frontZ + 0.02);
  chassis.add(grilleBack);

  for (let row = -1; row <= 1; row++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.016, 0.03), chromeMat);
    slat.position.set(0, meta.bodyY - 0.08 + row * 0.065, meta.frontZ - 0.01);
    chassis.add(slat);
  }

  // Front emblem diamond
  const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), chromeMat);
  emblem.scale.set(1.0, 1.0, 0.35);
  emblem.position.set(0, meta.bodyY + 0.09, meta.frontZ - 0.01);
  chassis.add(emblem);

  // Curved front aerodynamic splitter lip
  const splitter = new THREE.Mesh(
    new THREE.CylinderGeometry(meta.width * 0.5, meta.width * 0.52, 0.055, 16, 1, false, Math.PI * 0.65, Math.PI * 0.7),
    glossBlack,
  );
  splitter.scale.set(1.0, 1.0, 0.38);
  splitter.position.set(0, 0.27, meta.frontZ + 0.28);
  chassis.add(splitter);

  for (const side of [-1, 1]) {
    // Dark recessed headlight housing + twin glowing projector lenses + swept DRL
    const housing = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), glossBlack);
    housing.scale.set(1.38, 0.38, 0.48);
    housing.position.set(side * (meta.width * 0.34), meta.bodyY + 0.1, meta.frontZ + 0.06);
    housing.rotation.y = side * -0.18;
    chassis.add(housing);

    for (const lx of [-0.07, 0.07]) {
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), headlightMat);
      lens.position.set(side * (meta.width * 0.34) + lx, meta.bodyY + 0.105, meta.frontZ - 0.01);
      chassis.add(lens);
    }

    const drlCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * (meta.width * 0.22), meta.bodyY + 0.04, meta.frontZ - 0.01),
      new THREE.Vector3(side * (meta.width * 0.38), meta.bodyY + 0.05, meta.frontZ + 0.04),
      new THREE.Vector3(side * (meta.width * 0.46), meta.bodyY + 0.1, meta.frontZ + 0.16),
    ]);
    const drl = new THREE.Mesh(new THREE.TubeGeometry(drlCurve, 8, 0.014, 6, false), drlMat);
    chassis.add(drl);

    // Lower bumper fog light intake
    const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 12), glossBlack);
    intake.rotation.x = Math.PI / 2;
    intake.position.set(side * (meta.width * 0.36), 0.38, meta.frontZ + 0.04);
    chassis.add(intake);

    const fSig = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), side < 0 ? signalLeftMat : signalRightMat);
    fSig.scale.set(1.5, 0.6, 0.7);
    fSig.position.set(side * (meta.width * 0.45), meta.bodyY + 0.1, meta.frontZ + 0.16);
    chassis.add(fSig);

    // Dual chrome exhaust tips
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.058, 0.2, 16), chromeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(side * 0.56, 0.31, meta.rearZ - 0.03);
    chassis.add(pipe);
  }

  // 5. Rear Sculpted Wrap-Around LED Tail Lights & Aero Diffuser Fins
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-meta.width * 0.46, meta.bodyY + 0.14, meta.rearZ - 0.14),
    new THREE.Vector3(-meta.width * 0.28, meta.bodyY + 0.14, meta.rearZ + 0.02),
    new THREE.Vector3(0, meta.bodyY + 0.13, meta.rearZ + 0.04),
    new THREE.Vector3(meta.width * 0.28, meta.bodyY + 0.14, meta.rearZ + 0.02),
    new THREE.Vector3(meta.width * 0.46, meta.bodyY + 0.14, meta.rearZ - 0.14),
  ]);
  const tailTube = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 20, 0.042, 8, false), taillightMat);
  chassis.add(tailTube);

  const diffuser = new THREE.Mesh(new THREE.CylinderGeometry(meta.width * 0.45, meta.width * 0.46, 0.16, 16, 1, false, -0.35, 0.7), glossBlack);
  diffuser.rotation.x = Math.PI / 2;
  diffuser.scale.set(1.0, 0.3, 1.0);
  diffuser.position.set(0, 0.32, meta.rearZ - 0.02);
  chassis.add(diffuser);
  for (const fx of [-0.3, -0.1, 0.1, 0.3]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.14, 0.12), glossBlack);
    fin.position.set(fx, 0.32, meta.rearZ);
    chassis.add(fin);
  }

  // SUV roof rails / Sport sculpted rear wing
  if (style === 'suv') {
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.0, 10), chromeMat);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(side * 0.56, meta.roofY + 0.09, 0.42);
      chassis.add(rail);
    }
  }
  if (style === 'sport') {
    const wing = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 1.56, 4, 10), glossBlack);
    wing.rotation.z = Math.PI / 2;
    wing.scale.set(1.0, 1.0, 2.6);
    wing.position.set(0, meta.bodyY + 0.54, meta.rearZ - 0.12);
    chassis.add(wing);
    for (const side of [-1, 1]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.28, 0.14), glossBlack);
      pylon.position.set(side * 0.5, meta.bodyY + 0.4, meta.rearZ - 0.14);
      chassis.add(pylon);
    }
  }

  // 6. Detailed Interior Cockpit + Contoured Seats + Visible Driver Silhouette
  const dash = new THREE.Mesh(new THREE.BoxGeometry(meta.cabinWidth - 0.14, 0.34, 0.48), interiorDark);
  dash.position.set(0, meta.cabinY - 0.28, -0.54);
  chassis.add(dash);

  const dashScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.125),
    new THREE.MeshBasicMaterial({map: textures.dashCluster}),
  );
  dashScreen.position.set(-0.34, meta.cabinY - 0.18, -0.29);
  chassis.add(dashScreen);

  const infoScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.14),
    new THREE.MeshStandardMaterial({color: 0x0b1524, emissive: 0x1fc7b6, emissiveIntensity: 0.5}),
  );
  infoScreen.position.set(0.03, meta.cabinY - 0.16, -0.28);
  chassis.add(infoScreen);

  for (const sx of [-0.36, 0.36]) {
    const seatBack = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.3, 6, 10), interiorLeather);
    seatBack.scale.set(1.05, 1.0, 0.38);
    seatBack.position.set(sx, meta.cabinY - 0.24, 0.28);
    seatBack.rotation.x = -0.18;
    chassis.add(seatBack);
    const headrest = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), interiorLeather);
    headrest.scale.set(1.15, 0.9, 0.65);
    headrest.position.set(sx, meta.cabinY + 0.08, 0.34);
    chassis.add(headrest);
  }

  // Subtle seated driver silhouette inside cabin (hidden when player steps out on foot!)
  const driverGroup = new THREE.Group();
  const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), new THREE.MeshStandardMaterial({color: 0xdfb592, roughness: 0.7}));
  dHead.position.set(-0.36, meta.cabinY + 0.06, 0.08);
  const dHair = new THREE.Mesh(new THREE.SphereGeometry(0.116, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({color: 0x1e1b18}));
  dHair.position.set(-0.36, meta.cabinY + 0.075, 0.09);
  const dTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.26, 6, 10), new THREE.MeshStandardMaterial({color: 0x2456d6, roughness: 0.75}));
  dTorso.position.set(-0.36, meta.cabinY - 0.22, 0.12);
  driverGroup.add(dHead, dHair, dTorso);
  chassis.add(driverGroup);

  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(-0.36, meta.cabinY - 0.2, -0.24);
  steeringWheel.rotation.x = 0.36;
  const swRim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.022, 10, 22), interiorDark);
  steeringWheel.add(swRim);
  const swSpoke = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.02), chromeMat);
  steeringWheel.add(swSpoke);
  const swMark = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.032, 0.03), accentMat);
  swMark.position.set(0, 0.155, 0);
  steeringWheel.add(swMark);
  chassis.add(steeringWheel);

  // License plates
  const plateGeo = new THREE.PlaneGeometry(0.5, 0.11);
  const plateMat = new THREE.MeshStandardMaterial({map: textures.licensePlate, roughness: 0.32});
  const frontPlate = new THREE.Mesh(plateGeo, plateMat);
  frontPlate.position.set(0, meta.bodyY - 0.24, meta.frontZ - 0.045);
  frontPlate.rotation.y = Math.PI;
  chassis.add(frontPlate);
  const rearPlate = new THREE.Mesh(plateGeo, plateMat);
  rearPlate.position.set(0, meta.bodyY - 0.08, meta.rearZ + 0.055);
  chassis.add(rearPlate);

  // Real spotlights only for player
  const headlightSpotLeft = new THREE.SpotLight(0xfff4dc, isPlayer ? 42 : 0, 52, Math.PI / 5, 0.52, 1.35);
  headlightSpotLeft.position.set(-0.62, 0.74, meta.frontZ);
  headlightSpotLeft.target.position.set(-0.55, 0, -24);
  if (isPlayer) {
    chassis.add(headlightSpotLeft);
    chassis.add(headlightSpotLeft.target);
  }
  const headlightSpotRight = new THREE.SpotLight(0xfff4dc, isPlayer ? 42 : 0, 52, Math.PI / 5, 0.52, 1.35);
  headlightSpotRight.position.set(0.62, 0.74, meta.frontZ);
  headlightSpotRight.target.position.set(0.55, 0, -24);
  if (isPlayer) {
    chassis.add(headlightSpotRight);
    chassis.add(headlightSpotRight.target);
  }

  // Nitro flames
  const flameGeo = new THREE.ConeGeometry(0.088, 0.88, 12);
  flameGeo.rotateX(Math.PI / 2);
  const flameMat = new THREE.MeshBasicMaterial({color: 0x1fc7b6, transparent: true, opacity: 0.92});
  const nitroFlameLeft = new THREE.Mesh(flameGeo, flameMat);
  nitroFlameLeft.position.set(-0.56, 0.31, meta.rearZ + 0.46);
  nitroFlameLeft.visible = false;
  chassis.add(nitroFlameLeft);
  const nitroFlameRight = new THREE.Mesh(flameGeo, flameMat);
  nitroFlameRight.position.set(0.56, 0.31, meta.rearZ + 0.46);
  nitroFlameRight.visible = false;
  chassis.add(nitroFlameRight);

  // Realistic Wheels
  const tireMat = new THREE.MeshStandardMaterial({color: 0x14171d, roughness: 0.86, metalness: 0.06});
  const rimMat = new THREE.MeshStandardMaterial({color: 0xd0d8e4, metalness: 0.92, roughness: 0.16});
  const darkAlloyMat = new THREE.MeshStandardMaterial({color: 0x1a202c, metalness: 0.65, roughness: 0.38});
  const rotorMat = new THREE.MeshStandardMaterial({color: 0x8b95a5, metalness: 0.85, roughness: 0.32});
  const caliperMat = new THREE.MeshStandardMaterial({color: style === 'sport' ? 0xff4242 : 0x1fc7b6, metalness: 0.52, roughness: 0.28});

  function mountWheel(x: number, z: number) {
    const pivot = new THREE.Group();
    pivot.position.set(x, meta.wheelR, z);
    const caliper = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.09, 4, 8), caliperMat);
    caliper.position.set(x < 0 ? 0.06 : -0.06, 0.04, 0.11);
    pivot.add(caliper);
    const mesh = createRealisticWheel(meta.wheelR, style === 'suv' ? 0.28 : 0.24, tireMat, rimMat, darkAlloyMat, accentMat, rotorMat);
    pivot.add(mesh);
    root.add(pivot);
    return {pivot, mesh};
  }

  const fl = mountWheel(-meta.wheelX, meta.wheelZ[0]);
  const fr = mountWheel(meta.wheelX, meta.wheelZ[0]);
  const rl = mountWheel(-meta.wheelX, meta.wheelZ[1]);
  const rr = mountWheel(meta.wheelX, meta.wheelZ[1]);

  const rig: CarRig = {
    root,
    chassis,
    wheelPivots: {fl: fl.pivot, fr: fr.pivot, rl: rl.pivot, rr: rr.pivot},
    wheelMeshes: {fl: fl.mesh, fr: fr.mesh, rl: rl.mesh, rr: rr.mesh},
    steeringWheel,
    headlightMat,
    taillightMat,
    signalLeftMat,
    signalRightMat,
    nitroFlameLeft,
    nitroFlameRight,
    headlightSpotLeft,
    headlightSpotRight,
    wheelRadius: meta.wheelR,
    setLights: (headlights, braking, sigL, sigR) => {
      headlightMat.emissiveIntensity = headlights ? 2.5 : 0.08;
      if (isPlayer) {
        headlightSpotLeft.intensity = headlights ? 42 : 0;
        headlightSpotRight.intensity = headlights ? 42 : 0;
      }
      taillightMat.emissiveIntensity = braking ? 3.5 : headlights ? 1.25 : 0.14;
      signalLeftMat.emissiveIntensity = sigL ? 2.8 : 0;
      signalRightMat.emissiveIntensity = sigR ? 2.8 : 0;
    },
    setNitro: (active, intensity) => {
      nitroFlameLeft.visible = active;
      nitroFlameRight.visible = active;
      if (active) {
        const s = 0.75 + Math.random() * 0.45 * intensity;
        nitroFlameLeft.scale.set(1, 1, s);
        nitroFlameRight.scale.set(1, 1, s);
      }
    },
    setAppearance: (bodyHex, rimStyle) => {
      if (style !== 'police' && /^#[0-9a-fA-F]{6}$/.test(bodyHex)) {
        bodyPaint.color.set(bodyHex);
      }
      if (rimStyle === 'gold') {
        rimMat.color.set('#E2B857');
        rimMat.metalness = 0.94;
        rimMat.roughness = 0.16;
      } else if (rimStyle === 'sport') {
        rimMat.color.set('#232936');
        rimMat.metalness = 0.78;
        rimMat.roughness = 0.24;
      } else {
        rimMat.color.set('#D0D8E4');
        rimMat.metalness = 0.92;
        rimMat.roughness = 0.16;
      }
    },
    setDoorOpen: (open01: number) => {
      driverDoorPivot.rotation.y = -Math.max(0, Math.min(1, open01)) * 1.05;
    },
    setDriverVisible: (visible: boolean) => {
      driverGroup.visible = visible;
    },
  };

  return {rig, shapeMeta: meta};
}

export function buildVehicleBySpec(
  spec: VehicleSpec,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
  isPlayer = true,
): CarRig {
  const style: BodyStyle =
    spec.category === 'sport'
      ? 'sport'
      : spec.category === 'suv'
        ? 'suv'
        : spec.category === 'electric'
          ? 'electric'
          : spec.category === 'commercial'
            ? 'minivan'
            : 'sedan';
  return buildCoreRig(spec, style, textures, isSoftwareGl, isPlayer).rig;
}

export function buildPolicePatrolRig(
  spec: VehicleSpec,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): PoliceRig {
  const {rig, shapeMeta} = buildCoreRig(spec, 'police', textures, isSoftwareGl, false);

  const navyMat = new THREE.MeshPhysicalMaterial({color: 0x132a52, metalness: 0.42, roughness: 0.2, clearcoat: 0.95});
  const goldMat = new THREE.MeshStandardMaterial({color: 0xe9b44c, metalness: 0.72, roughness: 0.24});
  const chromeMat = new THREE.MeshStandardMaterial({color: 0xd9e2ec, metalness: 0.9, roughness: 0.18});

  // Navy side door trim & gold stripe
  for (const side of [-1, 1]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.22, 2.2), navyMat);
    band.position.set(side * (shapeMeta.width * 0.525), 0.72, 0.02);
    rig.chassis.add(band);
    const goldBand = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.052, 2.25), goldMat);
    goldBand.position.set(side * (shapeMeta.width * 0.528), 0.85, 0.02);
    rig.chassis.add(goldBand);
  }

  // Tubular front push-bar
  const pushGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.44, 10);
  for (const sx of [-0.4, 0.4]) {
    const post = new THREE.Mesh(pushGeo, chromeMat);
    post.position.set(sx, 0.5, shapeMeta.frontZ - 0.14);
    rig.chassis.add(post);
  }
  const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.92, 10), chromeMat);
  cross.rotation.z = Math.PI / 2;
  cross.position.set(0, 0.68, shapeMeta.frontZ - 0.16);
  rig.chassis.add(cross);

  // Sleek aerodynamic curved lightbar
  const barBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.98, 6, 12), new THREE.MeshStandardMaterial({color: 0x161b24, metalness: 0.7, roughness: 0.3}));
  barBase.rotation.z = Math.PI / 2;
  barBase.position.set(0, shapeMeta.roofY + 0.11, 0.12);
  rig.chassis.add(barBase);

  const redMat = new THREE.MeshStandardMaterial({color: 0xff2a2a, emissive: 0xff1111, emissiveIntensity: 0.25, roughness: 0.1});
  const blueMat = new THREE.MeshStandardMaterial({color: 0x2563eb, emissive: 0x2563eb, emissiveIntensity: 0.25, roughness: 0.1});

  const redPod = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.34, 6, 12), redMat);
  redPod.rotation.z = Math.PI / 2;
  redPod.position.set(-0.29, shapeMeta.roofY + 0.145, 0.12);
  rig.chassis.add(redPod);

  const bluePod = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.34, 6, 12), blueMat);
  bluePod.rotation.z = Math.PI / 2;
  bluePod.position.set(0.29, shapeMeta.roofY + 0.145, 0.12);
  rig.chassis.add(bluePod);

  const redGlow = new THREE.PointLight(0xff2222, 0, 16, 1.5);
  redGlow.position.set(-0.36, shapeMeta.roofY + 0.45, 0.12);
  rig.chassis.add(redGlow);

  const blueGlow = new THREE.PointLight(0x2588ff, 0, 16, 1.5);
  blueGlow.position.set(0.36, shapeMeta.roofY + 0.45, 0.12);
  rig.chassis.add(blueGlow);

  return {
    ...rig,
    setSirenLights: (active: boolean, t: number) => {
      if (!active) {
        redMat.emissiveIntensity = 0.2;
        blueMat.emissiveIntensity = 0.2;
        redGlow.intensity = 0;
        blueGlow.intensity = 0;
        return;
      }
      const pulse = Math.floor(t * 7.5) % 2 === 0;
      redMat.emissiveIntensity = pulse ? 5.2 : 0.2;
      blueMat.emissiveIntensity = pulse ? 0.2 : 5.2;
      redGlow.intensity = pulse ? 12 : 0.4;
      blueGlow.intensity = pulse ? 0.4 : 12;
    },
  };
}
