// Prop kit in the anime cel style. Builders return Groups positioned at y = 0.
// Characters and hero props get ink outlines; scenery (trees, rocks) is painted without.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {Biome, mix} from '../theme';
import {canvasTexture, glow, outline, prng, shadows, toon} from './toon';

export function place<T extends THREE.Object3D>(o: T, x: number, z: number, yaw = 0, y = 0): T {
  o.position.set(x, y, z);
  o.rotation.y = yaw;
  return o;
}

export function rbox(w: number, h: number, d: number, mat: THREE.Material, r = 0.06) {
  const rr = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
  return new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, rr), mat);
}

// ---------------------------------------------------------------- nature
function blob(radius: number, seed: number, colors: [string, string, string], detail = 3) {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  const r = prng(seed);
  const ph = [r() * 6, r() * 6, r() * 6];
  const col: number[] = [];
  const c0 = new THREE.Color(colors[0]);
  const c1 = new THREE.Color(colors[1]);
  const c2 = new THREE.Color(colors[2]);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = v.clone().normalize();
    const k = 1 + 0.09 * Math.sin(n.x * 5 + ph[0]) * Math.sin(n.y * 4 + ph[1]) + 0.06 * Math.sin(n.z * 7 + ph[2]);
    v.multiplyScalar(k);
    v.y *= 0.86;
    pos.setXYZ(i, v.x, v.y, v.z);
    const t = (n.y + 1) / 2;
    const c = t < 0.5 ? c0.clone().lerp(c1, t / 0.5) : c1.clone().lerp(c2, (t - 0.5) / 0.5);
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, toon('#ffffff', {shade: 'soft', vertexColors: true, rim: 0.7, low: 0.3}));
}

export function tree(b: Biome, h = 6, seed = 1, kind: 'broad' | 'tall' | 'pine' = 'broad') {
  const g = new THREE.Group();
  const r = prng(seed * 7 + 3);
  const trunkMat = toon(b.trunk, {shade: 'soft', rim: 0.5});
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.035, h * 0.06, h * 0.62, 10), trunkMat);
  trunk.position.y = h * 0.31;
  trunk.rotation.z = (r() - 0.5) * 0.1;
  g.add(trunk);
  if (kind === 'pine') {
    for (let i = 0; i < 4; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(h * (0.3 - i * 0.055), h * 0.36, 9), toon(i % 2 ? b.foliage[1] : b.foliage[0], {shade: 'soft', rim: 0.7, low: 0.3}));
      cone.position.y = h * (0.42 + i * 0.16);
      g.add(cone);
    }
  } else {
    const n = kind === 'tall' ? 4 : 6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r();
      const rad = h * (kind === 'tall' ? 0.17 : 0.2) * (0.8 + r() * 0.4);
      const m = blob(rad, seed * 13 + i, b.foliage);
      const spread = kind === 'tall' ? 0.12 : 0.2;
      m.position.set(Math.cos(a) * h * spread * r(), h * (kind === 'tall' ? 0.6 + i * 0.09 : 0.68 + r() * 0.18), Math.sin(a) * h * spread * r());
      g.add(m);
    }
    const crown = blob(h * 0.24, seed * 17, b.foliage);
    crown.position.y = h * (kind === 'tall' ? 0.95 : 0.82);
    g.add(crown);
  }
  return shadows(g, true, true);
}

export function bush(b: Biome, s = 0.8, seed = 2) {
  const g = new THREE.Group();
  const r = prng(seed);
  for (let i = 0; i < 3; i++) {
    const m = blob(s * (0.45 + r() * 0.25), seed * 5 + i, b.foliage, 2);
    m.position.set((i - 1) * s * 0.45, s * 0.35, (r() - 0.5) * s * 0.3);
    g.add(m);
  }
  return shadows(g, true, true);
}

export function rock(b: Biome, s = 0.6, seed = 3) {
  const geo = new THREE.IcosahedronGeometry(s, 1);
  const pos = geo.attributes.position;
  const r = prng(seed);
  for (let i = 0; i < pos.count; i++) {
    const k = 0.8 + r() * 0.35;
    pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) * k * 0.62, pos.getZ(i) * k);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, toon(b.rock, {shade: 'soft', rim: 0.6}));
  m.position.y = s * 0.2;
  return shadows(m, true, true);
}

// ---------------------------------------------------------------- built
export function fence(length = 8, color = '#E8DCC6', every = 1.6) {
  const g = new THREE.Group();
  const mat = toon(color, {shade: 'crisp', rim: 0.6});
  for (let x = -length / 2; x <= length / 2 + 1e-6; x += every) {
    const post = rbox(0.12, 1.1, 0.12, mat, 0.03);
    post.position.set(x, 0.55, 0);
    g.add(post);
  }
  for (const y of [0.45, 0.85]) {
    const rail = rbox(length, 0.09, 0.06, mat, 0.02);
    rail.position.y = y;
    g.add(rail);
  }
  return outline(shadows(g), 2.2);
}

export function house(w = 5, h = 3.2, d = 4.5, wall = '#F3EBDD', roof = '#C4553F') {
  const g = new THREE.Group();
  const walls = rbox(w, h, d, toon(wall, {shade: 'crisp', rim: 0.5}), 0.08);
  walls.position.y = h / 2;
  g.add(walls);
  const over = 0.35;
  const rh = w * 0.38;
  const tri = new THREE.Shape();
  tri.moveTo(-w / 2 - over, 0);
  tri.lineTo(w / 2 + over, 0);
  tri.lineTo(0, rh);
  tri.closePath();
  const rg = new THREE.ExtrudeGeometry(tri, {depth: d + over * 2, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2});
  rg.translate(0, 0, -(d + over * 2) / 2);
  const rm = new THREE.Mesh(rg, toon(roof, {shade: 'crisp', rim: 0.6}));
  rm.position.y = h - 0.04;
  g.add(rm);
  const winMat = toon('#9CC7E8', {shade: 'crisp', highlight: 0.3});
  for (const s of [-1, 1]) {
    const win = rbox(0.9, 0.9, 0.08, winMat, 0.04);
    win.position.set(s * w * 0.26, h * 0.6, d / 2 + 0.02);
    g.add(win);
  }
  const door = rbox(0.9, 1.7, 0.1, toon(mix(roof, '#000000', 0.25), {shade: 'crisp'}), 0.05);
  door.position.set(0, 0.85, d / 2 + 0.03);
  g.add(door);
  return outline(shadows(g), 2.4);
}

export function lampPost(h = 5.5, on = false, color = '#3B3F4E', light = '#FFD9A0') {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, h, 10), toon(color, {shade: 'crisp'}));
  pole.position.y = h / 2;
  const arm = rbox(1.0, 0.1, 0.12, toon(color, {shade: 'crisp'}), 0.03);
  arm.position.set(0.45, h - 0.05, 0);
  const head = rbox(0.6, 0.16, 0.3, toon(color, {shade: 'crisp'}), 0.05);
  head.position.set(0.85, h - 0.12, 0);
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.2), on ? glow(light, 4) : toon('#F2EEE4'));
  bulb.position.set(0.85, h - 0.22, 0);
  bulb.userData.noOutline = true;
  g.add(pole, arm, head, bulb);
  return outline(shadows(g), 2);
}

// ---------------------------------------------------------------- roads
export interface Highway {
  group: THREE.Group;
  width: number;
  /** x of lane i (0 = leftmost when looking down -z). */
  laneX: (i: number) => number;
  /** Grass mask rectangle [x0, z0, x1, z1]. */
  mask: [number, number, number, number];
}

/**
 * A straight highway along z (traffic drives toward -z). Lane lines are painted into a tiled
 * texture (no z-fighting), with a guardrail on the right and kerbs on both sides.
 */
export function highway(b: Biome, o: {lanes?: number; laneWidth?: number; length?: number; z0?: number; shoulder?: number} = {}): Highway {
  const lanes = o.lanes ?? 3;
  const lw = o.laneWidth ?? 3.6;
  const sh = o.shoulder ?? 1.4;
  const length = o.length ?? 1600;
  const z0 = o.z0 ?? 120;
  const W = lanes * lw + sh * 2;
  const g = new THREE.Group();
  const tile = 24; // metres of road per texture tile
  const pxm = 512 / W; // texture px per metre across
  const H = Math.round(tile * pxm);
  const r = prng(lanes * 101 + 7);
  const {tex} = canvasTexture(512, H, ctx => {
    ctx.fillStyle = b.road;
    ctx.fillRect(0, 0, 512, H);
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = r() > 0.5 ? mix(b.road, '#000000', 0.18) : mix(b.road, '#ffffff', 0.1);
      ctx.globalAlpha = 0.5;
      ctx.fillRect(r() * 512, r() * H, 1.5 + r() * 2.5, 1.5 + r() * 2.5);
    }
    ctx.globalAlpha = 1;
    // tyre-worn darker bands in each lane
    for (let i = 0; i < lanes; i++) {
      for (const off of [0.28, 0.72]) {
        ctx.fillStyle = 'rgba(0,0,0,0.09)';
        ctx.fillRect((sh + (i + off) * lw - 0.35) * pxm, 0, 0.7 * pxm, H);
      }
    }
    ctx.fillStyle = b.roadLine;
    const lineW = 0.15 * pxm;
    ctx.fillRect(sh * pxm - lineW, 0, lineW, H);
    ctx.fillRect((W - sh) * pxm, 0, lineW, H);
    for (let i = 1; i < lanes; i++) {
      const x = (sh + i * lw) * pxm - lineW / 2;
      for (const y0 of [0, 12]) ctx.fillRect(x, y0 * pxm, lineW, 4 * pxm);
    }
  });
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, length / tile);
  tex.anisotropy = 16;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(W, length), toon('#ffffff', {shade: 'soft', map: tex, rim: 0}));
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.02, z0 - length / 2);
  road.receiveShadow = true;
  road.userData.noOutline = true;
  g.add(road);
  const kerbMat = toon('#BDB8AE', {shade: 'soft', rim: 0.4});
  for (const s of [-1, 1]) {
    const k = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, length), kerbMat);
    k.position.set(s * (W / 2 + 0.15), 0.07, z0 - length / 2);
    k.receiveShadow = true;
    k.userData.noOutline = true;
    g.add(k);
  }
  // guardrail (right side): instanced posts + one long rail
  const postGeo = new THREE.BoxGeometry(0.12, 0.8, 0.12);
  const posts = new THREE.InstancedMesh(postGeo, toon('#8E949E', {shade: 'crisp'}), Math.floor(length / 4));
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < posts.count; i++) {
    m4.makeTranslation(W / 2 + 0.7, 0.4, z0 - i * 4);
    posts.setMatrixAt(i, m4);
  }
  posts.castShadow = true;
  posts.receiveShadow = true;
  g.add(posts);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, length), toon('#C9CED6', {shade: 'crisp', rim: 0.8, highlight: 0.25}));
  rail.position.set(W / 2 + 0.62, 0.66, z0 - length / 2);
  rail.castShadow = true;
  rail.userData.noOutline = true;
  g.add(rail);
  return {
    group: g,
    width: W,
    laneX: i => -W / 2 + sh + lw * (i + 0.5),
    mask: [-W / 2 - 1.1, z0 + 40, W / 2 + 1.3, z0 - length - 40],
  };
}

// Vehicles are Sculta models: see models.ts (car()).

// ---------------------------------------------------------------- signs
export interface SignBoard {
  text: string;
  sub?: string;
  /** Draw a down arrow (lane sign). */
  arrow?: boolean;
  width?: number;
  x?: number;
}

function signTexture(b: SignBoard, w: number, h: number, bg: string, fg: string) {
  return canvasTexture(Math.round(256 * (w / h)), 256, ctx => {
    const W = ctx.canvas.width;
    const H = 256;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(10, 10, W - 20, H - 20, 18);
    ctx.stroke();
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const big = b.sub ? 92 : 120;
    ctx.font = `800 ${big}px "Barlow Condensed"`;
    ctx.fillText(b.text.toUpperCase(), W / 2, b.arrow ? H * 0.36 : b.sub ? H * 0.38 : H * 0.52);
    if (b.sub) {
      ctx.font = `700 56px "Barlow Condensed"`;
      ctx.fillText(b.sub.toUpperCase(), W / 2, b.arrow ? H * 0.62 : H * 0.72);
    }
    if (b.arrow) {
      const y = b.sub ? H * 0.8 : H * 0.72;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 34, y - 26);
      ctx.lineTo(W / 2 + 34, y - 26);
      ctx.lineTo(W / 2, y + 22);
      ctx.closePath();
      ctx.fill();
    }
  });
}

/** Overhead highway gantry spanning `span` metres, with sign boards (green by default). */
export function gantry(span: number, boards: SignBoard[], o: {height?: number; bg?: string; fg?: string} = {}) {
  const g = new THREE.Group();
  const h = o.height ?? 6.4;
  const steel = toon('#9AA0AA', {shade: 'crisp', rim: 0.7});
  for (const s of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, h, 12), steel);
    post.position.set((s * span) / 2, h / 2, 0);
    g.add(post);
  }
  for (const y of [h - 0.15, h - 0.85]) {
    const beam = rbox(span + 0.4, 0.18, 0.22, steel, 0.04);
    beam.position.set(0, y, 0);
    g.add(beam);
  }
  const bg = o.bg ?? '#17744A';
  const fg = o.fg ?? '#F6F6F0';
  const updates: ((t: string, sub?: string) => void)[] = [];
  for (const b of boards) {
    const bw = b.width ?? 3;
    const bh = 1.7;
    const ct = signTexture(b, bw, bh, bg, fg);
    const mat = toon('#ffffff', {shade: 'crisp', map: ct.tex, rim: 0.4});
    const board = rbox(bw, bh, 0.12, mat, 0.05);
    board.position.set(b.x ?? 0, h - 0.5 - bh / 2 + 0.35, 0.2);
    g.add(board);
    updates.push((t, sub) => {
      const nt = signTexture({...b, text: t, sub: sub ?? b.sub}, bw, bh, bg, fg);
      mat.map = nt.tex;
      mat.needsUpdate = true;
    });
  }
  outline(g, 2.2);
  shadows(g, true, true);
  return {group: g, write: (i: number, t: string, sub?: string) => updates[i]?.(t, sub)};
}

/** Roadside sign on a pole: rect, diamond (warning) or round. */
export function roadSign(text: string, o: {sub?: string; shape?: 'rect' | 'diamond' | 'round'; bg?: string; fg?: string; size?: number; pole?: number} = {}) {
  const g = new THREE.Group();
  const size = o.size ?? 1.2;
  const pole = o.pole ?? 2.2;
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, pole + size * 0.5, 8), toon('#9AA0AA', {shade: 'crisp'}));
  p.position.y = (pole + size * 0.5) / 2;
  g.add(p);
  const shape = o.shape ?? 'rect';
  const bg = o.bg ?? (shape === 'diamond' ? '#F2C230' : '#F6F6F0');
  const fg = o.fg ?? '#1E1A2B';
  const w = shape === 'rect' ? size * 1.5 : size;
  const ct = signTexture({text, sub: o.sub}, w, size, bg, fg);
  let board: THREE.Mesh;
  if (shape === 'round') {
    board = new THREE.Mesh(new THREE.CylinderGeometry(size / 2, size / 2, 0.08, 32), toon('#ffffff', {shade: 'crisp', map: ct.tex}));
    board.rotation.x = Math.PI / 2;
  } else {
    board = rbox(w, size, 0.08, toon('#ffffff', {shade: 'crisp', map: ct.tex}), 0.06);
    if (shape === 'diamond') board.rotation.z = Math.PI / 4;
  }
  board.position.set(0, pole + size * 0.2, 0.06);
  g.add(board);
  outline(g, 2);
  shadows(g, true, true);
  return g;
}
