/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import type {CharacterAppearance} from '../../shared/types/game';

export interface CharacterRig {
  root: THREE.Group;
  body: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  headGroup: THREE.Group;
  updateAppearance: (a: CharacterAppearance) => void;
  setWalkCycle: (speedNorm: number, dt: number, elapsed: number) => void;
  setSeated: (seated: boolean) => void;
  dispose: () => void;
}

/**
 * Builds a proportional, sculpted 3D human character (not boxy blocks)
 * with curved face features, layered clothing, sneakers, joints, hair styles,
 * and accessories (glasses, watch, scarf). Facing direction: -Z.
 */
export function buildCharacterRig(initial: CharacterAppearance): CharacterRig {
  const root = new THREE.Group();
  root.name = 'CharacterRig';
  const body = new THREE.Group();
  root.add(body);

  // Shared PBR materials updated dynamically via updateAppearance()
  const skinMat = new THREE.MeshStandardMaterial({color: initial.skinTone, roughness: 0.62, metalness: 0.02});
  const topMat = new THREE.MeshStandardMaterial({color: initial.topColor, roughness: 0.72, metalness: 0.04});
  const pantsMat = new THREE.MeshStandardMaterial({color: initial.pantsColor, roughness: 0.82, metalness: 0.02});
  const shoeMat = new THREE.MeshStandardMaterial({color: initial.shoesColor, roughness: 0.55, metalness: 0.06});
  const soleMat = new THREE.MeshStandardMaterial({color: 0xf4f1e8, roughness: 0.78});
  const hairMat = new THREE.MeshStandardMaterial({color: initial.hairColor, roughness: 0.76, metalness: 0.05});
  const innerShirtMat = new THREE.MeshStandardMaterial({color: 0xf2f0ea, roughness: 0.78});
  const goldMat = new THREE.MeshStandardMaterial({color: 0xe9b44c, roughness: 0.25, metalness: 0.86});
  const tealMat = new THREE.MeshStandardMaterial({color: 0x1fc7b6, roughness: 0.55, metalness: 0.12});
  const darkMat = new THREE.MeshStandardMaterial({color: 0x141820, roughness: 0.4, metalness: 0.35});
  const eyeWhiteMat = new THREE.MeshStandardMaterial({color: 0xf7f7f7, roughness: 0.2});
  const pupilMat = new THREE.MeshStandardMaterial({color: 0x1e1815, roughness: 0.15});
  const glassLensMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1628,
    metalness: 0.2,
    roughness: 0.08,
    transparent: true,
    opacity: 0.72,
  });

  // Soft ground contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.36, 20),
    new THREE.MeshBasicMaterial({color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false}),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  root.add(shadow);

  // Pelvis / Hips
  const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.14, 8, 14), pantsMat);
  pelvis.rotation.z = Math.PI / 2;
  pelvis.scale.set(0.88, 1.0, 0.72);
  pelvis.position.y = 0.92;
  pelvis.castShadow = true;
  body.add(pelvis);

  // Belt & metallic buckle
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.022, 8, 20), darkMat);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.16, 0.8, 1.0);
  belt.position.y = 0.97;
  body.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.036, 0.02), goldMat);
  buckle.position.set(0, 0.97, -0.125);
  body.add(buckle);

  // Sculpted tapered torso (Lathe profile for chest/waist realism!)
  const torsoPts = [
    new THREE.Vector2(0.02, 0.0),
    new THREE.Vector2(0.15, 0.02),
    new THREE.Vector2(0.148, 0.14), // waist
    new THREE.Vector2(0.185, 0.34), // ribcage
    new THREE.Vector2(0.215, 0.49), // broad shoulders
    new THREE.Vector2(0.16, 0.56), // collarbone
    new THREE.Vector2(0.06, 0.58),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 18);
  const torso = new THREE.Mesh(torsoGeo, topMat);
  torso.scale.set(1.04, 1.0, 0.68);
  torso.position.y = 0.94;
  torso.castShadow = true;
  body.add(torso);

  // Collar / Shirt V-neck detail
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.024, 8, 18), topMat);
  collar.rotation.x = Math.PI / 2 - 0.12;
  collar.position.set(0, 1.49, 0.01);
  body.add(collar);

  const innerChest = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.16, 12), innerShirtMat);
  innerChest.position.set(0, 1.41, -0.105);
  innerChest.scale.set(1.2, 1, 0.45);
  body.add(innerChest);

  // Outfit-specific 3D details
  const tieGroup = new THREE.Group();
  const tieKnot = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 1), goldMat);
  tieKnot.position.set(0, 1.45, -0.135);
  const tieBlade = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.25, 4), goldMat);
  tieBlade.rotation.x = Math.PI;
  tieBlade.scale.set(1, 1, 0.3);
  tieBlade.position.set(0, 1.31, -0.135);
  tieGroup.add(tieKnot, tieBlade);
  body.add(tieGroup);

  const silkTrimGroup = new THREE.Group();
  for (const sx of [-0.045, 0.045]) {
    const braid = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.44, 0.022), goldMat);
    braid.position.set(sx, 1.24, -0.132);
    silkTrimGroup.add(braid);
  }
  const beltSash = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.028, 8, 22), tealMat);
  beltSash.rotation.x = Math.PI / 2;
  beltSash.scale.set(1.06, 0.72, 1);
  beltSash.position.y = 1.03;
  silkTrimGroup.add(beltSash);
  body.add(silkTrimGroup);

  const sportStripeGroup = new THREE.Group();
  const chestStripe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.024), tealMat);
  chestStripe.position.set(0, 1.34, -0.138);
  sportStripeGroup.add(chestStripe);
  body.add(sportStripeGroup);

  // Scarf accessory
  const scarfGroup = new THREE.Group();
  const scarfLoop = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.036, 10, 20), tealMat);
  scarfLoop.rotation.x = Math.PI / 2;
  scarfLoop.position.set(0, 1.5, 0);
  const scarfTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.22, 4, 8), tealMat);
  scarfTail.position.set(0.055, 1.34, -0.142);
  scarfTail.rotation.z = -0.12;
  scarfGroup.add(scarfLoop, scarfTail);
  body.add(scarfGroup);

  // Neck + Head Group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.5, 0);
  body.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.14, 14), skinMat);
  neck.position.y = 0.04;
  headGroup.add(neck);

  // Sculpted head (slightly oval cranium + chin contour)
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.122, 20, 16), skinMat);
  headMesh.scale.set(0.92, 1.12, 0.96);
  headMesh.position.y = 0.18;
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Ears
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), skinMat);
    ear.scale.set(0.45, 1.0, 0.72);
    ear.position.set(sx * 0.112, 0.175, 0.0);
    headGroup.add(ear);
  }

  // Nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), skinMat);
  nose.scale.set(0.75, 1.15, 1.25);
  nose.position.set(0, 0.165, -0.118);
  headGroup.add(nose);

  // Eyes & eyebrows
  for (const sx of [-1, 1]) {
    const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), eyeWhiteMat);
    eyeW.position.set(sx * 0.042, 0.195, -0.103);
    headGroup.add(eyeW);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 8), pupilMat);
    pupil.position.set(sx * 0.042, 0.195, -0.115);
    headGroup.add(pupil);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.01, 0.014), hairMat);
    brow.position.set(sx * 0.042, 0.222, -0.105);
    brow.rotation.z = sx * -0.06;
    headGroup.add(brow);
  }

  // Subtle confident smile line
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.005, 6, 12, Math.PI), darkMat);
  mouth.rotation.x = Math.PI;
  mouth.position.set(0, 0.128, -0.106);
  headGroup.add(mouth);

  // Hair variants
  const hairShort = new THREE.Group();
  const hairCapShort = new THREE.Mesh(new THREE.SphereGeometry(0.127, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hairCapShort.scale.set(0.95, 1.12, 0.99);
  hairCapShort.position.set(0, 0.19, 0.006);
  hairShort.add(hairCapShort);
  headGroup.add(hairShort);

  const hairFade = new THREE.Group();
  const fadeTop = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.08, 8, 14), hairMat);
  fadeTop.rotation.x = Math.PI / 2;
  fadeTop.scale.set(1.06, 1.0, 0.65);
  fadeTop.position.set(0, 0.295, -0.006);
  hairFade.add(fadeTop);
  const fadeBack = new THREE.Mesh(new THREE.SphereGeometry(0.122, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), hairMat);
  fadeBack.position.set(0, 0.19, 0.02);
  fadeBack.scale.set(0.93, 1.06, 0.95);
  hairFade.add(fadeBack);
  headGroup.add(hairFade);

  const hairClassic = new THREE.Group();
  const classicCrown = new THREE.Mesh(new THREE.SphereGeometry(0.132, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.66), hairMat);
  classicCrown.scale.set(0.98, 1.12, 1.04);
  classicCrown.position.set(0, 0.19, 0.015);
  hairClassic.add(classicCrown);
  const wave = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 8), hairMat);
  wave.scale.set(1.3, 0.65, 0.95);
  wave.position.set(0.02, 0.285, -0.065);
  hairClassic.add(wave);
  headGroup.add(hairClassic);

  const capGroup = new THREE.Group();
  const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), tealMat);
  capDome.scale.set(0.96, 1.06, 1.0);
  capDome.position.set(0, 0.205, 0.005);
  capGroup.add(capDome);
  const capBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.018, 16, 1, false, -Math.PI * 0.45, Math.PI * 0.9), tealMat);
  capBrim.position.set(0, 0.23, -0.105);
  capBrim.rotation.x = 0.08;
  capGroup.add(capBrim);
  headGroup.add(capGroup);

  // Glasses accessory
  const glassesGroup = new THREE.Group();
  for (const sx of [-1, 1]) {
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.006, 8, 16), darkMat);
    frame.scale.set(1.25, 0.85, 1);
    frame.position.set(sx * 0.044, 0.194, -0.118);
    glassesGroup.add(frame);

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.03, 14), glassLensMat);
    lens.scale.set(1.22, 0.82, 1);
    lens.position.set(sx * 0.044, 0.194, -0.119);
    lens.rotation.y = Math.PI;
    glassesGroup.add(lens);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.006, 0.006), darkMat);
  bridge.position.set(0, 0.196, -0.12);
  glassesGroup.add(bridge);
  headGroup.add(glassesGroup);

  // Articulated Arms
  const watchGroup = new THREE.Group();
  const buildArm = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.245, 1.43, 0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), topMat);
    pivot.add(shoulder);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.22, 6, 12), topMat);
    upper.position.y = -0.15;
    upper.castShadow = true;
    pivot.add(upper);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.2, 6, 12), topMat);
    forearm.position.set(0, -0.37, -0.02);
    forearm.rotation.x = -0.14;
    forearm.castShadow = true;
    pivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), skinMat);
    hand.scale.set(0.85, 1.1, 0.65);
    hand.position.set(0, -0.5, -0.045);
    pivot.add(hand);

    if (side === -1) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.011, 8, 16), goldMat);
      band.rotation.x = Math.PI / 2;
      band.position.set(0, -0.45, -0.036);
      watchGroup.add(band);
      pivot.add(watchGroup);
    }

    return pivot;
  };

  const leftArmPivot = buildArm(-1);
  const rightArmPivot = buildArm(1);
  body.add(leftArmPivot, rightArmPivot);

  // Articulated Legs + Detailed Sneakers
  const buildLeg = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.105, 0.9, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.074, 0.3, 6, 12), pantsMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    pivot.add(thigh);

    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.31, 6, 12), pantsMat);
    calf.position.y = -0.56;
    calf.castShadow = true;
    pivot.add(calf);

    // Sculpted sneaker with sole
    const shoeUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.13, 6, 10), shoeMat);
    shoeUpper.rotation.x = Math.PI / 2;
    shoeUpper.scale.set(1.0, 1.0, 0.72);
    shoeUpper.position.set(0, -0.82, -0.045);
    shoeUpper.castShadow = true;
    pivot.add(shoeUpper);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.028, 0.24), soleMat);
    sole.position.set(0, -0.865, -0.045);
    pivot.add(sole);

    return pivot;
  };

  const leftLegPivot = buildLeg(-1);
  const rightLegPivot = buildLeg(1);
  body.add(leftLegPivot, rightLegPivot);

  let walkPhase = 0;

  const updateAppearance = (a: CharacterAppearance) => {
    skinMat.color.set(a.skinTone);
    topMat.color.set(a.topColor);
    pantsMat.color.set(a.pantsColor);
    shoeMat.color.set(a.shoesColor);
    hairMat.color.set(a.hairColor);

    hairShort.visible = a.hairStyle === 'short';
    hairFade.visible = a.hairStyle === 'fade';
    hairClassic.visible = a.hairStyle === 'classic';
    capGroup.visible = a.hairStyle === 'cap';

    tieGroup.visible = a.outfit === 'business';
    silkTrimGroup.visible = a.outfit === 'silk';
    sportStripeGroup.visible = a.outfit === 'sport';

    glassesGroup.visible = a.accessory === 'glasses';
    watchGroup.visible = a.accessory === 'watch';
    scarfGroup.visible = a.accessory === 'scarf';
  };

  updateAppearance(initial);

  return {
    root,
    body,
    leftLegPivot,
    rightLegPivot,
    leftArmPivot,
    rightArmPivot,
    headGroup,
    updateAppearance,
    setWalkCycle: (speedNorm, dt, elapsed) => {
      if (speedNorm > 0.05) {
        walkPhase += dt * (4.8 + speedNorm * 6.4);
        const swing = Math.sin(walkPhase) * Math.min(0.85, 0.28 + speedNorm * 0.52);
        leftLegPivot.rotation.x = swing;
        rightLegPivot.rotation.x = -swing;
        leftArmPivot.rotation.x = -swing * 0.85;
        rightArmPivot.rotation.x = swing * 0.85;
        body.position.y = Math.abs(Math.cos(walkPhase)) * 0.045 * speedNorm;
        headGroup.rotation.y = Math.sin(walkPhase * 0.5) * 0.04;
      } else {
        // Subtle lifelike breathing idle
        leftLegPivot.rotation.x *= 0.82;
        rightLegPivot.rotation.x *= 0.82;
        leftArmPivot.rotation.x *= 0.82;
        rightArmPivot.rotation.x *= 0.82;
        leftArmPivot.rotation.z = -0.05 - Math.sin(elapsed * 1.8) * 0.015;
        rightArmPivot.rotation.z = 0.05 + Math.sin(elapsed * 1.8) * 0.015;
        body.position.y = Math.sin(elapsed * 2.1) * 0.008;
        headGroup.rotation.y = Math.sin(elapsed * 0.8) * 0.04;
      }
    },
    setSeated: (seated) => {
      leftLegPivot.rotation.x = seated ? -Math.PI * 0.45 : 0;
      rightLegPivot.rotation.x = seated ? -Math.PI * 0.45 : 0;
      leftArmPivot.rotation.x = seated ? -Math.PI * 0.35 : 0;
      rightArmPivot.rotation.x = seated ? -Math.PI * 0.35 : 0;
      body.position.y = seated ? -0.35 : 0;
    },
    dispose: () => {
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
    },
  };
}
