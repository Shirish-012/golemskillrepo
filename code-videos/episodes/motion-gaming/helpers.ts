// Shared deterministic mesh & texture builders for motion-gaming's modular 3D sets.
// Every material uses toon() from the kit; every random draw uses seeded prng().
import * as THREE from 'three';
import {rbox} from '@kit/world/props';
import {canvasTexture, outline, prng, toon} from '@kit/world/toon';
import {CYAN} from './models';

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Center a short string cleanly inside an 8-cell FlipBoard. */
export const ctr = (s: string, cells = 8) => {
  const n = Math.max(0, cells - s.length);
  return ' '.repeat(Math.floor(n / 2)) + s + ' '.repeat(n - Math.floor(n / 2));
};

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  const c = clamp01(u);
  return c * c * (3 - 2 * c);
};

export function woodPlankTex(seed = 19, cols = ['#A27C56', '#96714D', '#AA845E', '#8F6A47']) {
  const r = prng(seed);
  const {tex} = canvasTexture(512, 512, ctx => {
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = cols[Math.floor(r() * cols.length)];
      ctx.fillRect(0, i * 64, 512, 62);
      ctx.fillStyle = 'rgba(48,28,16,0.22)';
      ctx.fillRect(0, i * 64 + 62, 512, 2);
      ctx.fillRect(Math.floor(r() * 440) + 36, i * 64, 2, 64);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function tileTex(base = '#D8D2C5', line = 'rgba(72,62,52,0.16)', step = 64) {
  const {tex} = canvasTexture(512, 512, ctx => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = line;
    ctx.lineWidth = 3;
    for (let i = 0; i <= 512; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Soft-mortar terracotta/slate brick texture (never noisy stark white mortar!). */
export function brickTex(seed = 11, cols = ['#7E4D42', '#8A564A', '#73453B', '#845045'], mortar = '#523029') {
  const r = prng(seed);
  const {tex} = canvasTexture(512, 512, ctx => {
    ctx.fillStyle = mortar;
    ctx.fillRect(0, 0, 512, 512);
    const rows = 12;
    const h = 512 / rows;
    for (let row = 0; row < rows; row++) {
      const off = (row % 2) * 32;
      for (let x = -64; x < 576; x += 64) {
        ctx.fillStyle = cols[Math.floor(r() * cols.length)];
        ctx.fillRect(x + off + 2, row * h + 2, 60, h - 4);
      }
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function mullionWin(w: number, h: number, cols = 3, rows = 2, frameCol = '#4B392B', tint = '#FFF0D2') {
  const g = new THREE.Group();
  const f = toon(frameCol, {shade: 'crisp', rim: 0.4});
  const glassMat = toon(tint, {shade: 'soft', transparent: true, opacity: 0.14, emissive: tint, emissiveIntensity: 0.12});
  glassMat.depthWrite = false;
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.12, h - 0.12), glassMat);
  glass.userData.noOutline = true;
  g.add(glass);
  const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.11, 0.16), f);
  top.position.y = h / 2;
  const bot = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, 0.13, 0.26), f);
  bot.position.y = -h / 2;
  const l = new THREE.Mesh(new THREE.BoxGeometry(0.11, h, 0.16), f);
  l.position.x = -w / 2;
  const r = l.clone();
  r.position.x = w / 2;
  g.add(top, bot, l, r);
  for (let c = 1; c < cols; c++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, h - 0.08, 0.1), f);
    m.position.x = -w / 2 + (w * c) / cols;
    g.add(m);
  }
  for (let rr = 1; rr < rows; rr++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, 0.05, 0.1), f);
    m.position.y = -h / 2 + (h * rr) / rows;
    g.add(m);
  }
  return outline(g, 1.8);
}

/** Lush multi-lobe potted indoor plant (never a single bare icosahedron lollipop!). */
export function pottedPlant(scale = 1, seed = 7) {
  const r = prng(seed);
  const g = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.20, 0.40, 16), toon('#C26B4A', {shade: 'crisp', rim: 0.65}));
  pot.position.y = 0.20;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.29, 0.07, 16), toon('#D17A58', {shade: 'crisp', rim: 0.7}));
  rim.position.y = 0.39;
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.03, 14), toon('#473325', {shade: 'soft'}));
  soil.position.y = 0.42;
  soil.userData.noOutline = true;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.052, 0.85, 8), toon('#68462B', {shade: 'crisp'}));
  stem.position.y = 0.78;
  g.add(pot, rim, soil, stem);
  const leafCols = ['#457347', '#558750', '#699B58', '#3B643E'];
  const lobes: [number, number, number, number][] = [
    [0, 1.38, 0, 0.36],
    [-0.24, 1.18, 0.12, 0.27],
    [0.24, 1.22, -0.08, 0.28],
    [0.06, 1.14, 0.24, 0.25],
    [-0.14, 1.48, -0.14, 0.24],
    [0.18, 1.46, 0.14, 0.22],
  ];
  lobes.forEach(([x, y, z, rad], i) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(rad, 1), toon(leafCols[i % leafCols.length], {shade: 'soft', rim: 0.75}));
    m.position.set(x, y, z);
    m.rotation.set(r() * 3, r() * 3, r() * 3);
    g.add(m);
  });
  g.scale.setScalar(scale);
  return g;
}

/** Crisp self-lit canvas sign plane (never washes out in shadow!). */
export function signPlane(
  w: number,
  h: number,
  text: string,
  o: {bg?: string; fg?: string; border?: string; sub?: string; font?: number; radius?: number; emissive?: number} = {},
) {
  const pw = Math.round(512);
  const ph = Math.max(96, Math.round((512 * h) / w));
  const {tex} = canvasTexture(pw, ph, ctx => {
    ctx.fillStyle = o.bg ?? '#181D2B';
    ctx.beginPath();
    ctx.roundRect(4, 4, pw - 8, ph - 8, o.radius ?? 16);
    ctx.fill();
    if (o.border) {
      ctx.strokeStyle = o.border;
      ctx.lineWidth = 7;
      ctx.stroke();
    }
    ctx.fillStyle = o.fg ?? '#F7F5F0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fs = o.font ?? Math.round(ph * (o.sub ? 0.42 : 0.52));
    ctx.font = `900 ${fs}px "Barlow Condensed", sans-serif`;
    ctx.fillText(text, pw / 2, o.sub ? ph * 0.39 : ph * 0.52, pw - 44);
    if (o.sub) {
      ctx.fillStyle = o.border ?? CYAN;
      ctx.font = `800 ${Math.round(ph * 0.20)}px "Barlow Condensed", sans-serif`;
      ctx.fillText(o.sub, pw / 2, ph * 0.76, pw - 48);
    }
  });
  const mat = toon('#ffffff', {map: tex, shade: 'soft', emissive: '#ffffff', emissiveIntensity: o.emissive ?? 0.65});
  mat.emissiveMap = tex;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.userData.noOutline = true;
  return mesh;
}

export function nameplate(text: string, sub: string, accent = CYAN) {
  return signPlane(0.62, 0.25, text, {bg: '#171C28', fg: '#F7F5F0', border: accent, sub, font: 56, emissive: 0.72});
}

export function buildSofa(color = '#4B6B7C', cushCol = '#567A8D', w = 2.35) {
  const g = new THREE.Group();
  const sMat = toon(color, {shade: 'soft', rim: 0.65});
  const sCush = toon(cushCol, {shade: 'soft', rim: 0.7});
  const sBase = rbox(w, 0.26, 0.96, sMat, 0.06);
  sBase.position.y = 0.16;
  const cw = (w - 0.42) / 2;
  for (const s of [-1, 1]) {
    const cu = rbox(cw - 0.04, 0.19, 0.84, sCush, 0.06);
    cu.position.set(s * (cw / 2), 0.36, -0.02);
    g.add(cu);
    const arm = rbox(0.24, 0.52, 0.96, sMat, 0.07);
    arm.position.set(s * (w / 2 - 0.12), 0.42, 0);
    g.add(arm);
  }
  const sBack = rbox(w, 0.56, 0.24, sMat, 0.08);
  sBack.position.set(0, 0.64, 0.36);
  const pil1 = rbox(0.38, 0.34, 0.16, toon('#E8B44C', {shade: 'soft', rim: 0.7}), 0.06);
  pil1.position.set(-w * 0.3, 0.59, 0.16);
  pil1.rotation.z = 0.14;
  const pil2 = rbox(0.38, 0.34, 0.16, toon('#D96B52', {shade: 'soft', rim: 0.7}), 0.06);
  pil2.position.set(w * 0.3, 0.59, 0.16);
  pil2.rotation.z = -0.14;
  g.add(sBase, sBack, pil1, pil2);
  return g;
}

export function buildChair(seatCol = '#4B6B7C', legCol = '#563922') {
  const g = new THREE.Group();
  const sm = toon(seatCol, {shade: 'soft', rim: 0.65});
  const lm = toon(legCol, {shade: 'crisp'});
  const seat = rbox(0.56, 0.09, 0.54, sm, 0.03);
  seat.position.y = 0.44;
  const back = rbox(0.56, 0.48, 0.09, sm, 0.03);
  back.position.set(0, 0.70, 0.23);
  for (const [x, z] of [[-0.22, -0.20], [0.22, -0.20], [-0.22, 0.20], [0.22, 0.20]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.42, 8), lm);
    leg.position.set(x, 0.21, z);
    g.add(leg);
  }
  g.add(seat, back);
  return g;
}

export function buildBoxRoom(w: number, h: number, d: number, wallCol: string, floorMap: THREE.Texture | null, floorCol: string, ceilCol = '#EDE3D2') {
  const g = new THREE.Group();
  const fl = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.12, d),
    floorMap ? toon('#ffffff', {map: floorMap, shade: 'soft', rim: 0}) : toon(floorCol, {shade: 'soft', rim: 0}),
  );
  fl.position.y = -0.04; // top y = 0.02
  fl.receiveShadow = true;
  fl.userData.noOutline = true;
  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(w + 0.4, d + 0.4),
    toon(ceilCol, {shade: 'soft', emissive: ceilCol, emissiveIntensity: 0.34}),
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = h;
  ceil.userData.noOutline = true;
  const wm = toon(wallCol, {shade: 'soft', rim: 0.12});
  const bw = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.24), wm);
  bw.position.set(0, h / 2, -d / 2);
  const swL = new THREE.Mesh(new THREE.BoxGeometry(0.24, h, d), wm);
  swL.position.set(-w / 2, h / 2, 0);
  const swR = new THREE.Mesh(new THREE.BoxGeometry(0.24, h, d), wm);
  swR.position.set(w / 2, h / 2, 0);
  const bb = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, 0.05), toon('#F4EFE4', {shade: 'crisp'}));
  bb.position.set(0, 0.09, -d / 2 + 0.14);
  for (const m of [bw, swL, swR, bb]) {
    m.receiveShadow = true;
    m.userData.noOutline = true;
    g.add(m);
  }
  g.add(fl, ceil);
  return {group: g, bw, fl};
}

/** Framed sunset/landscape wall poster so no interior wall ever feels bare. */
export function wallPoster(w: number, h: number, seed = 1) {
  const pals = [
    ['#F4A261', '#E76F51', '#264653', '#FDE4A6'],
    ['#4EA8DE', '#56CFE1', '#1D3557', '#FFE066'],
    ['#B5838D', '#E5989B', '#3D405B', '#F4F1DE'],
  ][seed % 3];
  const {tex} = canvasTexture(256, 320, ctx => {
    const g = ctx.createLinearGradient(0, 0, 0, 320);
    g.addColorStop(0, pals[0]);
    g.addColorStop(0.62, pals[1]);
    g.addColorStop(1, pals[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = pals[3];
    ctx.beginPath();
    ctx.arc(110 + (seed % 3) * 18, 120, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pals[2];
    ctx.beginPath();
    ctx.moveTo(0, 238);
    ctx.lineTo(86, 172);
    ctx.lineTo(174, 228);
    ctx.lineTo(256, 182);
    ctx.lineTo(256, 320);
    ctx.lineTo(0, 320);
    ctx.closePath();
    ctx.fill();
  });
  const g = new THREE.Group();
  const fr = rbox(w, h, 0.05, toon('#4E331E', {shade: 'crisp'}), 0.012);
  const cv = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.12, h - 0.12), toon('#ffffff', {map: tex, shade: 'soft'}));
  cv.position.z = 0.032;
  cv.userData.noOutline = true;
  g.add(fr, cv);
  return g;
}

/** Crisp retail/garage price tag plane ("$5", "$20", etc.). */
export function priceTag(price: string, bg = '#FFE066', fg = '#1C1E26', w = 0.24, h = 0.15) {
  return signPlane(w, h, price, {bg, fg, border: '#1C1E26', font: 76, radius: 10, emissive: 0.45});
}
