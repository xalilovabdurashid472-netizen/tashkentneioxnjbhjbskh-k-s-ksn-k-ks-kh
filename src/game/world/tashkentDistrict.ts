/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import type {WorldCollider} from '../../shared/types/game';
import type {ProceduralTextureSet} from '../textures';
import {
  addApartmentBalconies,
  addStorefront,
  buildBillboard,
  buildBusStop,
  buildChorsuBazaar,
  buildMetroStation,
  buildMosque,
  buildRegionalMonuments,
  buildStreetFurniture,
  buildUzbekCourtyardHouse,
} from './uzbekArchitecture';
import {ROUNDABOUT, WORLD_ROADS} from './worldData';

export interface PedestrianAgent {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  axis: 'x' | 'z';
  laneOffset: number;
  pos: number;
  min: number;
  max: number;
  dir: number;
  speed: number;
  phase: number;
}

export interface SkyDomeHandle {
  group: THREE.Group;
  setPalette: (zenithHex: number, horizonHex: number, sunHex: number, sunPos: [number, number, number], cloudOpacity: number) => void;
  update: (dt: number, cx: number, cz: number) => void;
}

export interface DistrictBuildResult {
  group: THREE.Group;
  colliders: WorldCollider[];
  lampBulbMaterials: THREE.MeshStandardMaterial[];
  windowEmissiveMaterials: THREE.MeshStandardMaterial[];
  fountainRings: THREE.Mesh[];
  skyDome: SkyDomeHandle;
  pedestrians: PedestrianAgent[];
  updatePedestrians: (dt: number, enabled: boolean) => void;
  updateTrafficLights: (elapsed: number) => void;
  setRegionArchitecture: (regionId: string) => void;
  setWetness: (wet01: number) => void;
  dispose: () => void;
}

function createSkyDome(): SkyDomeHandle {
  const group = new THREE.Group();

  const uniforms = {
    topColor: {value: new THREE.Color(0x1f3860)},
    horizonColor: {value: new THREE.Color(0xe6986a)},
    sunColor: {value: new THREE.Color(0xffdfa0)},
    sunDir: {value: new THREE.Vector3(-0.7, 0.25, -0.35).normalize()},
  };

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 sunColor;
      uniform vec3 sunDir;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(horizonColor, topColor, pow(h, 0.52));
        float sunAmt = max(dot(dir, normalize(sunDir)), 0.0);
        col += sunColor * pow(sunAmt, 48.0) * 0.48;
        col += sunColor * pow(sunAmt, 7.0) * 0.09;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const dome = new THREE.Mesh(new THREE.SphereGeometry(640, 32, 20), skyMat);
  group.add(dome);

  // Soft airy high-altitude clouds
  const cloudGroup = new THREE.Group();
  const cloudMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  for (let i = 0; i < 14; i++) {
    const cluster = new THREE.Group();
    const ang = (i / 14) * Math.PI * 2 + 0.35;
    const dist = 190 + (i % 3) * 95;
    cluster.position.set(Math.cos(ang) * dist, 155 + (i % 4) * 18, Math.sin(ang) * dist);
    for (let j = 0; j < 3; j++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(12 + (j === 1 ? 6 : 0), 10, 8), cloudMat);
      puff.scale.set(2.2, 0.32, 1.1);
      puff.position.set((j - 1) * 16, j === 1 ? 2.5 : 0, (j % 2) * 4);
      cluster.add(puff);
    }
    cloudGroup.add(cluster);
  }
  group.add(cloudGroup);

  return {
    group,
    setPalette: (zenithHex, horizonHex, sunHex, sunPos, cloudOpacity) => {
      uniforms.topColor.value.setHex(zenithHex);
      uniforms.horizonColor.value.setHex(horizonHex);
      uniforms.sunColor.value.setHex(sunHex);
      uniforms.sunDir.value.set(sunPos[0], sunPos[1], sunPos[2]).normalize();
      cloudMat.opacity = cloudOpacity * 0.72;
      cloudMat.color.setHex(zenithHex === 0x090f1d ? 0x3b4d6e : 0xf4f7fc);
    },
    update: (dt, cx, cz) => {
      dome.position.set(cx, 0, cz);
      cloudGroup.position.set(cx, 0, cz);
      cloudGroup.rotation.y += dt * 0.008;
    },
  };
}

function createPedestrian(shirtColor: number, pantsColor: number, skinColor: number): PedestrianAgent {
  const group = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({color: skinColor, roughness: 0.72});
  const shirtMat = new THREE.MeshStandardMaterial({color: shirtColor, roughness: 0.78});
  const pantsMat = new THREE.MeshStandardMaterial({color: pantsColor, roughness: 0.85});
  const hairMat = new THREE.MeshStandardMaterial({color: 0x1e1a18, roughness: 0.88});

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), skinMat);
  head.position.y = 1.62;
  head.castShadow = true;
  group.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.168, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  hair.position.y = 1.64;
  group.add(hair);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.42, 6, 10), shirtMat);
  torso.scale.set(1.08, 1, 0.68);
  torso.position.y = 1.18;
  torso.castShadow = true;
  group.add(torso);

  const limbGeo = new THREE.CapsuleGeometry(0.065, 0.52, 5, 8);
  const leftLeg = new THREE.Mesh(limbGeo, pantsMat);
  leftLeg.position.set(-0.09, 0.44, 0);
  leftLeg.castShadow = true;
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(limbGeo, pantsMat);
  rightLeg.position.set(0.09, 0.44, 0);
  rightLeg.castShadow = true;
  group.add(rightLeg);

  const armGeo = new THREE.CapsuleGeometry(0.05, 0.4, 4, 8);
  const leftArm = new THREE.Mesh(armGeo, shirtMat);
  leftArm.position.set(-0.24, 1.12, 0);
  group.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, shirtMat);
  rightArm.position.set(0.24, 1.12, 0);
  group.add(rightArm);

  return {
    group,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    axis: 'z',
    laneOffset: 12.6,
    pos: 0,
    min: -120,
    max: 120,
    dir: 1,
    speed: 1.4,
    phase: Math.random() * Math.PI * 2,
  };
}

export function buildTashkentDistrict(
  textures: ProceduralTextureSet,
): DistrictBuildResult {
  const group = new THREE.Group();
  group.name = 'TashkentCenterDistrict';
  const colliders: WorldCollider[] = [];
  const lampBulbMaterials: THREE.MeshStandardMaterial[] = [];
  const windowEmissiveMaterials: THREE.MeshStandardMaterial[] = [];
  const fountainRings: THREE.Mesh[] = [];

  const skyDome = createSkyDome();
  group.add(skyDome.group);

  // Shared PBR Materials
  const grassMat = new THREE.MeshStandardMaterial({map: textures.grass, roughness: 0.94});
  const sidewalkMat = new THREE.MeshStandardMaterial({map: textures.sidewalk, roughness: 0.86});
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: textures.asphalt,
    roughnessMap: textures.asphaltRoughness,
    roughness: 0.88,
    metalness: 0.04,
  });
  const laneMarkWhite = new THREE.MeshStandardMaterial({
    color: 0xe6e4dc,
    roughness: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const laneMarkGold = new THREE.MeshStandardMaterial({
    color: 0xe5ad3a,
    roughness: 0.7,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const curbMat = new THREE.MeshStandardMaterial({color: 0x9fa3a8, roughness: 0.88});
  const stoneWarm = new THREE.MeshStandardMaterial({color: 0xcabca4, roughness: 0.78});
  const stoneTerracotta = new THREE.MeshStandardMaterial({color: 0x9e6754, roughness: 0.82});
  const stoneSage = new THREE.MeshStandardMaterial({color: 0x8ea193, roughness: 0.82});
  const stoneCream = new THREE.MeshStandardMaterial({color: 0xd4cbb8, roughness: 0.78});
  const stoneDark = new THREE.MeshStandardMaterial({color: 0x263040, roughness: 0.65, metalness: 0.2});
  const turquoiseMat = new THREE.MeshStandardMaterial({map: textures.turquoiseTile, roughness: 0.26, metalness: 0.34});
  const goldMat = new THREE.MeshStandardMaterial({color: 0xdca53d, metalness: 0.82, roughness: 0.24});
  const modernGlassMat = new THREE.MeshStandardMaterial({
    map: textures.buildingModern,
    emissive: 0xffd28c,
    emissiveMap: textures.buildingModernEmissive,
    emissiveIntensity: 0.0,
    roughness: 0.24,
    metalness: 0.62,
  });
  windowEmissiveMaterials.push(modernGlassMat);

  const travertineMat = new THREE.MeshStandardMaterial({
    map: textures.buildingTravertine,
    emissive: 0xffcb78,
    emissiveMap: textures.buildingTravertineEmissive,
    emissiveIntensity: 0.0,
    roughness: 0.78,
    metalness: 0.06,
  });
  windowEmissiveMaterials.push(travertineMat);

  const travTerracottaMat = new THREE.MeshStandardMaterial({
    map: textures.buildingTravertine,
    color: 0xdba792,
    emissive: 0xffcb78,
    emissiveMap: textures.buildingTravertineEmissive,
    emissiveIntensity: 0.0,
    roughness: 0.8,
  });
  windowEmissiveMaterials.push(travTerracottaMat);

  const travSageMat = new THREE.MeshStandardMaterial({
    map: textures.buildingTravertine,
    color: 0xb7cab8,
    emissive: 0xffcb78,
    emissiveMap: textures.buildingTravertineEmissive,
    emissiveIntensity: 0.0,
    roughness: 0.8,
  });
  windowEmissiveMaterials.push(travSageMat);

  const hotelMat = new THREE.MeshStandardMaterial({map: textures.buildingHotelLattice, roughness: 0.72, metalness: 0.12});
  const girihMat = new THREE.MeshStandardMaterial({map: textures.buildingGirih, roughness: 0.48, metalness: 0.2});
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x15a8b0,
    roughness: 0.06,
    metalness: 0.18,
    transparent: true,
    opacity: 0.9,
  });
  const lampPostMat = new THREE.MeshStandardMaterial({color: 0x1d2534, metalness: 0.82, roughness: 0.3});
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d4,
    emissive: 0xffcb73,
    emissiveIntensity: 1.5,
    roughness: 0.15,
  });
  lampBulbMaterials.push(lampBulbMat);

  // 1. Wide base terrain extending smoothly toward mountains
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), grassMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  const cityPad = new THREE.Mesh(new THREE.PlaneGeometry(394, 394), sidewalkMat);
  cityPad.rotation.x = -Math.PI / 2;
  cityPad.position.y = 0.015;
  cityPad.receiveShadow = true;
  group.add(cityPad);

  // 2. Road Network + Tiled Dark Asphalt + Raised Curbs + Grass Verges + Edge/Center Markings
  const extraTex: THREE.Texture[] = [];
  const roadMaterials: THREE.MeshStandardMaterial[] = [asphaltMat];
  for (const r of WORLD_ROADS) {
    const isNS = r.orientation === 'ns';
    const w = isNS ? r.width : r.length;
    const d = isNS ? r.length : r.width;

    // Properly scaled asphalt texture per road segment so tarmac never stretches
    const segTex = textures.asphalt.clone();
    segTex.needsUpdate = true;
    segTex.repeat.set(Math.max(1, Math.round(w / 10)), Math.max(1, Math.round(d / 10)));
    extraTex.push(segTex);
    const segRough = textures.asphaltRoughness.clone();
    segRough.needsUpdate = true;
    segRough.repeat.set(Math.max(1, Math.round(w / 10)), Math.max(1, Math.round(d / 10)));
    extraTex.push(segRough);
    const segMat = new THREE.MeshStandardMaterial({
      map: segTex,
      roughnessMap: segRough,
      roughness: 0.88,
      metalness: 0.04,
    });
    roadMaterials.push(segMat);

    const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), segMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.set(r.x, 0.032, r.z);
    roadMesh.receiveShadow = true;
    group.add(roadMesh);

    // Raised concrete curbs + outer green grass verges along road sides
    for (const side of [-1, 1]) {
      const curbOff = side * (r.width / 2 + 0.25);
      const grassOff = side * (r.width / 2 + 3.8);
      if (r.lanes >= 4) {
        for (const seg of [-1, 1]) {
          const segLen = 152;
          const segCenter = seg * 108;
          const curb = new THREE.Mesh(
            new THREE.BoxGeometry(isNS ? 0.5 : segLen, 0.18, isNS ? segLen : 0.5),
            curbMat,
          );
          curb.position.set(isNS ? r.x + curbOff : segCenter, 0.09, isNS ? segCenter : r.z + curbOff);
          curb.receiveShadow = true;
          group.add(curb);

          const verge = new THREE.Mesh(
            new THREE.PlaneGeometry(isNS ? 4.4 : segLen, isNS ? segLen : 4.4),
            grassMat,
          );
          verge.rotation.x = -Math.PI / 2;
          verge.position.set(isNS ? r.x + grassOff : segCenter, 0.025, isNS ? segCenter : r.z + grassOff);
          verge.receiveShadow = true;
          group.add(verge);
        }
      } else {
        const curbLen = r.length - 30;
        const curb = new THREE.Mesh(
          new THREE.BoxGeometry(isNS ? 0.45 : curbLen, 0.16, isNS ? curbLen : 0.45),
          curbMat,
        );
        curb.position.set(isNS ? r.x + curbOff : r.x, 0.08, isNS ? r.z : r.z + curbOff);
        group.add(curb);
      }

      // Crisp solid white road edge line
      const edgeOff = side * (r.width / 2 - 0.55);
      const edgeLen = r.lanes >= 4 ? r.length - 62 : r.length - 20;
      const edgeLine = new THREE.Mesh(
        new THREE.PlaneGeometry(isNS ? 0.16 : edgeLen, isNS ? edgeLen : 0.16),
        laneMarkWhite,
      );
      edgeLine.rotation.x = -Math.PI / 2;
      edgeLine.position.set(isNS ? r.x + edgeOff : r.x, 0.04, isNS ? r.z : r.z + edgeOff);
      group.add(edgeLine);
    }

    if (r.lanes >= 4) {
      for (const off of [-0.32, 0.32]) {
        const line = new THREE.Mesh(
          new THREE.PlaneGeometry(isNS ? 0.2 : r.length - 60, isNS ? r.length - 60 : 0.2),
          laneMarkGold,
        );
        line.rotation.x = -Math.PI / 2;
        line.position.set(isNS ? r.x + off : r.x, 0.04, isNS ? r.z : r.z + off);
        group.add(line);
      }
      for (let p = -r.length / 2 + 12; p < r.length / 2 - 12; p += 11) {
        if (Math.abs(p) < 34) continue;
        for (const laneOff of [-5, 5]) {
          const dash = new THREE.Mesh(
            new THREE.PlaneGeometry(isNS ? 0.18 : 4.2, isNS ? 4.2 : 0.18),
            laneMarkWhite,
          );
          dash.rotation.x = -Math.PI / 2;
          dash.position.set(isNS ? r.x + laneOff : p, 0.04, isNS ? p : r.z + laneOff);
          group.add(dash);
        }
      }
    } else {
      for (let p = -r.length / 2 + 10; p < r.length / 2 - 10; p += 12) {
        if (Math.abs(p) < 18) continue;
        const dash = new THREE.Mesh(
          new THREE.PlaneGeometry(isNS ? 0.16 : 4, isNS ? 4 : 0.16),
          laneMarkGold,
        );
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(isNS ? r.x : p, 0.04, isNS ? p : r.z);
        group.add(dash);
      }
    }
  }

  // Crosswalks framing the roundabout AND outer ring intersections
  const cwMat = new THREE.MeshStandardMaterial({
    map: textures.crosswalk,
    transparent: true,
    roughness: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  for (const cw of [
    {x: 0, z: -31, rot: 0, w: 18},
    {x: 0, z: 31, rot: 0, w: 18},
    {x: -31, z: 0, rot: Math.PI / 2, w: 18},
    {x: 31, z: 0, rot: Math.PI / 2, w: 18},
    {x: 0, z: -102, rot: 0, w: 16},
    {x: 0, z: 102, rot: 0, w: 16},
    {x: -102, z: 0, rot: Math.PI / 2, w: 16},
    {x: 102, z: 0, rot: Math.PI / 2, w: 16},
  ]) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(cw.w, 4.4), cwMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = cw.rot;
    mesh.position.set(cw.x, 0.044, cw.z);
    group.add(mesh);
  }

  // 3. Central Amir Temur Roundabout + Sculpted Turquoise Fountain & Flower Beds
  const ringRoad = new THREE.Mesh(
    new THREE.RingGeometry(ROUNDABOUT.innerRadius, ROUNDABOUT.outerRadius, 64),
    asphaltMat,
  );
  ringRoad.rotation.x = -Math.PI / 2;
  ringRoad.position.y = 0.034;
  ringRoad.receiveShadow = true;
  group.add(ringRoad);

  const islandBase = new THREE.Mesh(
    new THREE.CylinderGeometry(ROUNDABOUT.innerRadius, ROUNDABOUT.innerRadius + 0.5, 0.44, 56),
    curbMat,
  );
  islandBase.position.y = 0.22;
  islandBase.receiveShadow = true;
  group.add(islandBase);

  const islandGrass = new THREE.Mesh(
    new THREE.CylinderGeometry(ROUNDABOUT.innerRadius - 0.85, ROUNDABOUT.innerRadius - 0.85, 0.06, 56),
    grassMat,
  );
  islandGrass.position.y = 0.44;
  islandGrass.receiveShadow = true;
  group.add(islandGrass);

  // Sculpted flower beds around the fountain rim
  const flowerColors = [0xe9b44c, 0xff6b6b, 0x1fc7b6, 0xf4f1e8];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const bush = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 10, 8),
      new THREE.MeshStandardMaterial({color: flowerColors[i % flowerColors.length], roughness: 0.86}),
    );
    bush.scale.set(1.2, 0.55, 1.2);
    bush.position.set(Math.cos(a) * 9.8, 0.6, Math.sin(a) * 9.8);
    group.add(bush);
  }

  const basinWall = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.48, 14, 48), stoneWarm);
  basinWall.rotation.x = Math.PI / 2;
  basinWall.position.y = 0.72;
  basinWall.castShadow = true;
  group.add(basinWall);

  const waterSurface = new THREE.Mesh(new THREE.CircleGeometry(6.6, 48), waterMat);
  waterSurface.rotation.x = -Math.PI / 2;
  waterSurface.position.y = 0.76;
  group.add(waterSurface);

  for (let i = 0; i < 3; i++) {
    const rMesh = new THREE.Mesh(
      new THREE.TorusGeometry(1.9 + i * 1.5, 0.06, 6, 40),
      new THREE.MeshBasicMaterial({color: 0xbffaf5, transparent: true, opacity: 0.55}),
    );
    rMesh.rotation.x = Math.PI / 2;
    rMesh.position.y = 0.79;
    fountainRings.push(rMesh);
    group.add(rMesh);
  }

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.35, 3.2, 16), stoneDark);
  pedestal.position.y = 2.0;
  pedestal.castShadow = true;
  group.add(pedestal);

  const tileBand = new THREE.Mesh(new THREE.CylinderGeometry(1.68, 1.68, 0.65, 16), turquoiseMat);
  tileBand.position.y = 3.1;
  group.add(tileBand);

  const archRing1 = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.14, 12, 36), goldMat);
  archRing1.position.y = 5.45;
  group.add(archRing1);
  const archRing2 = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.14, 12, 36), turquoiseMat);
  archRing2.position.y = 5.45;
  archRing2.rotation.y = Math.PI / 2;
  group.add(archRing2);
  const centerFinial = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 1), goldMat);
  centerFinial.position.y = 5.45;
  group.add(centerFinial);

  colliders.push({
    id: 'roundabout-island',
    kind: 'circle',
    x: 0,
    z: 0,
    radius: ROUNDABOUT.innerRadius,
    height: 6,
  });

  // 4. Sculpted Multi-Tier Building Builder (no bare flat boxes!)
  function addSculptedBuilding(
    id: string,
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    crownStyle: 'stepped' | 'curved' | 'dome' | 'flat' = 'stepped',
  ) {
    // Ground-floor stone podium (wider base with architectural reveal)
    const podiumH = Math.min(4.6, h * 0.24);
    const podium = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, podiumH, d + 1.4), stoneWarm);
    podium.position.set(x, podiumH / 2, z);
    podium.castShadow = true;
    podium.receiveShadow = true;
    group.add(podium);

    // Podium ledge cornice
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(w + 2.0, 0.45, d + 2.0), stoneDark);
    ledge.position.set(x, podiumH + 0.15, z);
    group.add(ledge);

    // Main shaft
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    // Vertical corner pilasters / rounded columns so edges look sculpted
    const colGeo = new THREE.CylinderGeometry(0.75, 0.85, h + 0.2, 12);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const col = new THREE.Mesh(colGeo, stoneWarm);
        col.position.set(x + sx * (w / 2 - 0.15), h / 2, z + sz * (d / 2 - 0.15));
        group.add(col);
      }
    }

    // Horizontal decorative cornice / balcony belts every ~11m
    for (let y = podiumH + 7; y < h - 3; y += 10) {
      const belt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.9, 0.48, d + 0.9), stoneWarm);
      belt.position.set(x, y, z);
      group.add(belt);
    }

    // Entrance lobby door & glass canopy facing nearest road center
    const doorSideZ = z >= 0 ? -1 : 1;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(Math.min(7.5, w * 0.4), 0.28, 2.2), stoneDark);
    canopy.position.set(x, 4.1, z + doorSideZ * (d / 2 + 1.0));
    group.add(canopy);
    const door = new THREE.Mesh(new THREE.BoxGeometry(Math.min(4.6, w * 0.28), 3.6, 0.3), stoneDark);
    door.position.set(x, 1.8, z + doorSideZ * (d / 2 + 0.65));
    group.add(door);

    // Sculpted Roofline (clean penthouses, louvers, skylights — zero oversized dome blobs!)
    if (crownStyle === 'stepped') {
      const top1 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.76, 3.6, d * 0.76), mat);
      top1.position.set(x, h + 1.8, z);
      top1.castShadow = true;
      group.add(top1);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(w * 0.8, 0.58, d * 0.8), goldMat);
      trim.position.set(x, h + 3.6, z);
      group.add(trim);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, 6.2, 8), stoneDark);
      mast.position.set(x + w * 0.16, h + 6.7, z);
      group.add(mast);
    } else if (crownStyle === 'curved') {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 1.1, d + 0.6), stoneDark);
      parapet.position.set(x, h + 0.55, z);
      group.add(parapet);
      const pent = new THREE.Mesh(new THREE.BoxGeometry(w * 0.64, 2.8, d * 0.56), stoneCream);
      pent.position.set(x, h + 2.2, z);
      pent.castShadow = true;
      group.add(pent);
      const skylight = new THREE.Mesh(new THREE.BoxGeometry(w * 0.5, 0.4, d * 0.34), turquoiseMat);
      skylight.position.set(x, h + 3.7, z);
      group.add(skylight);
    } else if (crownStyle === 'dome') {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(w, d) * 0.24, Math.min(w, d) * 0.26, 3.4, 24), stoneCream);
      drum.position.set(x, h + 1.7, z);
      group.add(drum);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(Math.min(w, d) * 0.25, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
        turquoiseMat,
      );
      dome.position.set(x, h + 3.1, z);
      group.add(dome);
    } else {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.75, d + 0.6), stoneDark);
      cap.position.set(x, h + 0.35, z);
      group.add(cap);
    }

    colliders.push({id, kind: 'box', x, z, halfW: w / 2, halfD: d / 2, height: h});
  }

  // 5. Iconic Landmarks (set well back from sidewalks)
  addSculptedBuilding('landmark-hotel-main', 66, -62, 42, 34, 18, hotelMat, 'curved');
  const hotelCrown = new THREE.Mesh(new THREE.BoxGeometry(43.2, 1.0, 19.2), goldMat);
  hotelCrown.position.set(66, 34.4, -62);
  group.add(hotelCrown);

  // Dynamic Regional Centerpiece Group (NW plaza swaps per Uzbekistan region!)
  const palX = -68;
  const palZ = -62;
  const tashkentPalace = new THREE.Group();
  const palBody = new THREE.Mesh(new THREE.BoxGeometry(36, 16, 26), stoneCream);
  palBody.position.set(palX, 8, palZ);
  palBody.castShadow = true;
  palBody.receiveShadow = true;
  tashkentPalace.add(palBody);
  const girihBand = new THREE.Mesh(new THREE.BoxGeometry(36.8, 3.0, 26.8), girihMat);
  girihBand.position.set(palX, 14.2, palZ);
  tashkentPalace.add(girihBand);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.8, 5.2, 32), stoneWarm);
  drum.position.set(palX, 18.4, palZ);
  drum.castShadow = true;
  tashkentPalace.add(drum);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(8.6, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.58),
    turquoiseMat,
  );
  dome.position.set(palX, 20.2, palZ);
  dome.castShadow = true;
  tashkentPalace.add(dome);
  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.34, 4.4, 12), goldMat);
  finial.position.set(palX, 30.6, palZ);
  tashkentPalace.add(finial);
  const pishtoq = new THREE.Mesh(new THREE.BoxGeometry(14, 15.5, 2.4), girihMat);
  pishtoq.position.set(palX, 7.75, palZ + 14.0);
  tashkentPalace.add(pishtoq);
  // Clean recessed dark doorway + torus arch framing (no partial-cylinder wedge!)
  const archDoor = new THREE.Mesh(new THREE.BoxGeometry(7.2, 8.2, 2.65), stoneDark);
  archDoor.position.set(palX, 4.1, palZ + 14.05);
  tashkentPalace.add(archDoor);
  const archRing = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.42, 10, 24, Math.PI), goldMat);
  archRing.position.set(palX, 8.1, palZ + 15.25);
  tashkentPalace.add(archRing);
  group.add(tashkentPalace);
  colliders.push({id: 'landmark-palace', kind: 'box', x: palX, z: palZ, halfW: 18, halfD: 13, height: 16});

  const regMonuments = buildRegionalMonuments(stoneWarm, turquoiseMat, girihMat, goldMat);
  group.add(regMonuments.samarqand, regMonuments.buxoro, regMonuments.xiva);

  const setRegionArchitecture = (regionId: string) => {
    const isSam = regionId === 'samarqand';
    const isBux = regionId === 'buxoro' || regionId === 'navoiy';
    const isXiva = regionId === 'xorazm' || regionId === 'qoraqalpogiston';
    const isDesert = isBux || isXiva || regionId === 'surxondaryo';
    const isAlpine = regionId === 'toshkent-vil' || regionId === 'jizzax' || regionId === 'namangan' || regionId === 'fargona';

    tashkentPalace.visible = !isSam && !isBux && !isXiva;
    regMonuments.samarqand.visible = isSam;
    regMonuments.buxoro.visible = isBux;
    regMonuments.xiva.visible = isXiva;

    // Distinct atmospheric ground/foliage/mountain color palette across all 14 regions
    if (isDesert) {
      grassMat.color.setHex(0xc9b083);
      mountainMat.color.setHex(0x8e7255);
      mountainDarkMat.color.setHex(0x6e563f);
    } else if (isAlpine) {
      grassMat.color.setHex(0x7ca678);
      mountainMat.color.setHex(0x3a565e);
      mountainDarkMat.color.setHex(0x273f47);
    } else if (isSam) {
      grassMat.color.setHex(0x9ab390);
      mountainMat.color.setHex(0x465b73);
      mountainDarkMat.color.setHex(0x304157);
    } else {
      grassMat.color.setHex(0xffffff);
      mountainMat.color.setHex(0x3b4d63);
      mountainDarkMat.color.setHex(0x2c3c50);
    }
  };

  const setWetness = (wet01: number) => {
    const w = Math.max(0, Math.min(1, wet01));
    const targetRough = 0.88 - w * 0.68; // 0.88 dry -> 0.20 glossy wet tarmac
    const targetMetal = 0.04 + w * 0.26;
    const tint = 1 - w * 0.28;
    for (const mat of roadMaterials) {
      mat.roughness = targetRough;
      mat.metalness = targetMetal;
      mat.color.setRGB(tint, tint, tint * (1 + w * 0.06));
    }
  };

  // Modern Business Tower (SE, pushed cleanly back from avenue)
  addSculptedBuilding('landmark-bank-tower', 66, 66, 28, 48, 28, modernGlassMat, 'stepped');
  addStorefront(group, 66, 51.2, Math.PI, 'MILLIY BANK', '#162846', '#E9B44C');
  addStorefront(group, 66, -51.6, 0, 'MEHMONXONA · KAFE', '#18333D', '#1FC7B6');
  addStorefront(group, 56, 144.2, Math.PI, 'AVTOSALON · SERVIS', '#182438', '#1FC7B6');
  addStorefront(group, -62, 74.8, 0, 'CHOYXONA · SAVDO', '#3B2618', '#E9B44C');

  // Authentic Uzbek private courtyard houses (Xususiy hovlilar with varied stone/terracotta tones!)
  const woodMat = new THREE.MeshStandardMaterial({color: 0x623d22, roughness: 0.8});
  const roofTerracotta = new THREE.MeshStandardMaterial({color: 0x8f3a25, roughness: 0.8});
  const roofSlate = new THREE.MeshStandardMaterial({color: 0x3b495c, roughness: 0.78});
  const warmWinMat = new THREE.MeshStandardMaterial({
    color: 0xffe4aa,
    emissive: 0xffc668,
    emissiveIntensity: 0.15,
    roughness: 0.28,
  });
  windowEmissiveMaterials.push(warmWinMat);

  const hovliSpots: Array<[number, number, number, THREE.Material, THREE.Material]> = [
    [-130, -98, 0, stoneCream, roofTerracotta],
    [130, -98, 0, stoneWarm, roofSlate],
    [-130, 102, Math.PI, stoneSage, roofTerracotta],
    [130, 102, Math.PI, stoneTerracotta, roofSlate],
  ];
  hovliSpots.forEach(([hx, hz, rot, wallMat, rMat], idx) => {
    const house = buildUzbekCourtyardHouse(
      hx,
      hz,
      rot,
      wallMat,
      woodMat,
      rMat,
      warmWinMat,
      goldMat,
      lampBulbMat,
    );
    group.add(house);
    colliders.push({id: `hovli-${idx}`, kind: 'box', x: hx, z: hz, halfW: 6.4, halfD: 6.4, height: 6});
  });

  // Live traffic signals, wooden benches & cafe umbrellas
  const trafficLights = buildStreetFurniture(group, lampPostMat, woodMat);
  const updateTrafficLights = (elapsed: number) => {
    const cycle = elapsed % 12;
    for (let i = 0; i < trafficLights.length; i++) {
      const offset = i % 2 === 0 ? cycle : (cycle + 6) % 12;
      const sig = trafficLights[i];
      sig.greenMat.emissiveIntensity = offset < 5.5 ? 2.6 : 0.08;
      sig.yellowMat.emissiveIntensity = offset >= 5.5 && offset < 6.8 ? 2.6 : 0.08;
      sig.redMat.emissiveIntensity = offset >= 6.8 ? 2.6 : 0.08;
    }
  };

  // Open Canopy Fuel Station (SW)
  const fx = -60;
  const fz = 56;
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(28, 1.3, 18), stoneDark);
  canopy.position.set(fx, 6.2, fz);
  canopy.castShadow = true;
  group.add(canopy);
  const canopyStripe = new THREE.Mesh(new THREE.BoxGeometry(28.5, 0.52, 18.5), goldMat);
  canopyStripe.position.set(fx, 6.65, fz);
  group.add(canopyStripe);
  for (const cx of [-11, 11]) {
    for (const cz of [-6.5, 6.5]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 6.2, 14), stoneWarm);
      col.position.set(fx + cx, 3.1, fz + cz);
      col.castShadow = true;
      group.add(col);
    }
  }
  for (const ix of [-5, 5]) {
    const pump = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 2.2), turquoiseMat);
    pump.position.set(fx + ix, 1.0, fz);
    pump.castShadow = true;
    group.add(pump);
    colliders.push({id: `fuel-pump-${ix}`, kind: 'box', x: fx + ix, z: fz, halfW: 0.7, halfD: 1.2, height: 2});
  }
  addSculptedBuilding('fuel-kiosk', fx, fz + 20, 22, 5.5, 10, modernGlassMat, 'flat');

  // Tashkent TV Tower (NE outer)
  const tx = 138;
  const tz = -146;
  const towerCore = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 5.8, 92, 24), stoneWarm);
  towerCore.position.set(tx, 46, tz);
  towerCore.castShadow = true;
  group.add(towerCore);
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2;
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.35, 62, 12), turquoiseMat);
    strut.position.set(tx + Math.cos(ang) * 9, 26, tz + Math.sin(ang) * 9);
    strut.rotation.z = Math.cos(ang) * 0.28;
    strut.rotation.x = -Math.sin(ang) * 0.28;
    group.add(strut);
  }
  const deck1 = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 9.2, 5.2, 28), modernGlassMat);
  deck1.position.set(tx, 76, tz);
  group.add(deck1);
  const deckGlow = new THREE.Mesh(new THREE.TorusGeometry(11.7, 0.38, 10, 36), lampBulbMat);
  deckGlow.rotation.x = Math.PI / 2;
  deckGlow.position.set(tx, 76, tz);
  group.add(deckGlow);
  const deck2 = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 6.2, 4.0, 28), turquoiseMat);
  deck2.position.set(tx, 84, tz);
  group.add(deck2);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.95, 58, 12), stoneWarm);
  spire.position.set(tx, 118, tz);
  group.add(spire);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 12), new THREE.MeshBasicMaterial({color: 0xff6b6b}));
  beacon.position.set(tx, 147, tz);
  group.add(beacon);
  colliders.push({id: 'tv-tower', kind: 'circle', x: tx, z: tz, radius: 13, height: 147});

  // Auto Service Center (set back cleanly behind ring road)
  addSculptedBuilding('auto-service', 56, 154, 34, 8.5, 18, stoneDark, 'curved');
  const svcSign = new THREE.Mesh(new THREE.BoxGeometry(20, 1.8, 0.6), turquoiseMat);
  svcSign.position.set(56, 9.2, 144.8);
  group.add(svcSign);

  // Authentic Iconic Tashkent Landmarks: Chorsu Bazaar Dome, Mosque, Metro Entrance, Toshkent City Twin Towers
  const chorsu = buildChorsuBazaar(-74, -148, stoneCream, turquoiseMat, goldMat, woodMat);
  group.add(chorsu);
  colliders.push({id: 'landmark-chorsu', kind: 'circle', x: -74, z: -148, radius: 14.5, height: 20});

  const mosque = buildMosque(64, -146, stoneCream, turquoiseMat, girihMat, goldMat);
  group.add(mosque);
  colliders.push({id: 'landmark-mosque', kind: 'box', x: 64, z: -146, halfW: 11, halfD: 7.5, height: 18});

  const metro = buildMetroStation(-34, -36, Math.PI / 4, stoneDark, turquoiseMat, goldMat);
  group.add(metro);

  // Toshkent City sleek twin skyscrapers
  addSculptedBuilding('tashkent-city-west', -138, 146, 20, 56, 20, modernGlassMat, 'stepped');
  addSculptedBuilding('tashkent-city-east', -108, 146, 18, 66, 18, modernGlassMat, 'curved');

  // Glass bus stops & billboards with authentic Uzbek district signage
  group.add(buildBusStop(-15.5, 68, Math.PI / 2, lampPostMat, woodMat, 'BEKAT · CHILONZOR'));
  group.add(buildBusStop(15.5, -68, -Math.PI / 2, lampPostMat, woodMat, 'BEKAT · YUNUSOBOD'));
  group.add(buildBusStop(-68, -15.5, 0, lampPostMat, woodMat, 'BEKAT · CHORSU'));
  group.add(buildBusStop(68, 15.5, Math.PI, lampPostMat, woodMat, 'BEKAT · TOSHKENT CITY'));

  group.add(buildBillboard(-24, 96, Math.PI / 6, 'O‘ZBEKISTON DRIVE', 'TOSHKENT · SAMARQAND · BUXORO', '#0B1220', '#1FC7B6', lampPostMat));
  group.add(buildBillboard(24, -96, -Math.PI / 6, 'TOSHKENT CITY', 'ZAMONAVIY POYTAXT', '#132844', '#E9B44C', lampPostMat));
  group.add(buildBillboard(96, 24, -Math.PI / 2, 'CHORSU BOZORI', 'IPAK YO‘LI MARKAZI', '#1D333B', '#E9B44C', lampPostMat));

  // Surrounding Sculpted City Skyline Blocks (pushed well back with varied authentic colors)
  const blocks: Array<[string, number, number, number, number, number, 'trav' | 'terra' | 'sage' | 'glass' | 'hotel', 'stepped' | 'curved' | 'dome']> = [
    ['blk-nw-1', -160, -60, 30, 24, 34, 'terra', 'stepped'],
    ['blk-nw-2', -160, -154, 36, 30, 28, 'glass', 'curved'],
    ['blk-nw-3', -62, -156, 38, 22, 26, 'trav', 'stepped'],
    ['blk-ne-1', 160, -60, 28, 28, 34, 'sage', 'stepped'],
    ['blk-ne-2', 58, -156, 32, 26, 24, 'glass', 'curved'],
    ['blk-se-1', 160, 60, 30, 24, 32, 'trav', 'dome'],
    ['blk-se-2', 160, 158, 34, 32, 28, 'glass', 'stepped'],
    ['blk-sw-1', -160, 60, 30, 20, 34, 'sage', 'stepped'],
    ['blk-sw-2', -160, 158, 36, 26, 28, 'terra', 'curved'],
    ['blk-sw-3', -58, 156, 34, 18, 24, 'hotel', 'stepped'],
  ];
  for (const [id, x, z, w, h, d, kind, crown] of blocks) {
    const mat =
      kind === 'glass'
        ? modernGlassMat
        : kind === 'hotel'
          ? hotelMat
          : kind === 'terra'
            ? travTerracottaMat
            : kind === 'sage'
              ? travSageMat
              : travertineMat;
    addSculptedBuilding(id, x, z, w, h, d, mat, crown);
    if (kind === 'trav' || kind === 'terra' || kind === 'sage') {
      addApartmentBalconies(group, x, z, w, h, d, stoneCream);
    }
  }

  // 6. Organic Multi-Lobe Chinor Trees + Circular Tree Pits
  const treeCoords: Array<[number, number, number]> = [];
  for (let p = -100; p <= 100; p += 22) {
    if (Math.abs(p) < 34) continue;
    treeCoords.push([-14.2, p, 0.92 + (Math.abs(p) % 3) * 0.14]);
    treeCoords.push([14.2, p, 0.94 + (Math.abs(p + 1) % 3) * 0.13]);
    treeCoords.push([p, -14.2, 0.88 + (Math.abs(p + 2) % 3) * 0.15]);
    treeCoords.push([p, 14.2, 0.95 + (Math.abs(p) % 3) * 0.11]);
  }
  const grovePts: Array<[number, number]> = [
    [-34, -34], [34, -34], [-34, 34], [34, 34],
    [-40, -76], [-86, -40], [38, -76], [86, -40],
    [-40, 76], [40, 76], [86, 40], [-86, 76],
  ];
  for (const [gx, gz] of grovePts) treeCoords.push([gx, gz, 1.18]);

  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 4.4, 10);
  const trunkMat = new THREE.MeshStandardMaterial({color: 0x5c4632, roughness: 0.95});
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  trunks.castShadow = true;

  const pitGeo = new THREE.TorusGeometry(0.95, 0.12, 6, 16);
  pitGeo.rotateX(Math.PI / 2);
  const pits = new THREE.InstancedMesh(pitGeo, curbMat, treeCoords.length);

  const lobeGeo = new THREE.SphereGeometry(2.1, 10, 8);
  const lobeMat = new THREE.MeshStandardMaterial({color: 0x3f7344, roughness: 0.85});
  const lobes = new THREE.InstancedMesh(lobeGeo, lobeMat, treeCoords.length * 3);
  lobes.castShadow = true;

  const dummy = new THREE.Object3D();
  const colorVar = new THREE.Color();
  treeCoords.forEach(([x, z, s], i) => {
    dummy.position.set(x, 0.08, z);
    dummy.scale.set(s, 1, s);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    pits.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 2.2 * s, z);
    dummy.scale.set(s, s, s);
    dummy.rotation.set(0, i * 0.9, 0);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    const offsets = [
      [0, 5.2, 0, 1.15, 0.88, 1.1],
      [-1.15, 4.5, 0.65, 0.82, 0.72, 0.8],
      [1.05, 4.6, -0.7, 0.78, 0.75, 0.84],
    ];
    offsets.forEach(([ox, oy, oz, sx, sy, sz], j) => {
      dummy.position.set(x + ox * s, oy * s, z + oz * s);
      dummy.scale.set(s * sx, s * sy, s * sz);
      dummy.updateMatrix();
      lobes.setMatrixAt(i * 3 + j, dummy.matrix);
      colorVar.setHSL(0.28 + ((i + j) % 5) * 0.015, 0.36, 0.3 + ((i + j) % 4) * 0.035);
      lobes.setColorAt(i * 3 + j, colorVar);
    });
  });
  pits.computeBoundingSphere();
  trunks.computeBoundingSphere();
  lobes.computeBoundingSphere();
  group.add(pits);
  group.add(trunks);
  group.add(lobes);

  // 7. Curved Boulevard Street Lamps (no boxy arms!)
  const lampPositions: Array<[number, number, number]> = [];
  for (let p = -140; p <= 140; p += 28) {
    if (Math.abs(p) < 34) continue;
    lampPositions.push([-11.6, p, 0]);
    lampPositions.push([11.6, p, Math.PI]);
    lampPositions.push([p, -11.6, -Math.PI / 2]);
    lampPositions.push([p, 11.6, Math.PI / 2]);
  }
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 5.4, 0),
    new THREE.Vector3(0.22, 6.8, 0),
    new THREE.Vector3(1.1, 7.35, 0),
    new THREE.Vector3(1.85, 7.25, 0),
  ]);
  const curvedPoleGeo = new THREE.TubeGeometry(curve, 14, 0.1, 8, false);
  const bulbGeo = new THREE.SphereGeometry(0.26, 10, 8);
  bulbGeo.scale(1.8, 0.45, 0.9);

  const poles = new THREE.InstancedMesh(curvedPoleGeo, lampPostMat, lampPositions.length);
  const bulbs = new THREE.InstancedMesh(bulbGeo, lampBulbMat, lampPositions.length);
  lampPositions.forEach(([x, z, rotY], i) => {
    dummy.position.set(x, 0, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poles.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x + Math.cos(rotY) * 1.85, 7.12, z - Math.sin(rotY) * 1.85);
    dummy.updateMatrix();
    bulbs.setMatrixAt(i, dummy.matrix);
  });
  poles.computeBoundingSphere();
  bulbs.computeBoundingSphere();
  group.add(poles);
  group.add(bulbs);

  // 8. Distant Angular Chimyon Mountain Ridges (replaces giant curved half-sphere domes!)
  const mountainMat = new THREE.MeshStandardMaterial({
    color: 0x3b4d63,
    roughness: 0.96,
    metalness: 0.0,
    flatShading: true,
  });
  const mountainDarkMat = new THREE.MeshStandardMaterial({
    color: 0x2c3c50,
    roughness: 0.98,
    metalness: 0.0,
    flatShading: true,
  });
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xdbe3ec,
    roughness: 0.92,
    flatShading: true,
  });
  for (let i = 0; i < 28; i++) {
    const ang = (i / 28) * Math.PI * 2;
    const dist = 470 + (i % 3) * 58;
    const mh = 68 + ((i * 41) % 74);
    const mr = 72 + ((i * 19) % 34);
    const sides = 7 + (i % 3);
    const peakGeo = new THREE.ConeGeometry(mr, mh, sides, 2);
    const pAttr = peakGeo.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < pAttr.count; v++) {
      const vy = pAttr.getY(v);
      if (vy < mh * 0.44) {
        const wobble = 1 + Math.sin(v * 2.7 + i) * 0.14;
        pAttr.setX(v, pAttr.getX(v) * wobble);
        pAttr.setZ(v, pAttr.getZ(v) * wobble);
      }
    }
    peakGeo.computeVertexNormals();
    const peak = new THREE.Mesh(peakGeo, i % 2 === 0 ? mountainMat : mountainDarkMat);
    peak.scale.set(1.25, 1.0, 0.92);
    peak.position.set(Math.cos(ang) * dist, mh * 0.42 - 6, Math.sin(ang) * dist);
    peak.rotation.y = ang + i * 0.7;
    group.add(peak);

    if (mh > 102) {
      const capH = mh * 0.34;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(mr * 0.35, capH, sides), snowMat);
      cap.scale.set(1.22, 1.0, 0.9);
      cap.position.set(Math.cos(ang) * dist, mh * 0.78 - 6, Math.sin(ang) * dist);
      cap.rotation.y = ang + i * 0.7;
      group.add(cap);
    }
  }

  // Soft perimeter bollards at play limit (±190 m)
  const bollardGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.95, 10);
  const barrierMat = new THREE.MeshStandardMaterial({color: 0x6c7c96, roughness: 0.65, metalness: 0.25});
  const bound = 190;
  for (const sign of [-1, 1]) {
    for (let o = -10; o <= 10; o += 2.5) {
      const bn = new THREE.Mesh(bollardGeo, barrierMat);
      bn.position.set(o, 0.47, sign * bound);
      group.add(bn);
      const be = new THREE.Mesh(bollardGeo, barrierMat);
      be.position.set(sign * bound, 0.47, o);
      group.add(be);
    }
  }

  // 9. Live Animated Citizens (`Piyodalar`) strolling along sidewalks
  const pedestrians: PedestrianAgent[] = [];
  const shirtPalette = [0x2456d6, 0x1fc7b6, 0xe9b44c, 0xd64545, 0xf4f1e8, 0x6c5ce7, 0x4cd98a];
  const pantsPalette = [0x1c2536, 0x2f3b52, 0x3b352c, 0x1a202c];
  const skinPalette = [0xdfb592, 0xcf9f78, 0xe8c4a6];

  for (let i = 0; i < 14; i++) {
    const ped = createPedestrian(
      shirtPalette[i % shirtPalette.length],
      pantsPalette[i % pantsPalette.length],
      skinPalette[i % skinPalette.length],
    );
    const isNS = i % 2 === 0;
    ped.axis = isNS ? 'z' : 'x';
    ped.laneOffset = (i % 4 < 2 ? -1 : 1) * (12.8 + (i % 3) * 0.6);
    ped.min = i % 3 === 0 ? -135 : 35;
    ped.max = i % 3 === 0 ? -35 : 135;
    ped.pos = ped.min + ((i * 19) % Math.max(20, ped.max - ped.min));
    ped.dir = i % 2 === 0 ? 1 : -1;
    ped.speed = 1.15 + (i % 4) * 0.25;
    ped.group.position.set(
      isNS ? ped.laneOffset : ped.pos,
      0,
      isNS ? ped.pos : ped.laneOffset,
    );
    group.add(ped.group);
    pedestrians.push(ped);
  }

  const updatePedestrians = (dt: number, enabled: boolean) => {
    for (const p of pedestrians) {
      p.group.visible = enabled;
      if (!enabled) continue;
      p.pos += p.dir * p.speed * dt;
      if (p.pos > p.max) {
        p.pos = p.max;
        p.dir = -1;
      } else if (p.pos < p.min) {
        p.pos = p.min;
        p.dir = 1;
      }
      if (p.axis === 'z') {
        p.group.position.set(p.laneOffset, 0, p.pos);
        p.group.rotation.y = p.dir > 0 ? 0 : Math.PI;
      } else {
        p.group.position.set(p.pos, 0, p.laneOffset);
        p.group.rotation.y = p.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      }
      p.phase += dt * p.speed * 5.2;
      const swing = Math.sin(p.phase) * 0.42;
      p.leftLeg.rotation.x = swing;
      p.rightLeg.rotation.x = -swing;
      p.leftArm.rotation.x = -swing * 0.8;
      p.rightArm.rotation.x = swing * 0.8;
    }
  };

  return {
    group,
    colliders,
    lampBulbMaterials,
    windowEmissiveMaterials,
    fountainRings,
    skyDome,
    pedestrians,
    updatePedestrians,
    updateTrafficLights,
    setRegionArchitecture,
    setWetness,
    dispose: () => {
      for (const t of extraTex) t.dispose();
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
}
