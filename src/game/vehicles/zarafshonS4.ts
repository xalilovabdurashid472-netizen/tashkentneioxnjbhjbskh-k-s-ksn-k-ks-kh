/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import type {VehicleSpec} from '../../shared/types/game';
import type {ProceduralTextureSet} from '../textures';

export interface CarRig {
  root: THREE.Group; // World position & yaw heading
  chassis: THREE.Group; // Suspension pitch, roll & heave
  wheelPivots: {
    fl: THREE.Group; // Steering pivot
    fr: THREE.Group;
    rl: THREE.Group;
    rr: THREE.Group;
  };
  wheelMeshes: {
    fl: THREE.Group; // Rolling wheel
    fr: THREE.Group;
    rl: THREE.Group;
    rr: THREE.Group;
  };
  steeringWheel: THREE.Group;
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  signalLeftMat: THREE.MeshStandardMaterial;
  signalRightMat: THREE.MeshStandardMaterial;
  nitroFlameLeft: THREE.Mesh;
  nitroFlameRight: THREE.Mesh;
  headlightSpotLeft: THREE.SpotLight;
  headlightSpotRight: THREE.SpotLight;
  wheelRadius: number;
  setLights: (headlights: boolean, braking: boolean, signalLeft: boolean, signalRight: boolean) => void;
  setNitro: (active: boolean, intensity: number) => void;
  setAppearance: (bodyHex: string, rimStyle: 'standard' | 'sport' | 'gold') => void;
  setDoorOpen?: (open01: number) => void;
  setDriverVisible?: (visible: boolean) => void;
  setTuning?: (opts: {spoiler: 'none' | 'lip' | 'gt'; lowered: number; turbo: boolean}) => void;
}

/**
 * Builds the original multi-part Zarafshon S4 sedan.
 * Local coordinates: Front nose points toward -Z, Rear trunk toward +Z.
 * Ground sits at Y = 0.
 */
export function buildZarafshonS4(
  spec: VehicleSpec,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): CarRig {
  const root = new THREE.Group();
  root.name = 'ZarafshonS4';

  const chassis = new THREE.Group();
  root.add(chassis);

  // Soft contact shadow grounded right under the car
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.65, 5.45),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.04;
  root.add(shadowPlane);

  // PBR Materials
  const bodyPaint = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(spec.bodyColor),
    metalness: 0.25,
    roughness: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const trimDark = new THREE.MeshStandardMaterial({
    color: 0x161b24,
    metalness: 0.2,
    roughness: 0.65,
  });

  const accentTurquoise = new THREE.MeshStandardMaterial({
    color: new THREE.Color(spec.accentColor),
    metalness: 0.55,
    roughness: 0.28,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd9e1ec,
    metalness: 0.92,
    roughness: 0.16,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x102030,
    metalness: 0.05,
    roughness: 0.08,
    transparent: true,
    opacity: isSoftwareGl ? 0.55 : 0.48,
    depthWrite: false,
  });

  const interiorDark = new THREE.MeshStandardMaterial({
    color: 0x1a202c,
    roughness: 0.85,
    metalness: 0.05,
  });

  const interiorLeather = new THREE.MeshStandardMaterial({
    color: 0x3b2c22,
    roughness: 0.62,
    metalness: 0.05,
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xf4f8ff,
    emissive: 0xddeeff,
    emissiveIntensity: 1.8,
    roughness: 0.1,
    metalness: 0.1,
  });

  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0x8a1c1c,
    emissive: 0xff2b2b,
    emissiveIntensity: 0.8,
    roughness: 0.2,
    metalness: 0.1,
  });

  const signalLeftMat = new THREE.MeshStandardMaterial({
    color: 0x6b4510,
    emissive: 0xffaa22,
    emissiveIntensity: 0,
    roughness: 0.25,
  });

  const signalRightMat = new THREE.MeshStandardMaterial({
    color: 0x6b4510,
    emissive: 0xffaa22,
    emissiveIntensity: 0,
    roughness: 0.25,
  });

  const wheelRadius = 0.34;
  const wheelWidth = 0.24;

  // 1. Lower extruded side profile body (sleek modern sedan silhouette)
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-2.18, 0.32); // Front lower chin (will map to -Z via rotateY)
  bodyShape.lineTo(-2.22, 0.66); // Front nose vertical
  bodyShape.quadraticCurveTo(-2.18, 0.84, -1.9, 0.88); // Hood leading edge
  bodyShape.lineTo(-0.85, 0.96); // Hood rear
  bodyShape.lineTo(1.22, 0.96); // Beltline
  bodyShape.lineTo(2.14, 0.92); // Trunk top
  bodyShape.quadraticCurveTo(2.26, 0.84, 2.24, 0.56); // Rear bumper
  bodyShape.lineTo(2.18, 0.32); // Rear diffuser
  bodyShape.closePath();

  const bodyExtrude = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 1.78,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  bodyExtrude.center();
  // Rotate so shape X maps directly to Z (nose at -Z, rear at +Z)
  bodyExtrude.rotateY(-Math.PI / 2);

  const lowerBody = new THREE.Mesh(bodyExtrude, bodyPaint);
  lowerBody.position.set(0, 0.64, 0);
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  chassis.add(lowerBody);

  // 2. Sculpted cabin greenhouse roof profile
  const cabinShape = new THREE.Shape();
  cabinShape.moveTo(-1.05, 0.0);
  cabinShape.lineTo(-0.34, 0.54); // Windshield slope
  cabinShape.quadraticCurveTo(0.24, 0.62, 0.78, 0.52); // Roof arc
  cabinShape.lineTo(1.42, 0.0); // Fastback rear glass slope
  cabinShape.closePath();

  const cabinExtrude = new THREE.ExtrudeGeometry(cabinShape, {
    depth: 1.44,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  cabinExtrude.center();
  cabinExtrude.rotateY(-Math.PI / 2);

  // Outer cabin glass shell + dark roof cap
  const cabinGlass = new THREE.Mesh(cabinExtrude, glassMat);
  cabinGlass.position.set(0, 1.24, 0.14);
  cabinGlass.renderOrder = 2;
  chassis.add(cabinGlass);

  // Solid metallic roof panel on top of greenhouse
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.06, 1.22), bodyPaint);
  roofCap.position.set(0, 1.54, 0.18);
  roofCap.castShadow = true;
  chassis.add(roofCap);

  // B-pillar and A-pillar accents for crisp silhouette
  const pillarGeo = new THREE.BoxGeometry(0.05, 0.56, 0.09);
  for (const side of [-1, 1]) {
    const aPillar = new THREE.Mesh(pillarGeo, trimDark);
    aPillar.position.set(side * 0.72, 1.26, -0.58);
    aPillar.rotation.x = 0.85;
    chassis.add(aPillar);

    const bPillar = new THREE.Mesh(pillarGeo, trimDark);
    bPillar.position.set(side * 0.75, 1.26, 0.18);
    chassis.add(bPillar);

    const cPillar = new THREE.Mesh(pillarGeo, bodyPaint);
    cPillar.position.set(side * 0.72, 1.26, 1.06);
    cPillar.rotation.x = -0.82;
    chassis.add(cPillar);

    // Side skirts with subtle turquoise silk-road accent strip
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 2.55), trimDark);
    skirt.position.set(side * 0.96, 0.34, 0);
    chassis.add(skirt);

    const accentStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.035, 2.35),
      accentTurquoise,
    );
    accentStrip.position.set(side * 1.015, 0.36, 0);
    chassis.add(accentStrip);

    // Side mirrors
    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.06), trimDark);
    mirrorArm.position.set(side * 0.94, 1.04, -0.62);
    chassis.add(mirrorArm);

    const mirrorCap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.11, 0.13), bodyPaint);
    mirrorCap.position.set(side * 1.06, 1.06, -0.6);
    mirrorCap.castShadow = true;
    chassis.add(mirrorCap);

    // Flush door handles
    for (const dz of [-0.15, 0.72]) {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.035, 0.18), chromeMat);
      handle.position.set(side * 0.985, 0.86, dz);
      chassis.add(handle);
    }
  }

  // 3. Interior cockpit (visible from Salon camera!)
  const interiorFloor = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.12, 1.9), interiorDark);
  interiorFloor.position.set(0, 0.56, 0.1);
  chassis.add(interiorFloor);

  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.36, 0.52), interiorDark);
  dash.position.set(0, 0.96, -0.58);
  chassis.add(dash);

  const dashScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.14),
    new THREE.MeshBasicMaterial({map: textures.dashCluster}),
  );
  dashScreen.position.set(-0.34, 1.06, -0.31);
  chassis.add(dashScreen);

  const centerScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.26, 0.15),
    new THREE.MeshStandardMaterial({
      color: 0x0b1524,
      emissive: 0x1fc7b6,
      emissiveIntensity: 0.45,
      roughness: 0.2,
    }),
  );
  centerScreen.position.set(0.04, 1.05, -0.31);
  chassis.add(centerScreen);

  // Seats
  for (const sx of [-0.36, 0.36]) {
    const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.48), interiorLeather);
    seatBase.position.set(sx, 0.68, 0.05);
    chassis.add(seatBase);
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.54, 0.12), interiorLeather);
    seatBack.position.set(sx, 0.96, 0.26);
    seatBack.rotation.x = -0.18;
    chassis.add(seatBack);
  }

  // Steering wheel (animated with steerAngle!)
  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(-0.36, 1.03, -0.26);
  steeringWheel.rotation.x = 0.38;
  const swRim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 10, 24), interiorDark);
  steeringWheel.add(swRim);
  const swHub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 16), trimDark);
  swHub.rotation.x = Math.PI / 2;
  steeringWheel.add(swHub);
  const swSpoke = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.032, 0.02), chromeMat);
  steeringWheel.add(swSpoke);
  const swTopMark = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.032, 0.03), accentTurquoise);
  swTopMark.position.set(0, 0.16, 0);
  steeringWheel.add(swTopMark);
  chassis.add(steeringWheel);

  // 4. Front grille, emblem, bumper splitter, headlights
  const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.28, 0.08), trimDark);
  frontGrille.position.set(0, 0.58, -2.26);
  chassis.add(frontGrille);

  const grilleChrome = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.03, 0.09), chromeMat);
  grilleChrome.position.set(0, 0.72, -2.26);
  chassis.add(grilleChrome);

  // Original 8-point diamond emblem on front nose
  const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), accentTurquoise);
  emblem.scale.set(1, 1, 0.35);
  emblem.position.set(0, 0.72, -2.31);
  chassis.add(emblem);

  const frontSplitter = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.06, 0.24), trimDark);
  frontSplitter.position.set(0, 0.28, -2.18);
  chassis.add(frontSplitter);

  for (const side of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.09), headlightMat);
    hl.position.set(side * 0.68, 0.73, -2.23);
    chassis.add(hl);

    const drl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.028, 0.095), accentTurquoise);
    drl.position.set(side * 0.68, 0.66, -2.24);
    chassis.add(drl);

    const fSig = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.07, 0.09),
      side < 0 ? signalLeftMat : signalRightMat,
    );
    fSig.position.set(side * 0.88, 0.73, -2.19);
    chassis.add(fSig);
  }

  // Real SpotLights for evening/night driving (cast subtle cone on asphalt)
  const headlightSpotLeft = new THREE.SpotLight(0xfff4dc, 0, 48, Math.PI / 5, 0.55, 1.4);
  headlightSpotLeft.position.set(-0.66, 0.74, -2.25);
  headlightSpotLeft.target.position.set(-0.6, 0.0, -24);
  chassis.add(headlightSpotLeft);
  chassis.add(headlightSpotLeft.target);

  const headlightSpotRight = new THREE.SpotLight(0xfff4dc, 0, 48, Math.PI / 5, 0.55, 1.4);
  headlightSpotRight.position.set(0.66, 0.74, -2.25);
  headlightSpotRight.target.position.set(0.6, 0.0, -24);
  chassis.add(headlightSpotRight);
  chassis.add(headlightSpotRight.target);

  // 5. Rear taillights, trunk spoiler lip, diffuser, dual exhaust, license plates
  const rearBar = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.085, 0.07), taillightMat);
  rearBar.position.set(0, 0.78, 2.25);
  chassis.add(rearBar);

  for (const side of [-1, 1]) {
    const rSig = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.07, 0.08),
      side < 0 ? signalLeftMat : signalRightMat,
    );
    rSig.position.set(side * 0.84, 0.71, 2.24);
    chassis.add(rSig);

    // Exhaust tips
    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.052, 0.16, 16),
      chromeMat,
    );
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(side * 0.54, 0.32, 2.22);
    chassis.add(pipe);
  }

  const rearDiffuser = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.14, 0.14), trimDark);
  rearDiffuser.position.set(0, 0.31, 2.2);
  chassis.add(rearDiffuser);

  const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.045, 0.16), trimDark);
  spoiler.position.set(0, 0.99, 2.15);
  spoiler.rotation.x = 0.2;
  spoiler.castShadow = true;
  chassis.add(spoiler);

  // License plates front and rear
  const plateGeo = new THREE.PlaneGeometry(0.52, 0.115);
  const plateMat = new THREE.MeshStandardMaterial({
    map: textures.licensePlate,
    roughness: 0.38,
    metalness: 0.15,
  });
  const frontPlate = new THREE.Mesh(plateGeo, plateMat);
  frontPlate.position.set(0, 0.44, -2.31);
  frontPlate.rotation.y = Math.PI;
  chassis.add(frontPlate);

  const rearPlate = new THREE.Mesh(plateGeo, plateMat);
  rearPlate.position.set(0, 0.55, 2.28);
  chassis.add(rearPlate);

  // Nitro flames (hidden unless boosting)
  const flameGeo = new THREE.ConeGeometry(0.085, 0.85, 10);
  flameGeo.rotateX(Math.PI / 2);
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x1fc7b6,
    transparent: true,
    opacity: 0.9,
  });
  const nitroFlameLeft = new THREE.Mesh(flameGeo, flameMat);
  nitroFlameLeft.position.set(-0.54, 0.32, 2.66);
  nitroFlameLeft.visible = false;
  chassis.add(nitroFlameLeft);

  const nitroFlameRight = new THREE.Mesh(flameGeo, flameMat);
  nitroFlameRight.position.set(0.54, 0.32, 2.66);
  nitroFlameRight.visible = false;
  chassis.add(nitroFlameRight);

  // 6. Articulated Wheel Assemblies (tire + 5-spoke alloy rim + brake caliper)
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x16191e,
    roughness: 0.88,
    metalness: 0.05,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xc8d2e0,
    metalness: 0.88,
    roughness: 0.22,
  });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: 0x1fc7b6,
    metalness: 0.4,
    roughness: 0.35,
  });

  function createWheel(): THREE.Group {
    const g = new THREE.Group();
    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth, 24),
      tireMat,
    );
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    g.add(tire);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(wheelRadius * 0.66, wheelRadius * 0.66, wheelWidth + 0.015, 18),
      rimMat,
    );
    rim.rotation.z = Math.PI / 2;
    g.add(rim);

    // 5 alloy spokes so rotation reads crisply while driving
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(wheelWidth + 0.03, 0.045, wheelRadius * 0.92), trimDark);
      spoke.rotation.x = angle;
      g.add(spoke);
    }

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, wheelWidth + 0.04, 12),
      accentTurquoise,
    );
    hub.rotation.z = Math.PI / 2;
    g.add(hub);

    return g;
  }

  function mountWheel(x: number, z: number) {
    const pivot = new THREE.Group();
    pivot.position.set(x, wheelRadius, z);
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.11), caliperMat);
    caliper.position.set(x < 0 ? 0.07 : -0.07, 0.02, 0.11);
    pivot.add(caliper);
    const mesh = createWheel();
    pivot.add(mesh);
    root.add(pivot);
    return {pivot, mesh};
  }

  const fl = mountWheel(-0.92, -1.36);
  const fr = mountWheel(0.92, -1.36);
  const rl = mountWheel(-0.92, 1.32);
  const rr = mountWheel(0.92, 1.32);

  return {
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
    wheelRadius,
    setLights: (headlights, braking, sigLeft, sigRight) => {
      headlightMat.emissiveIntensity = headlights ? 2.4 : 0.08;
      headlightSpotLeft.intensity = headlights ? 38 : 0;
      headlightSpotRight.intensity = headlights ? 38 : 0;
      taillightMat.emissiveIntensity = braking ? 3.2 : headlights ? 1.15 : 0.12;
      signalLeftMat.emissiveIntensity = sigLeft ? 2.6 : 0;
      signalRightMat.emissiveIntensity = sigRight ? 2.6 : 0;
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
      if (/^#[0-9a-fA-F]{6}$/.test(bodyHex)) {
        bodyPaint.color.set(bodyHex);
      }
      if (rimStyle === 'gold') {
        rimMat.color.set('#E2B857');
        rimMat.metalness = 0.94;
        rimMat.roughness = 0.18;
      } else if (rimStyle === 'sport') {
        rimMat.color.set('#222834');
        rimMat.metalness = 0.72;
        rimMat.roughness = 0.28;
      } else {
        rimMat.color.set('#C8D2E0');
        rimMat.metalness = 0.88;
        rimMat.roughness = 0.22;
      }
    },
  };
}
