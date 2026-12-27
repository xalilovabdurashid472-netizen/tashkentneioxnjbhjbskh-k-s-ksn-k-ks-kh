/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';

export interface ProceduralTextureSet {
  asphalt: THREE.CanvasTexture;
  asphaltRoughness: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  buildingModern: THREE.CanvasTexture;
  buildingModernEmissive: THREE.CanvasTexture;
  buildingHotelLattice: THREE.CanvasTexture;
  buildingTravertine: THREE.CanvasTexture;
  buildingTravertineEmissive: THREE.CanvasTexture;
  buildingGirih: THREE.CanvasTexture;
  turquoiseTile: THREE.CanvasTexture;
  licensePlate: THREE.CanvasTexture;
  dashCluster: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  crosswalk: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTex(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));
  const created: THREE.Texture[] = [];

  const track = <T extends THREE.Texture>(t: T): T => {
    created.push(t);
    return t;
  };

  // 1. Asphalt albedo & roughness
  const [asphC, asphCtx] = makeCanvas(512, 512);
  asphCtx.fillStyle = '#252932';
  asphCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 18000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 28 + Math.floor(Math.random() * 26);
    asphCtx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    asphCtx.fillRect(x, y, 2, 2);
  }
  // subtle tire wear bands
  asphCtx.fillStyle = 'rgba(18, 20, 26, 0.25)';
  asphCtx.fillRect(108, 0, 44, 512);
  asphCtx.fillRect(360, 0, 44, 512);
  const asphalt = track(finalizeColorTex(asphC, aniso, 1, 1));
  asphalt.wrapS = THREE.RepeatWrapping;
  asphalt.wrapT = THREE.RepeatWrapping;

  const [asphRC, asphRCtx] = makeCanvas(256, 256);
  asphRCtx.fillStyle = '#b8b8b8';
  asphRCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4000; i++) {
    const v = 155 + Math.floor(Math.random() * 80);
    asphRCtx.fillStyle = `rgb(${v},${v},${v})`;
    asphRCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const asphaltRoughness = track(new THREE.CanvasTexture(asphRC));
  asphaltRoughness.wrapS = THREE.RepeatWrapping;
  asphaltRoughness.wrapT = THREE.RepeatWrapping;
  asphaltRoughness.anisotropy = aniso;

  // 2. Sidewalk paving stones
  const [swC, swCtx] = makeCanvas(256, 256);
  swCtx.fillStyle = '#9aa0a8';
  swCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      const shade = 148 + Math.floor(Math.random() * 24);
      swCtx.fillStyle = `rgb(${shade + 4},${shade + 1},${shade - 6})`;
      swCtx.fillRect(x + 2, y + 2, 28, 28);
    }
  }
  const sidewalk = track(finalizeColorTex(swC, aniso, 2, 2));

  // 3. Grass park ground
  const [grC, grCtx] = makeCanvas(256, 256);
  grCtx.fillStyle = '#3f5f3c';
  grCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 7000; i++) {
    const g = 78 + Math.floor(Math.random() * 44);
    grCtx.fillStyle = `rgb(${Math.floor(g * 0.62)},${g},${Math.floor(g * 0.52)})`;
    grCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 3);
  }
  const grass = track(finalizeColorTex(grC, aniso, 8, 8));

  // 4. Modern glass office facade + emissive windows
  const [bmC, bmCtx] = makeCanvas(512, 512);
  const [bmEC, bmECtx] = makeCanvas(512, 512);
  bmCtx.fillStyle = '#1b2b44';
  bmCtx.fillRect(0, 0, 512, 512);
  bmECtx.fillStyle = '#000000';
  bmECtx.fillRect(0, 0, 512, 512);
  const cols = 8;
  const rows = 10;
  const cw = 512 / cols;
  const ch = 512 / rows;
  for (let r = 0; r < rows; r++) {
    // horizontal spandrel
    bmCtx.fillStyle = '#101a2a';
    bmCtx.fillRect(0, r * ch, 512, 10);
    for (let c = 0; c < cols; c++) {
      const lit = Math.random() > 0.42;
      const grad = bmCtx.createLinearGradient(c * cw, r * ch, c * cw, (r + 1) * ch);
      grad.addColorStop(0, '#365884');
      grad.addColorStop(1, '#1e334f');
      bmCtx.fillStyle = grad;
      bmCtx.fillRect(c * cw + 5, r * ch + 12, cw - 10, ch - 16);

      if (lit) {
        const warm = Math.random() > 0.35;
        bmECtx.fillStyle = warm ? '#f3c978' : '#7ad6d2';
        bmECtx.globalAlpha = 0.45 + Math.random() * 0.4;
        bmECtx.fillRect(c * cw + 7, r * ch + 14, cw - 14, ch - 20);
        bmECtx.globalAlpha = 1;
      }
    }
  }
  const buildingModern = track(finalizeColorTex(bmC, aniso));
  const buildingModernEmissive = track(finalizeColorTex(bmEC, aniso));

  // 5. Hotel Uzbekistan-inspired sunlit geometric lattice facade
  const [hlC, hlCtx] = makeCanvas(512, 512);
  hlCtx.fillStyle = '#c8beab';
  hlCtx.fillRect(0, 0, 512, 512);
  const lx = 32;
  const ly = 32;
  for (let y = 0; y < 512; y += ly) {
    for (let x = 0; x < 512; x += lx) {
      // recessed dark blue window pane
      hlCtx.fillStyle = Math.random() > 0.68 ? '#3e6288' : '#1b2c43';
      hlCtx.fillRect(x + 4, y + 6, lx - 8, ly - 10);
      // decorative panjara diamond frame
      hlCtx.strokeStyle = '#dfd7c6';
      hlCtx.lineWidth = 3;
      hlCtx.strokeRect(x + 2, y + 2, lx - 4, ly - 4);
      hlCtx.beginPath();
      hlCtx.moveTo(x + lx / 2, y + 4);
      hlCtx.lineTo(x + lx - 4, y + ly / 2);
      hlCtx.lineTo(x + lx / 2, y + ly - 4);
      hlCtx.lineTo(x + 4, y + ly / 2);
      hlCtx.closePath();
      hlCtx.stroke();
    }
  }
  const buildingHotelLattice = track(finalizeColorTex(hlC, aniso, 2, 1));

  // 6. Warm travertine residential facade + emissive
  const [trC, trCtx] = makeCanvas(512, 512);
  const [trEC, trECtx] = makeCanvas(512, 512);
  trCtx.fillStyle = '#d8cbb5';
  trCtx.fillRect(0, 0, 512, 512);
  trECtx.fillStyle = '#000000';
  trECtx.fillRect(0, 0, 512, 512);
  // subtle stone horizontal bands
  for (let y = 0; y < 512; y += 64) {
    trCtx.fillStyle = '#c4b49a';
    trCtx.fillRect(0, y, 512, 6);
    for (let x = 16; x < 512; x += 64) {
      trCtx.fillStyle = '#24354e';
      trCtx.fillRect(x, y + 18, 36, 30);
      trCtx.fillStyle = '#b4a38a';
      trCtx.fillRect(x - 4, y + 48, 44, 6);
      if (Math.random() > 0.5) {
        trECtx.fillStyle = '#f2c36b';
        trECtx.globalAlpha = 0.55;
        trECtx.fillRect(x + 3, y + 21, 30, 24);
        trECtx.globalAlpha = 1;
      }
    }
  }
  const buildingTravertine = track(finalizeColorTex(trC, aniso));
  const buildingTravertineEmissive = track(finalizeColorTex(trEC, aniso));

  // 7. Samarkand turquoise ceramic dome tile
  const [tqC, tqCtx] = makeCanvas(256, 256);
  tqCtx.fillStyle = '#149a95';
  tqCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    for (let x = 0; x < 256; x += 16) {
      const shade = Math.random();
      tqCtx.fillStyle =
        shade > 0.66 ? '#1fc7b6' : shade > 0.33 ? '#159895' : '#0f7386';
      tqCtx.fillRect(x + 1, y + 1, 14, 14);
    }
  }
  const turquoiseTile = track(finalizeColorTex(tqC, aniso, 4, 2));

  // 8. Girih accent mosaic band for civic pavilion
  const [giC, giCtx] = makeCanvas(512, 128);
  giCtx.fillStyle = '#122c4a';
  giCtx.fillRect(0, 0, 512, 128);
  giCtx.strokeStyle = '#1fc7b6';
  giCtx.lineWidth = 3;
  for (let x = 32; x < 512; x += 64) {
    giCtx.strokeRect(x - 18, 46, 36, 36);
    giCtx.save();
    giCtx.translate(x, 64);
    giCtx.rotate(Math.PI / 4);
    giCtx.strokeStyle = '#e9b44c';
    giCtx.strokeRect(-18, -18, 36, 36);
    giCtx.restore();
    giCtx.strokeStyle = '#1fc7b6';
  }
  giCtx.fillStyle = '#e9b44c';
  giCtx.fillRect(0, 8, 512, 6);
  giCtx.fillRect(0, 114, 512, 6);
  const buildingGirih = track(finalizeColorTex(giC, aniso, 2, 1));

  // 9. Uzbek license plate (original styling: 01 A 777 OZ)
  const [lpC, lpCtx] = makeCanvas(512, 112);
  lpCtx.fillStyle = '#f4f4f0';
  lpCtx.fillRect(0, 0, 512, 112);
  lpCtx.strokeStyle = '#11161f';
  lpCtx.lineWidth = 8;
  lpCtx.strokeRect(4, 4, 504, 104);
  // Region divider
  lpCtx.beginPath();
  lpCtx.moveTo(96, 8);
  lpCtx.lineTo(96, 104);
  lpCtx.lineWidth = 4;
  lpCtx.stroke();
  // Mini flag bar on right
  lpCtx.fillStyle = '#1eb5d9';
  lpCtx.fillRect(458, 18, 36, 14);
  lpCtx.fillStyle = '#f4f4f0';
  lpCtx.fillRect(458, 32, 36, 14);
  lpCtx.fillStyle = '#1eb53a';
  lpCtx.fillRect(458, 46, 36, 14);
  lpCtx.fillStyle = '#0f172a';
  lpCtx.font = 'bold 54px sans-serif';
  lpCtx.fillText('01', 18, 76);
  lpCtx.font = 'bold 58px sans-serif';
  lpCtx.fillText('A 777 OZ', 118, 76);
  const licensePlate = track(finalizeColorTex(lpC, aniso));

  // 10. Interior digital dashboard cluster
  const [dcC, dcCtx] = makeCanvas(512, 128);
  dcCtx.fillStyle = '#0a101b';
  dcCtx.fillRect(0, 0, 512, 128);
  dcCtx.strokeStyle = '#1fc7b6';
  dcCtx.lineWidth = 3;
  dcCtx.beginPath();
  dcCtx.arc(140, 74, 42, Math.PI * 0.78, Math.PI * 2.22);
  dcCtx.stroke();
  dcCtx.strokeStyle = '#e9b44c';
  dcCtx.beginPath();
  dcCtx.arc(372, 74, 42, Math.PI * 0.78, Math.PI * 2.22);
  dcCtx.stroke();
  dcCtx.fillStyle = '#f4f1e8';
  dcCtx.font = 'bold 26px sans-serif';
  dcCtx.fillText('S4', 240, 62);
  dcCtx.fillStyle = '#1fc7b6';
  dcCtx.font = 'bold 16px sans-serif';
  dcCtx.fillText('DRIVE', 232, 88);
  const dashCluster = track(finalizeColorTex(dcC, aniso));

  // 11. Soft radial contact shadow under car
  const [csC, csCtx] = makeCanvas(256, 512);
  const csGrad = csCtx.createRadialGradient(128, 256, 28, 128, 256, 220);
  csGrad.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
  csGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.42)');
  csGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  csCtx.fillStyle = csGrad;
  csCtx.save();
  csCtx.scale(1, 0.5);
  csCtx.fillRect(0, 0, 256, 1024);
  csCtx.restore();
  // Clean centered elliptical shadow
  csCtx.clearRect(0, 0, 256, 512);
  csCtx.save();
  csCtx.translate(128, 256);
  csCtx.scale(1, 1.9);
  const rg = csCtx.createRadialGradient(0, 0, 22, 0, 0, 118);
  rg.addColorStop(0, 'rgba(4, 8, 14, 0.76)');
  rg.addColorStop(0.65, 'rgba(4, 8, 14, 0.35)');
  rg.addColorStop(1, 'rgba(4, 8, 14, 0)');
  csCtx.fillStyle = rg;
  csCtx.beginPath();
  csCtx.arc(0, 0, 118, 0, Math.PI * 2);
  csCtx.fill();
  csCtx.restore();
  const contactShadow = track(new THREE.CanvasTexture(csC));

  // 12. Crosswalk stripe texture
  const [cwC, cwCtx] = makeCanvas(256, 256);
  cwCtx.clearRect(0, 0, 256, 256);
  cwCtx.fillStyle = 'rgba(244, 241, 232, 0.86)';
  for (let x = 16; x < 248; x += 38) {
    cwCtx.fillRect(x, 20, 20, 216);
  }
  const crosswalk = track(finalizeColorTex(cwC, aniso));

  return {
    asphalt,
    asphaltRoughness,
    sidewalk,
    grass,
    buildingModern,
    buildingModernEmissive,
    buildingHotelLattice,
    buildingTravertine,
    buildingTravertineEmissive,
    buildingGirih,
    turquoiseTile,
    licensePlate,
    dashCluster,
    contactShadow,
    crosswalk,
    dispose: () => {
      for (const tex of created) tex.dispose();
    },
  };
}
