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

type BodyStyle =
  | 'sedan'
  | 'classic'
  | 'hatchback'
  | 'sport'
  | 'suv'
  | 'electric'
  | 'minivan'
  | 'cargo'
  | 'police';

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

  if (style === 'hatchback') {
    body.moveTo(-1.82, 0.28);
    body.quadraticCurveTo(-1.92, 0.54, -1.72, 0.78);
    body.quadraticCurveTo(-1.38, 0.9, -0.78, 0.94);
    body.lineTo(1.52, 0.94);
    body.quadraticCurveTo(1.86, 0.88, 1.88, 0.58);
    body.lineTo(1.82, 0.28);
    body.closePath();

    cabin.moveTo(-0.92, 0);
    cabin.quadraticCurveTo(-0.46, 0.62, 0.08, 0.66);
    cabin.lineTo(1.36, 0.64);
    cabin.quadraticCurveTo(1.74, 0.54, 1.8, 0);
    cabin.closePath();

    return {
      body, cabin, width: 1.78, cabinWidth: 1.44,
      wheelZ: [-1.22, 1.18], wheelX: 0.89, wheelR: 0.31,
      bodyY: 0.62, cabinY: 1.24, cabinZ: 0.22,
      roofY: 1.56, roofLen: 1.48, rearZ: 1.88, frontZ: -1.89,
      hoodY: 0.8, beltY: 0.94,
    };
  }

  if (style === 'cargo') {
    // Authentic cab-over light freight truck chassis
    body.moveTo(-2.5, 0.42);
    body.quadraticCurveTo(-2.62, 0.72, -2.54, 1.14);
    body.lineTo(-1.26, 1.18);
    body.lineTo(2.6, 0.92);
    body.lineTo(2.62, 0.46);
    body.closePath();

    cabin.moveTo(-2.36, 0);
    cabin.quadraticCurveTo(-2.12, 0.82, -1.78, 0.9);
    cabin.lineTo(-0.84, 0.9);
    cabin.lineTo(-0.82, 0);
    cabin.closePath();

    return {
      body, cabin, width: 2.1, cabinWidth: 1.94,
      wheelZ: [-1.62, 1.45], wheelX: 1.0, wheelR: 0.42,
      bodyY: 0.78, cabinY: 1.62, cabinZ: -1.52,
      roofY: 2.14, roofLen: 1.02, rearZ: 2.66, frontZ: -2.6,
      hoodY: 1.12, beltY: 1.22,
    };
  }

  if (style === 'classic') {
    body.moveTo(-2.22, 0.3);
    body.lineTo(-2.28, 0.74);
    body.lineTo(-1.95, 0.88);
    body.lineTo(-0.92, 0.96);
    body.lineTo(1.26, 0.96);
    body.lineTo(2.18, 0.92);
    body.lineTo(2.22, 0.3);
    body.closePath();

    cabin.moveTo(-0.92, 0);
    cabin.lineTo(-0.46, 0.58);
    cabin.lineTo(0.88, 0.58);
    cabin.lineTo(1.3, 0);
    cabin.closePath();

    return {
      body, cabin, width: 1.84, cabinWidth: 1.46,
      wheelZ: [-1.36, 1.32], wheelX: 0.93, wheelR: 0.33,
      bodyY: 0.63, cabinY: 1.25, cabinZ: 0.14,
      roofY: 1.56, roofLen: 1.32, rearZ: 2.24, frontZ: -2.28,
      hoodY: 0.84, beltY: 0.96,
    };
  }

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
    body.moveTo(-2.32, 0.24);
    body.quadraticCurveTo(-2.42, 0.45, -2.08, 0.65);
    body.quadraticCurveTo(-1.66, 0.78, -0.82, 0.85);
    body.lineTo(1.16, 0.87);
    body.quadraticCurveTo(2.18, 0.88, 2.34, 0.62);
    body.lineTo(2.26, 0.25);
    body.closePath();

    cabin.moveTo(-1.02, 0);
    cabin.quadraticCurveTo(-0.46, 0.5, 0.18, 0.54);
    cabin.quadraticCurveTo(0.84, 0.5, 1.52, 0);
    cabin.closePath();

    return {
      body, cabin, width: 2.02, cabinWidth: 1.48,
      wheelZ: [-1.44, 1.36], wheelX: 1.03, wheelR: 0.35,
      bodyY: 0.56, cabinY: 1.14, cabinZ: 0.16,
      roofY: 1.39, roofLen: 1.08, rearZ: 2.34, frontZ: -2.35,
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
    new THREE.PlaneGeometry(meta.width * 1.32, (meta.rearZ - meta.frontZ) * 1.08),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.68,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  root.add(shadow);

  // Premium clearcoat automotive PBR materials (balanced so daylight never washes them out)
  const bodyPaint = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(style === 'police' ? '#ECEFF4' : spec.bodyColor),
    metalness: style === 'police' ? 0.18 : 0.38,
    roughness: style === 'police' ? 0.22 : 0.22,
    clearcoat: 0.85,
    clearcoatRoughness: 0.1,
  });
  const trimDark = new THREE.MeshStandardMaterial({color: 0x161b24, metalness: 0.22, roughness: 0.58});
  const glossBlack = new THREE.MeshPhysicalMaterial({color: 0x0e131b, metalness: 0.4, roughness: 0.18, clearcoat: 0.65});
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(style === 'police' ? '#1FC7B6' : spec.accentColor),
    metalness: 0.55,
    roughness: 0.26,
  });
  const chromeMat = new THREE.MeshStandardMaterial({color: 0xdce4ee, metalness: 0.92, roughness: 0.16});
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0c1b2e,
    metalness: 0.28,
    roughness: 0.06,
    transparent: true,
    opacity: isSoftwareGl ? 0.72 : 0.62,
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
    bevelThickness: 0.12,
    bevelSize: 0.075,
    bevelSegments: 5,
    curveSegments: 24,
  });
  bodyGeo.center();
  bodyGeo.rotateY(-Math.PI / 2);
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyPaint);
  bodyMesh.position.y = meta.bodyY;
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  chassis.add(bodyMesh);

  // Subtle hood crease strips for crisp automotive definition (no bulbous sphere)
  for (const side of [-1, 1]) {
    const crease = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.024, 1.05), bodyPaint);
    crease.position.set(side * 0.42, meta.hoodY + 0.095, -1.42);
    crease.rotation.y = side * -0.05;
    crease.rotation.x = 0.04;
    chassis.add(crease);
  }

  // Distinct sculpted front & rear bumpers (clean horizontal wraps, zero wedges)
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(meta.width * 0.96, 0.28, 0.22), bodyPaint);
  frontBumper.position.set(0, 0.44, meta.frontZ + 0.09);
  chassis.add(frontBumper);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(meta.width * 0.96, 0.3, 0.22), bodyPaint);
  rearBumper.position.set(0, 0.46, meta.rearZ - 0.09);
  chassis.add(rearBumper);

  // Dark recessed wheel-well liners behind wheels so tires never look floating
  const wellMat = new THREE.MeshStandardMaterial({color: 0x0c0f15, roughness: 0.92});
  for (const side of [-1, 1]) {
    for (const wz of meta.wheelZ) {
      const liner = new THREE.Mesh(
        new THREE.CylinderGeometry(meta.wheelR + 0.04, meta.wheelR + 0.04, 0.32, 16),
        wellMat,
      );
      liner.rotation.z = Math.PI / 2;
      liner.position.set(side * (meta.width * 0.39), meta.wheelR + 0.02, wz);
      chassis.add(liner);
    }
  }

  // 2. Tapered Tumblehome Cabin Greenhouse (distinct glass + painted roof crown)
  const cabinGeo = new THREE.ExtrudeGeometry(meta.cabin, {
    depth: meta.cabinWidth - 0.14,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.055,
    bevelSegments: 4,
    curveSegments: 20,
  });
  cabinGeo.center();
  cabinGeo.rotateY(-Math.PI / 2);
  const posAttr = cabinGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    const t = Math.max(0, Math.min(1, (y + 0.34) / 0.7));
    posAttr.setX(i, posAttr.getX(i) * (1 - t * 0.14));
  }
  cabinGeo.computeVertexNormals();

  const cabinGlass = new THREE.Mesh(cabinGeo, glassMat);
  cabinGlass.position.set(0, meta.cabinY, meta.cabinZ);
  cabinGlass.renderOrder = 2;
  chassis.add(cabinGlass);

  // Crisp, clean beveled roof cap matched directly to cabin footprint
  const roofMat = style === 'police'
    ? new THREE.MeshPhysicalMaterial({color: 0x13284d, roughness: 0.24, metalness: 0.36, clearcoat: 0.8})
    : bodyPaint;
  const roofCap = new THREE.Mesh(
    new THREE.BoxGeometry(meta.cabinWidth * 0.84, 0.085, meta.roofLen),
    roofMat,
  );
  roofCap.position.set(0, meta.roofY + 0.01, meta.cabinZ + (style === 'suv' ? 0.08 : 0.04));
  roofCap.castShadow = true;
  chassis.add(roofCap);

  // Subtle curved roof crown trim
  const roofBevel = new THREE.Mesh(
    new THREE.BoxGeometry(meta.cabinWidth * 0.76, 0.055, meta.roofLen * 0.88),
    roofMat,
  );
  roofBevel.position.set(0, meta.roofY + 0.055, meta.cabinZ + (style === 'suv' ? 0.08 : 0.04));
  chassis.add(roofBevel);

  // Shark-fin roof antenna
  const sharkFin = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.13, 4), glossBlack);
  sharkFin.scale.set(0.45, 1.0, 1.75);
  sharkFin.position.set(0, meta.roofY + 0.11, meta.cabinZ + meta.roofLen * 0.34);
  chassis.add(sharkFin);

  // Rounded A/B/C pillars framing front, side, and rear windows crisply
  for (const side of [-1, 1]) {
    const aCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * (meta.cabinWidth * 0.5), meta.beltY, -0.84),
      new THREE.Vector3(side * (meta.cabinWidth * 0.42), meta.roofY, -0.34),
    ]);
    chassis.add(new THREE.Mesh(new THREE.TubeGeometry(aCurve, 6, 0.036, 8, false), roofMat));

    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.05, meta.roofY - meta.beltY, 0.08), glossBlack);
    bPillar.position.set(side * (meta.cabinWidth * 0.455), (meta.roofY + meta.beltY) * 0.5, 0.18);
    chassis.add(bPillar);

    const cCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * (meta.cabinWidth * 0.49), meta.beltY, style === 'suv' ? 1.52 : 1.18),
      new THREE.Vector3(side * (meta.cabinWidth * 0.42), meta.roofY, style === 'suv' ? 1.2 : 0.62),
    ]);
    chassis.add(new THREE.Mesh(new THREE.TubeGeometry(cCurve, 6, 0.042, 8, false), roofMat));

    // Clean window sill trim line along beltline
    const sillTrim = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.03, style === 'suv' ? 2.45 : 1.98), chromeMat);
    sillTrim.position.set(side * (meta.cabinWidth * 0.52), meta.beltY + 0.015, 0.2);
    chassis.add(sillTrim);

    // Flared sculpted wheel-arch fenders
    const archGeo = new THREE.TorusGeometry(meta.wheelR + 0.065, 0.058, 10, 24, Math.PI);
    archGeo.rotateY(Math.PI / 2);
    for (const wz of meta.wheelZ) {
      const arch = new THREE.Mesh(archGeo, style === 'suv' ? trimDark : bodyPaint);
      arch.position.set(side * (meta.width * 0.495), meta.wheelR + 0.02, wz);
      chassis.add(arch);
    }

    // Side rocker skirt & subtle accent line
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 2.28), glossBlack);
    skirt.position.set(side * (meta.width * 0.49), 0.3, 0);
    chassis.add(skirt);

    const spear = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.035, 2.22), accentMat);
    spear.position.set(side * (meta.width * 0.525), meta.bodyY * 0.72, 0);
    chassis.add(spear);

    // Door seam + rear door handle (symmetric!)
    const rearSeam = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.48, 0.012), trimDark);
    rearSeam.position.set(side * (meta.width * 0.51), meta.bodyY + 0.08, 0.92);
    chassis.add(rearSeam);

    const rHandle = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.13, 4, 8), chromeMat);
    rHandle.rotation.x = Math.PI / 2;
    rHandle.position.set(side * (meta.width * 0.525), meta.bodyY + 0.24, 0.68);
    chassis.add(rHandle);

    // Symmetric passenger-side mirror on stalk + front handle
    if (side === 1) {
      const fHandleR = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.13, 4, 8), chromeMat);
      fHandleR.rotation.x = Math.PI / 2;
      fHandleR.position.set(meta.width * 0.525, meta.bodyY + 0.24, 0.04);
      chassis.add(fHandleR);

      const stalkR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.036, 0.045), glossBlack);
      stalkR.position.set(meta.width * 0.52, meta.beltY + 0.06, -0.58);
      chassis.add(stalkR);

      const mCap = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), bodyPaint);
      mCap.scale.set(1.25, 0.62, 0.8);
      mCap.position.set(meta.width * 0.59, meta.beltY + 0.09, -0.58);
      chassis.add(mCap);
    }
  }

  // 3. Hinged Opening Driver Door (Left side, flush when closed, swings smoothly on F!)
  const driverDoorPivot = new THREE.Group();
  driverDoorPivot.position.set(-meta.width * 0.505, meta.bodyY + 0.06, -0.68);
  chassis.add(driverDoorPivot);

  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.42, 0.92), bodyPaint);
  doorPanel.position.set(-0.008, 0.01, 0.46);
  driverDoorPivot.add(doorPanel);

  const doorHandle = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.13, 4, 8), chromeMat);
  doorHandle.rotation.x = Math.PI / 2;
  doorHandle.position.set(-0.032, 0.18, 0.72);
  driverDoorPivot.add(doorHandle);

  const stalkL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.036, 0.045), glossBlack);
  stalkL.position.set(-0.055, meta.beltY - meta.bodyY, 0.1);
  driverDoorPivot.add(stalkL);

  const driverMirror = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), bodyPaint);
  driverMirror.scale.set(1.25, 0.62, 0.8);
  driverMirror.position.set(-0.14, meta.beltY - meta.bodyY + 0.03, 0.1);
  driverDoorPivot.add(driverMirror);

  // 4. Sculpted Front Fascia: Slatted Hex Grille, Clean Front Lip (NO triangle!), Headlights
  const grilleBezel = new THREE.Mesh(
    new THREE.TorusGeometry(0.4, 0.028, 8, 6),
    chromeMat,
  );
  grilleBezel.scale.set(1.36, 0.42, 1.0);
  grilleBezel.position.set(0, meta.bodyY - 0.09, meta.frontZ + 0.005);
  chassis.add(grilleBezel);

  const grilleBack = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.39, 0.05, 6), glossBlack);
  grilleBack.rotation.x = Math.PI / 2;
  grilleBack.scale.set(1.32, 1.0, 0.4);
  grilleBack.position.set(0, meta.bodyY - 0.09, meta.frontZ + 0.02);
  chassis.add(grilleBack);

  for (let row = -1; row <= 1; row++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.016, 0.028), chromeMat);
    slat.position.set(0, meta.bodyY - 0.09 + row * 0.062, meta.frontZ - 0.012);
    chassis.add(slat);
  }

  const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), chromeMat);
  emblem.scale.set(1.0, 1.0, 0.32);
  emblem.position.set(0, meta.bodyY + 0.09, meta.frontZ - 0.01);
  chassis.add(emblem);

  // Clean horizontal front aerodynamic splitter lip (replaces buggy partial-Cylinder triangle!)
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(meta.width * 0.9, 0.045, 0.16), glossBlack);
  splitter.position.set(0, 0.285, meta.frontZ + 0.06);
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

  // Clean horizontal rear diffuser valance (replaces buggy partial-Cylinder triangle!)
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(meta.width * 0.86, 0.14, 0.12), glossBlack);
  diffuser.position.set(0, 0.31, meta.rearZ - 0.03);
  chassis.add(diffuser);
  for (const fx of [-0.32, -0.1, 0.1, 0.32]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.13, 0.1), glossBlack);
    fin.position.set(fx, 0.31, meta.rearZ);
    chassis.add(fin);
  }

  // Signature model-specific silhouette hardware (SUV rack + rear spare, EV lightbar, cargo freight box, minivan trim)
  if (style === 'suv') {
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.85, 10), chromeMat);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(side * 0.54, meta.roofY + 0.09, 0.42);
      chassis.add(rail);
    }
    const crossRack = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.035, 0.12), glossBlack);
    crossRack.position.set(0, meta.roofY + 0.11, 0.1);
    chassis.add(crossRack);
    const spareTire = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.2, 20), glossBlack);
    spareTire.rotation.x = Math.PI / 2;
    spareTire.position.set(0, 1.08, meta.rearZ + 0.09);
    chassis.add(spareTire);
    const spareCap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.22, 16), bodyPaint);
    spareCap.rotation.x = Math.PI / 2;
    spareCap.position.set(0, 1.08, meta.rearZ + 0.1);
    chassis.add(spareCap);
  }
  if (style === 'electric') {
    const evBar = new THREE.Mesh(new THREE.BoxGeometry(meta.width * 0.78, 0.036, 0.06), drlMat);
    evBar.position.set(0, meta.bodyY + 0.11, meta.frontZ + 0.01);
    chassis.add(evBar);
  }
  if (style === 'cargo') {
    const freightMat = new THREE.MeshStandardMaterial({color: 0xe2e6ec, roughness: 0.46, metalness: 0.18});
    const freightBox = new THREE.Mesh(new THREE.BoxGeometry(2.14, 1.82, 3.35), freightMat);
    freightBox.position.set(0, 1.82, 0.92);
    freightBox.castShadow = true;
    freightBox.receiveShadow = true;
    chassis.add(freightBox);
    const freightBand = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.14, 3.38), accentMat);
    freightBand.position.set(0, 1.38, 0.92);
    chassis.add(freightBand);
    for (let ry = 1.68; ry <= 2.48; ry += 0.36) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.035, 3.25), new THREE.MeshStandardMaterial({color: 0xcbd2db, roughness: 0.5}));
      rib.position.set(0, ry, 0.92);
      chassis.add(rib);
    }
  }
  if (style === 'minivan') {
    for (const side of [-1, 1]) {
      const slideRail = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.024, 1.15), chromeMat);
      slideRail.position.set(side * (meta.width * 0.515), 1.05, 0.75);
      chassis.add(slideRail);
    }
  }
  if (style === 'sport') {
    // Extra inner exhaust tips for quad exhaust look
    for (const side of [-1, 1]) {
      const innerPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.2, 14), chromeMat);
      innerPipe.rotation.x = Math.PI / 2;
      innerPipe.position.set(side * 0.41, 0.31, meta.rearZ - 0.03);
      chassis.add(innerPipe);
    }
  }

  // ---- Toggleable Visual Tuning Parts (Spoiler Lip / GT Wing / Turbo Intercooler & Scoop) ----
  const spoilerLipGroup = new THREE.Group();
  const lipMesh = new THREE.Mesh(new THREE.BoxGeometry(meta.width * 0.78, 0.06, 0.16), glossBlack);
  lipMesh.position.set(0, meta.beltY + 0.04, meta.rearZ - 0.14);
  lipMesh.rotation.x = 0.25;
  spoilerLipGroup.add(lipMesh);
  chassis.add(spoilerLipGroup);

  const spoilerGtGroup = new THREE.Group();
  const wing = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, meta.width * 0.82, 4, 10), glossBlack);
  wing.rotation.z = Math.PI / 2;
  wing.scale.set(1.0, 1.0, 2.5);
  wing.position.set(0, meta.bodyY + (style === 'hatchback' ? 0.94 : 0.54), meta.rearZ - 0.14);
  spoilerGtGroup.add(wing);
  for (const side of [-1, 1]) {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.28, 0.14), glossBlack);
    pylon.position.set(side * (meta.width * 0.25), meta.bodyY + (style === 'hatchback' ? 0.8 : 0.4), meta.rearZ - 0.16);
    spoilerGtGroup.add(pylon);
    const endPlate = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.16, 0.28), accentMat);
    endPlate.position.set(side * (meta.width * 0.42), meta.bodyY + (style === 'hatchback' ? 0.94 : 0.54), meta.rearZ - 0.14);
    spoilerGtGroup.add(endPlate);
  }
  chassis.add(spoilerGtGroup);

  const turboVisualGroup = new THREE.Group();
  const intercooler = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.16, 0.05),
    new THREE.MeshStandardMaterial({color: 0xc2ccd8, metalness: 0.94, roughness: 0.2}),
  );
  intercooler.position.set(0, 0.36, meta.frontZ + 0.01);
  turboVisualGroup.add(intercooler);
  if (style !== 'cargo' && style !== 'minivan') {
    const hoodScoop = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.055, 0.48), glossBlack);
    hoodScoop.position.set(0, meta.hoodY + 0.12, -1.28);
    turboVisualGroup.add(hoodScoop);
    const scoopLip = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.028, 0.04), accentMat);
    scoopLip.position.set(0, meta.hoodY + 0.125, -1.52);
    turboVisualGroup.add(scoopLip);
  }
  chassis.add(turboVisualGroup);

  spoilerLipGroup.visible = style === 'sedan' || style === 'electric';
  spoilerGtGroup.visible = style === 'sport';
  turboVisualGroup.visible = style === 'sport';

  // 6. Detailed Interior Cockpit + Contoured Seats + Properly Seated Driver (never pokes through roof!)
  const driverHeadY = Math.min(meta.cabinY - 0.04, meta.roofY - 0.26);
  const dash = new THREE.Mesh(new THREE.BoxGeometry(meta.cabinWidth - 0.18, 0.3, 0.44), interiorDark);
  dash.position.set(0, meta.beltY - 0.06, -0.5);
  chassis.add(dash);

  const dashScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.4, 0.12),
    new THREE.MeshBasicMaterial({map: textures.dashCluster}),
  );
  dashScreen.position.set(-0.34, meta.beltY + 0.02, -0.27);
  chassis.add(dashScreen);

  const infoScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.22, 0.13),
    new THREE.MeshStandardMaterial({color: 0x0b1524, emissive: 0x1fc7b6, emissiveIntensity: 0.45}),
  );
  infoScreen.position.set(0.03, meta.beltY + 0.04, -0.26);
  chassis.add(infoScreen);

  for (const sx of [-0.35, 0.35]) {
    const seatBack = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.24, 6, 10), interiorLeather);
    seatBack.scale.set(1.0, 1.0, 0.36);
    seatBack.position.set(sx, driverHeadY - 0.26, 0.28);
    seatBack.rotation.x = -0.16;
    chassis.add(seatBack);
    const headrest = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), interiorLeather);
    headrest.scale.set(1.1, 0.82, 0.6);
    headrest.position.set(sx, driverHeadY - 0.03, 0.32);
    chassis.add(headrest);
  }

  // Seated driver safely inside cabin well below roof ceiling
  const driverGroup = new THREE.Group();
  const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.092, 12, 10), new THREE.MeshStandardMaterial({color: 0xd9af8b, roughness: 0.72}));
  dHead.position.set(-0.35, driverHeadY, 0.09);
  const dHair = new THREE.Mesh(new THREE.SphereGeometry(0.097, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({color: 0x1e1b18}));
  dHair.position.set(-0.35, driverHeadY + 0.012, 0.096);
  const dTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.22, 6, 10), new THREE.MeshStandardMaterial({color: 0x2456d6, roughness: 0.78}));
  dTorso.position.set(-0.35, driverHeadY - 0.24, 0.12);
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

  // Nitro flames + turquoise-gold particle sparks trail
  const flameGeo = new THREE.ConeGeometry(0.088, 0.92, 12);
  flameGeo.rotateX(Math.PI / 2);
  const flameMat = new THREE.MeshBasicMaterial({color: 0x1fc7b6, transparent: true, opacity: 0.92});
  const nitroFlameLeft = new THREE.Mesh(flameGeo, flameMat);
  nitroFlameLeft.position.set(-0.56, 0.31, meta.rearZ + 0.48);
  nitroFlameLeft.visible = false;
  chassis.add(nitroFlameLeft);
  const nitroFlameRight = new THREE.Mesh(flameGeo, flameMat);
  nitroFlameRight.position.set(0.56, 0.31, meta.rearZ + 0.48);
  nitroFlameRight.visible = false;
  chassis.add(nitroFlameRight);

  const nitroSparkCount = 28;
  const nitroSparkPos = new Float32Array(nitroSparkCount * 3);
  for (let i = 0; i < nitroSparkCount; i++) {
    nitroSparkPos[i * 3] = (i % 2 === 0 ? -0.56 : 0.56) + (Math.random() - 0.5) * 0.18;
    nitroSparkPos[i * 3 + 1] = 0.28 + Math.random() * 0.16;
    nitroSparkPos[i * 3 + 2] = meta.rearZ + 0.5 + Math.random() * 2.2;
  }
  const nitroSparkGeo = new THREE.BufferGeometry();
  nitroSparkGeo.setAttribute('position', new THREE.BufferAttribute(nitroSparkPos, 3));
  const nitroSparks = new THREE.Points(
    nitroSparkGeo,
    new THREE.PointsMaterial({
      color: 0x62f5e6,
      size: 0.16,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
  );
  nitroSparks.visible = false;
  chassis.add(nitroSparks);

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
      nitroSparks.visible = active;
      if (active) {
        const s = 0.75 + Math.random() * 0.5 * intensity;
        nitroFlameLeft.scale.set(1, 1, s);
        nitroFlameRight.scale.set(1, 1, s);
        const attr = nitroSparkGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < nitroSparkCount; i++) {
          let sz = attr.getZ(i) + 0.22 + Math.random() * 0.18;
          if (sz > meta.rearZ + 2.8) {
            sz = meta.rearZ + 0.42 + Math.random() * 0.3;
            attr.setX(i, (i % 2 === 0 ? -0.56 : 0.56) + (Math.random() - 0.5) * 0.2);
            attr.setY(i, 0.26 + Math.random() * 0.14);
          }
          attr.setZ(i, sz);
        }
        attr.needsUpdate = true;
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
    setTuning: ({spoiler, lowered, turbo}) => {
      const canWing = style !== 'cargo';
      spoilerLipGroup.visible = canWing && spoiler === 'lip';
      spoilerGtGroup.visible = canWing && spoiler === 'gt';
      turboVisualGroup.visible = turbo;
      const drop = Math.max(0, Math.min(2, lowered)) * 0.055;
      chassis.position.y = -drop;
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
  const idStyleMap: Record<string, BodyStyle> = {
    'zarafshon-s4': 'sedan',
    'qarshi-k2': 'hatchback',
    'toshkent-v3': 'minivan',
    'chust-m1': 'classic',
    'buxoro-ev': 'electric',
    'chimyon-suv': 'suv',
    'samarqand-gt': 'sport',
    'turon-cargo': 'cargo',
  };
  const style: BodyStyle =
    idStyleMap[spec.id] ||
    (spec.category === 'sport'
      ? 'sport'
      : spec.category === 'suv'
        ? 'suv'
        : spec.category === 'electric'
          ? 'electric'
          : spec.category === 'commercial'
            ? 'minivan'
            : 'sedan');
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
