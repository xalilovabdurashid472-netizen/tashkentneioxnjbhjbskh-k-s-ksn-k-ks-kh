/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';

export interface TrafficSignalLights {
  redMat: THREE.MeshStandardMaterial;
  yellowMat: THREE.MeshStandardMaterial;
  greenMat: THREE.MeshStandardMaterial;
}

export function createShopSignTexture(label: string, bgHex: string, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 88);
  ctx.fillStyle = '#F4F1E8';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 50);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a traditional + modern Uzbek private courtyard house (Xususiy hovli)
 * with pitched terracotta roof, wooden ayvon veranda, arched courtyard gate,
 * framed glowing windows, stone perimeter walls, and warm porch lantern.
 */
export function buildUzbekCourtyardHouse(
  x: number,
  z: number,
  rotY: number,
  stoneWarm: THREE.Material,
  woodMat: THREE.Material,
  roofMat: THREE.Material,
  windowMat: THREE.Material,
  goldMat: THREE.Material,
  lanternMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  // Main plaster house wing (not a raw box — has plinth, eaves, pitched gable roof)
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.7, 7.2), new THREE.MeshStandardMaterial({color: 0x6f685c, roughness: 0.9}));
  plinth.position.set(0, 0.35, -1.6);
  g.add(plinth);

  const walls = new THREE.Mesh(new THREE.BoxGeometry(10.2, 4.1, 6.8), stoneWarm);
  walls.position.set(0, 2.75, -1.6);
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  // Pitched tiled gable roof (triangular prism extruded cleanly with overhang eaves)
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-4.1, 0);
  roofShape.lineTo(0, 2.25);
  roofShape.lineTo(4.1, 0);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {depth: 11.2, bevelEnabled: false});
  roofGeo.center();
  roofGeo.rotateY(Math.PI / 2);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.set(0, 5.8, -1.6);
  roof.castShadow = true;
  g.add(roof);

  // Roof ridge beam
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 11.3, 8), goldMat);
  ridge.rotation.z = Math.PI / 2;
  ridge.position.set(0, 6.9, -1.6);
  g.add(ridge);

  // Carved wooden Ayvon veranda + slender turned columns
  const verandaDeck = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.45, 2.6), plinth.material);
  verandaDeck.position.set(0, 0.22, 3.0);
  g.add(verandaDeck);

  const verandaRoof = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.22, 2.9), woodMat);
  verandaRoof.position.set(0, 3.6, 3.0);
  verandaRoof.rotation.x = 0.08;
  g.add(verandaRoof);

  for (const cx of [-4.2, -1.4, 1.4, 4.2]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 3.3, 10), woodMat);
    col.position.set(cx, 1.95, 4.1);
    col.castShadow = true;
    g.add(col);
  }

  // Recessed glowing windows with warm stone sills + central wooden entrance door
  for (const wx of [-3.0, 3.0]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.65, 0.14), woodMat);
    frame.position.set(wx, 2.55, 1.82);
    g.add(frame);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 1.38), windowMat);
    pane.position.set(wx, 2.55, 1.9);
    g.add(pane);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.14, 0.28), stoneWarm);
    sill.position.set(wx, 1.72, 1.88);
    g.add(sill);
  }
  const frontDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.4, 0.16), woodMat);
  frontDoorFrame.position.set(0, 1.65, 1.82);
  g.add(frontDoorFrame);
  const frontDoor = new THREE.Mesh(new THREE.BoxGeometry(1.16, 2.15, 0.14), new THREE.MeshStandardMaterial({color: 0x4b2e19, roughness: 0.72}));
  frontDoor.position.set(0, 1.55, 1.89);
  g.add(frontDoor);
  const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), goldMat);
  doorKnob.position.set(0.38, 1.48, 1.99);
  g.add(doorKnob);

  // Warm porch lantern
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), lanternMat);
  lantern.position.set(0, 3.2, 4.05);
  g.add(lantern);

  // Courtyard perimeter wall with stone coping & arched wooden gate (Darvoza)
  const wallMat = new THREE.MeshStandardMaterial({color: 0xd0c2a8, roughness: 0.85});
  const wallL = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 0.45), wallMat);
  wallL.position.set(-4.1, 1.1, 6.2);
  const wallR = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 0.45), wallMat);
  wallR.position.set(4.1, 1.1, 6.2);
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.2, 11.4), wallMat);
  sideL.position.set(-6.0, 1.1, 0.6);
  const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.2, 11.4), wallMat);
  sideR.position.set(6.0, 1.1, 0.6);
  g.add(wallL, wallR, sideL, sideR);

  // Carved double wooden Darvoza gate with clean torus arch pediment (no pie-slice wedge!)
  const gate = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.75, 0.22), woodMat);
  gate.position.set(0, 1.38, 6.2);
  g.add(gate);
  const gateArch = new THREE.Mesh(
    new THREE.TorusGeometry(2.0, 0.2, 10, 24, Math.PI),
    goldMat,
  );
  gateArch.position.set(0, 2.72, 6.2);
  g.add(gateArch);

  return g;
}

/**
 * Adds protruding residential balconies with glass balustrades and steel handrails
 * onto multi-story apartment blocks so they never look like flat painted boxes.
 */
export function addApartmentBalconies(
  parent: THREE.Group,
  x: number,
  z: number,
  w: number,
  h: number,
  d: number,
  stoneMat: THREE.Material,
): void {
  const railGlass = new THREE.MeshPhysicalMaterial({
    color: 0x204868,
    roughness: 0.12,
    metalness: 0.2,
    transparent: true,
    opacity: 0.55,
  });
  const metalMat = new THREE.MeshStandardMaterial({color: 0x1e2532, metalness: 0.8, roughness: 0.3});

  const rows = Math.max(2, Math.floor((h - 6) / 6.5));
  const cols = Math.max(2, Math.floor(w / 9));

  for (let r = 0; r < rows; r++) {
    const by = 6.2 + r * 6.4;
    if (by > h - 3.5) break;
    for (let c = 0; c < cols; c++) {
      const bx = x - w * 0.34 + (cols === 1 ? 0 : (c / (cols - 1)) * (w * 0.68));
      for (const side of [-1, 1]) {
        const bz = z + side * (d / 2 + 0.68);
        const slab = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.28, 1.45), stoneMat);
        slab.position.set(bx, by, bz);
        parent.add(slab);

        const glass = new THREE.Mesh(new THREE.BoxGeometry(4.25, 0.95, 0.08), railGlass);
        glass.position.set(bx, by + 0.6, bz + side * 0.64);
        parent.add(glass);

        const bar = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.08, 0.12), metalMat);
        bar.position.set(bx, by + 1.1, bz + side * 0.64);
        parent.add(bar);
      }
    }
  }
}

/**
 * Adds a real glowing street-level Uzbek storefront awning & sign texture.
 */
export function addStorefront(
  parent: THREE.Group,
  x: number,
  z: number,
  rotY: number,
  label: string,
  bgHex: string,
  accentHex: string,
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const signTex = createShopSignTexture(label, bgHex, accentHex);
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(8.2, 1.5),
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.42,
      roughness: 0.3,
    }),
  );
  sign.position.set(0, 4.3, 0.2);
  g.add(sign);

  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 0.18, 2.2),
    new THREE.MeshStandardMaterial({color: bgHex, roughness: 0.72}),
  );
  awning.position.set(0, 3.25, 1.15);
  awning.rotation.x = 0.24;
  g.add(awning);

  parent.add(g);
}

/**
 * Builds authentic regional monument clusters that dynamically appear
 * when the player travels between Uzbekistan's iconic historic cities!
 */
export function buildRegionalMonuments(
  stoneWarm: THREE.Material,
  turquoiseMat: THREE.Material,
  girihMat: THREE.Material,
  goldMat: THREE.Material,
): {
  samarqand: THREE.Group;
  buxoro: THREE.Group;
  xiva: THREE.Group;
} {
  // 1. Samarqand — Registon triple-pishtoq & ribbed turquoise domes
  const samarqand = new THREE.Group();
  samarqand.position.set(-68, 0, -62);
  const regPos: Array<[number, number, number]> = [
    [-16, 0, 0],
    [16, 0, 0],
    [0, -14, Math.PI / 2],
  ];
  for (const [rx, rz, rot] of regPos) {
    const wing = new THREE.Group();
    wing.position.set(rx, 0, rz);
    wing.rotation.y = rot;
    const base = new THREE.Mesh(new THREE.BoxGeometry(14, 15, 8), girihMat);
    base.position.y = 7.5;
    wing.add(base);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.8, 4.2, 24), stoneWarm);
    drum.position.set(0, 17, 0);
    wing.add(drum);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(5.1, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.6), turquoiseMat);
    dome.position.set(0, 18.8, 0);
    wing.add(dome);
    const minaret = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.35, 24, 16), girihMat);
    minaret.position.set(7.6, 12, 3.2);
    wing.add(minaret);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.9, 2.2, 16), turquoiseMat);
    cap.position.set(7.6, 25, 3.2);
    wing.add(cap);
    samarqand.add(wing);
  }
  samarqand.visible = false;

  // 2. Buxoro — Kalyan-inspired tapered minaret & arched madrasa
  const buxoro = new THREE.Group();
  buxoro.position.set(-68, 0, -62);
  const kBase = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 4.4, 38, 24), stoneWarm);
  kBase.position.y = 19;
  kBase.castShadow = true;
  buxoro.add(kBase);
  for (let i = 0; i < 6; i++) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(4.32 - i * 0.25, 4.4 - i * 0.25, 1.6, 24), girihMat);
    band.position.y = 6 + i * 5.2;
    buxoro.add(band);
  }
  const lanternCrown = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 2.8, 4.8, 16), turquoiseMat);
  lanternCrown.position.y = 39.5;
  buxoro.add(lanternCrown);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(2.2, 4.2, 16), goldMat);
  spire.position.y = 43.8;
  buxoro.add(spire);
  buxoro.visible = false;

  // 3. Xiva / Xorazm — Kalta Minor glazed turquoise cylinder + crenellated wall
  const xiva = new THREE.Group();
  xiva.position.set(-68, 0, -62);
  const kalta = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.8, 22, 28), turquoiseMat);
  kalta.position.y = 11;
  kalta.castShadow = true;
  xiva.add(kalta);
  const kBand = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.3, 2.2, 28), goldMat);
  kBand.position.y = 16;
  xiva.add(kBand);
  const mudWall = new THREE.Mesh(new THREE.BoxGeometry(36, 7.5, 4), new THREE.MeshStandardMaterial({color: 0xc9a97c, roughness: 0.92}));
  mudWall.position.set(0, 3.75, 11);
  xiva.add(mudWall);
  for (let cx = -16; cx <= 16; cx += 4) {
    const merlon = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), mudWall.material);
    merlon.scale.set(1.2, 1.3, 1.0);
    merlon.position.set(cx, 8.0, 11);
    xiva.add(merlon);
  }
  xiva.visible = false;

  return {samarqand, buxoro, xiva};
}

/**
 * Adds traffic lights at roundabout corners, boulevard wooden benches,
 * and colorful striped cafe umbrellas to make streets feel alive and authentic.
 */
export function buildStreetFurniture(
  group: THREE.Group,
  darkMetal: THREE.Material,
  woodMat: THREE.Material,
): TrafficSignalLights[] {
  const signals: TrafficSignalLights[] = [];

  const corners: Array<[number, number, number]> = [
    [-11.8, -29.5, 0],
    [11.8, 29.5, Math.PI],
    [29.5, -11.8, -Math.PI / 2],
    [-29.5, 11.8, Math.PI / 2],
  ];

  for (const [cx, cz, rot] of corners) {
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    g.rotation.y = rot;

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 6.2, 10), darkMetal);
    pole.position.y = 3.1;
    g.add(pole);

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 3.8, 8), darkMetal);
    arm.rotation.z = Math.PI / 2;
    arm.position.set(1.9, 6.0, 0);
    g.add(arm);

    const box = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.28, 0.36), darkMetal);
    box.position.set(3.4, 5.4, 0);
    g.add(box);

    const redMat = new THREE.MeshStandardMaterial({color: 0x3b1212, emissive: 0xff2222, emissiveIntensity: 0.1});
    const yellowMat = new THREE.MeshStandardMaterial({color: 0x3b3212, emissive: 0xffbb22, emissiveIntensity: 0.1});
    const greenMat = new THREE.MeshStandardMaterial({color: 0x123b1c, emissive: 0x22dd66, emissiveIntensity: 2.2});

    const lensGeo = new THREE.SphereGeometry(0.13, 10, 8);
    const rMesh = new THREE.Mesh(lensGeo, redMat);
    rMesh.position.set(3.4, 5.76, 0.16);
    const yMesh = new THREE.Mesh(lensGeo, yellowMat);
    yMesh.position.set(3.4, 5.4, 0.16);
    const gMesh = new THREE.Mesh(lensGeo, greenMat);
    gMesh.position.set(3.4, 5.04, 0.16);
    g.add(rMesh, yMesh, gMesh);

    signals.push({redMat, yellowMat, greenMat});
    group.add(g);
  }

  // Wooden park benches along the boulevard plazas
  const benchPts: Array<[number, number, number]> = [
    [-16, -42, Math.PI / 2],
    [16, -42, -Math.PI / 2],
    [-16, 42, Math.PI / 2],
    [16, 42, -Math.PI / 2],
    [-42, 16, 0],
    [42, -16, Math.PI],
  ];
  for (const [bx, bz, rot] of benchPts) {
    const b = new THREE.Group();
    b.position.set(bx, 0, bz);
    b.rotation.y = rot;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.56), woodMat);
    seat.position.y = 0.48;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.5, 0.09), woodMat);
    back.position.set(0, 0.78, -0.24);
    back.rotation.x = -0.16;
    b.add(seat, back);
    for (const lx of [-0.88, 0.88]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.52), darkMetal);
      leg.position.set(lx, 0.24, 0);
      b.add(leg);
    }
    group.add(b);
  }

  // Colorful cafe umbrellas near Choyxona / Kafe corners
  const umbPts: Array<[number, number, number]> = [
    [34, -36, 0x1fc7b6],
    [39, -36, 0xe9b44c],
    [-34, 36, 0x2456d6],
    [-39, 36, 0xd64545],
  ];
  for (const [ux, uz, color] of umbPts) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.7, 8), darkMetal);
    pole.position.set(ux, 1.35, uz);
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(1.9, 0.72, 12),
      new THREE.MeshStandardMaterial({color, roughness: 0.78}),
    );
    shade.position.set(ux, 2.85, uz);
    group.add(pole, shade);
  }

  return signals;
}

/**
 * Chorsu Bazaar inspired ribbed turquoise dome market pavilion with stalls.
 */
export function buildChorsuBazaar(
  x: number,
  z: number,
  stoneCream: THREE.Material,
  turquoiseMat: THREE.Material,
  goldMat: THREE.Material,
  woodMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(13.5, 14.2, 5.2, 24), stoneCream);
  base.position.y = 2.6;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(11.4, 12.2, 3.0, 24), turquoiseMat);
  drum.position.y = 6.7;
  g.add(drum);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(11.8, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    turquoiseMat,
  );
  dome.position.y = 8.0;
  dome.castShadow = true;
  g.add(dome);

  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.36, 3.4, 10), goldMat);
  finial.position.y = 20.6;
  g.add(finial);

  // Market stalls with colorful cloth canopies around the dome
  const canopyPalette = [0x1fc7b6, 0xe9b44c, 0xc94f3d, 0x2f6ec4];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const sx = Math.cos(a) * 15.6;
    const sz = Math.sin(a) * 15.6;
    const stall = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.2, 2.4), woodMat);
    stall.position.set(sx, 1.1, sz);
    stall.rotation.y = -a + Math.PI / 2;
    g.add(stall);
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.25, 3.0),
      new THREE.MeshStandardMaterial({color: canopyPalette[i % canopyPalette.length], roughness: 0.82}),
    );
    awning.position.set(sx, 2.9, sz);
    awning.rotation.y = -a + Math.PI / 2;
    g.add(awning);
  }
  return g;
}

/**
 * Uzbek Mosque with courtyard hall, ribbed turquoise dome & twin slender minarets.
 */
export function buildMosque(
  x: number,
  z: number,
  stoneCream: THREE.Material,
  turquoiseMat: THREE.Material,
  girihMat: THREE.Material,
  goldMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const hall = new THREE.Mesh(new THREE.BoxGeometry(18, 9.5, 14), stoneCream);
  hall.position.y = 4.75;
  hall.castShadow = true;
  hall.receiveShadow = true;
  g.add(hall);

  const band = new THREE.Mesh(new THREE.BoxGeometry(18.5, 1.6, 14.5), girihMat);
  band.position.y = 8.4;
  g.add(band);

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.7, 3.4, 24), stoneCream);
  drum.position.y = 11.2;
  g.add(drum);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(4.8, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.6),
    turquoiseMat,
  );
  dome.position.y = 12.6;
  dome.castShadow = true;
  g.add(dome);

  const crescentPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 2.2, 8), goldMat);
  crescentPole.position.y = 18.2;
  g.add(crescentPole);

  const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.09, 8, 18, Math.PI * 1.45), goldMat);
  crescent.position.y = 19.6;
  crescent.rotation.z = Math.PI * 0.4;
  g.add(crescent);

  // Twin slender minarets
  for (const sx of [-11.5, 11.5]) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.25, 24, 16), stoneCream);
    shaft.position.set(sx, 12, 4.2);
    shaft.castShadow = true;
    g.add(shaft);
    const tileRing = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.0, 2.2, 16), turquoiseMat);
    tileRing.position.set(sx, 20.5, 4.2);
    g.add(tileRing);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.05, 3.2, 16), goldMat);
    cap.position.set(sx, 25.4, 4.2);
    g.add(cap);
  }
  return g;
}

/**
 * Modern Toshkent Metro entrance pavilion with glowing sign.
 */
export function buildMetroStation(
  x: number,
  z: number,
  rotY: number,
  darkMat: THREE.Material,
  turquoiseMat: THREE.Material,
  goldMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const base = new THREE.Mesh(new THREE.BoxGeometry(10, 0.5, 6), darkMat);
  base.position.y = 0.25;
  g.add(base);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(11, 0.55, 6.8), turquoiseMat);
  roof.position.y = 4.2;
  roof.castShadow = true;
  g.add(roof);

  const glassWallMat = new THREE.MeshPhysicalMaterial({
    color: 0x164a5e,
    roughness: 0.12,
    metalness: 0.25,
    transparent: true,
    opacity: 0.55,
  });
  const back = new THREE.Mesh(new THREE.BoxGeometry(9.6, 3.7, 0.22), glassWallMat);
  back.position.set(0, 2.1, -2.8);
  g.add(back);

  for (const sx of [-4.6, 0, 4.6]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 4.0, 10), goldMat);
    col.position.set(sx, 2.0, 2.8);
    g.add(col);
  }

  const signTex = createShopSignTexture('M · METRO · AMIR TEMUR', '#0D2238', '#1FC7B6');
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(8.6, 1.35),
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    }),
  );
  sign.position.set(0, 5.1, 3.2);
  g.add(sign);
  return g;
}

/**
 * Glass urban bus stop shelter with bench & route header.
 */
export function buildBusStop(
  x: number,
  z: number,
  rotY: number,
  darkMetal: THREE.Material,
  woodMat: THREE.Material,
  label: string,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 1.8), darkMetal);
  roof.position.y = 2.65;
  roof.castShadow = true;
  g.add(roof);

  for (const px of [-2.0, 2.0]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.65, 0.1), darkMetal);
    post.position.set(px, 1.32, -0.75);
    g.add(post);
  }

  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(3.9, 2.0, 0.06),
    new THREE.MeshPhysicalMaterial({color: 0x3a6a84, transparent: true, opacity: 0.42, roughness: 0.12}),
  );
  glass.position.set(0, 1.45, -0.78);
  g.add(glass);

  const bench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.48), woodMat);
  bench.position.set(0, 0.5, -0.35);
  g.add(bench);

  const signTex = createShopSignTexture(label, '#0B1220', '#E9B44C');
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 0.52),
    new THREE.MeshStandardMaterial({map: signTex, emissiveMap: signTex, emissive: 0xffffff, emissiveIntensity: 0.35}),
  );
  board.position.set(0, 2.66, 0.92);
  g.add(board);

  return g;
}

/**
 * Elevated two-post billboard with crisp original Uzbek canvas art.
 */
export function buildBillboard(
  x: number,
  z: number,
  rotY: number,
  title: string,
  subtitle: string,
  bgHex: string,
  accentHex: string,
  darkMetal: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  for (const px of [-3.4, 3.4]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 8.2, 10), darkMetal);
    post.position.set(px, 4.1, 0);
    g.add(post);
  }
  const frame = new THREE.Mesh(new THREE.BoxGeometry(10.6, 4.2, 0.38), darkMetal);
  frame.position.set(0, 9.2, 0);
  g.add(frame);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 200;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 200);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 184);
  ctx.fillStyle = '#F4F1E8';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 92);
  ctx.fillStyle = accentHex;
  ctx.font = '600 26px sans-serif';
  ctx.fillText(subtitle, 256, 144);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const faceMat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: 0xffffff,
    emissiveIntensity: 0.45,
    roughness: 0.32,
  });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(10.1, 3.8), faceMat);
  front.position.set(0, 9.2, 0.22);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(10.1, 3.8), faceMat);
  back.position.set(0, 9.2, -0.22);
  back.rotation.y = Math.PI;
  g.add(front, back);
  return g;
}
