// The fleet for straw-boats: twenty river junks (Sculta 'boat-straw') tied in a line, each with
// two rows of straw dummies (Sculta 'prop-strawman', merged per material), and the arrow storm
// (Sculta 'prop-arrow', one instanced mesh) that the enemy pours into them.
//
// Everything is a function of STORY time, which the scene maps from video time per shot
// (`fleet.clock`): the hook replays part of the barrage, and the dawn shots read a time long
// after it. Story schedule (s):
//   < ARRIVE      the line glides west, bows first, toward its station opposite the camp
//   ARRIVE..TURN  stationary under fire: volleys fill the north side; the boats lean into it
//   TURN..+1.2    each boat swings round 180 deg (staggered); the full side now faces south
//   after         the second side fills; from DEPART the line sails east into the sunrise
//
// Boat-local axes (three.js): bow -z, starboard +x, deck y = BOAT.deck, waterline y = 0.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {model} from '@kit/world/models';
import {canvasTexture, outline, prng, shadows, toon} from '@kit/world/toon';
import {mix} from '@kit/theme';
import {World} from '@kit/world/env';
import {WATER_Y} from './river';

/** Mirrors models/boat.mjs BOAT (Sculta y along the boat = three.js -z). */
export const BOAT = {
  length: 13,
  deck: 0.68,
  canopy: {half: 1.08, rise: 1.5, z0: -3.3, z1: 4.6},
  straw: {x: 1.36, z0: 5.05, dz: -0.86, n: 11},
  drum: {z: -4.85, y: 1.38},
};
const STRAW_R = 0.19;

export const FLEET = {
  count: 20,
  hero: 10,
  spacing: 16,
  /** The line's z (centres of the boats) while under fire. */
  lineZ: -20,
  arrive: 24.0,
  turn: 29.7,
  turnDur: 1.15,
  depart: 100,
  /** Approach speed before ARRIVE and sailing speed after DEPART (m/s). */
  approach: 3.2,
  sail: 2.2,
};

/** Story times (s) when arrows punch through the hero boat's canopy cloth (A: starboard roof,
 *  before the turn; B: port roof, after it). The cabin shot keys its thunks to these. */
export const CLOTH_HITS = {
  a: [25.6, 26.2, 26.75, 27.2, 27.5, 27.82, 28.08, 28.36, 28.62, 28.9],
  b: [31.0, 31.4, 31.85, 32.3],
};

const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const smooth = (x: number, a: number, b: number) => THREE.MathUtils.smoothstep(x, a, b);

export interface BoatPose {
  x: number;
  z: number;
  yaw: number;
  roll: number;
  pitch: number;
  heave: number;
}

interface Arrow {
  boat: number;
  t0: number;
  t1: number;
  from: THREE.Vector3;
  apex: number;
  /** Stuck pose in boat-local coordinates (null for a miss that sinks). */
  local: THREE.Matrix4 | null;
  /** World landing point for misses. */
  water: THREE.Vector3 | null;
  /** Local hit point (for straw puffs). */
  hit: THREE.Vector3 | null;
  /** World point where the flight ends (filled after construction). */
  end: THREE.Vector3;
}

export interface Fleet {
  boats: {group: THREE.Group; inner: THREE.Group; straw: THREE.Group}[];
  /** Video time -> story time (set per shot). */
  clock: (t: number) => number;
  pose(i: number, s: number): BoatPose;
  /** A boat's local-to-world matrix at story time s. */
  matrix(i: number, s: number, out?: THREE.Matrix4): THREE.Matrix4;
  /** Boat-local point -> world at story time s. */
  w(i: number, local: THREE.Vector3Like, s: number): THREE.Vector3;
  /** Number of arrows stuck in the whole fleet by story time s (scaled to the legend's total). */
  count(s: number): number;
  ropes: THREE.Group;
  /** Show only boats near the hero (index window) to save draw calls in close shots. */
  window: [number, number];
  /** The first arrow to hit boat i's straw on a side (+1 starboard, -1 port) at or after story time s. */
  hitAfter(i: number, side: number, s: number): {t1: number; hit: THREE.Vector3; local: THREE.Matrix4} | null;
  update(t: number): void;
}

export function buildFleet(world: World): Fleet {
  const F = FLEET;
  // ---------------------------------------------------------------- materials
  const hullSkin = {
    hull: toon('#5B3E2C', {shade: 'crisp', rim: 0.6}),
    deck: toon('#B08A5C', {shade: 'soft', rim: 0.3}),
    trim: toon('#A3302A', {shade: 'crisp', rim: 0.7}),
    rail: toon('#7A2A22', {shade: 'crisp', rim: 0.7}),
    cloth: toon('#3D5A8C', {shade: 'soft', rim: 0.55, side: THREE.DoubleSide}),
    bamboo: toon('#C9A866', {shade: 'crisp', rim: 0.8}),
    drum: toon('#A8281F', {shade: 'crisp', rim: 0.9, highlight: 0.2}),
    skin: toon('#F1E3C2', {shade: 'crisp', rim: 0.6}),
    gold: toon('#E8B640', {shade: 'crisp', highlight: 0.4, rim: 1}),
    wood: toon('#6E4A32', {shade: 'crisp', rim: 0.7}),
  };
  const {tex: fibres} = canvasTexture(256, 256, ctx => {
    const fr = prng(303);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 150; i++) {
      const x = fr() * 256;
      const y0 = fr() * 256;
      const len = 40 + fr() * 140;
      const dark = fr() < 0.62;
      ctx.strokeStyle = dark ? `rgba(120,78,30,${0.22 + fr() * 0.3})` : `rgba(255,246,210,${0.35 + fr() * 0.4})`;
      ctx.lineWidth = 1.2 + fr() * 2.2;
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.quadraticCurveTo(x + (fr() - 0.5) * 10, y0 + len / 2, x + (fr() - 0.5) * 14, y0 + len);
      ctx.stroke();
      // wrap vertically so the texture tiles
      ctx.beginPath();
      ctx.moveTo(x, y0 - 256);
      ctx.quadraticCurveTo(x + (fr() - 0.5) * 10, y0 - 256 + len / 2, x + (fr() - 0.5) * 14, y0 - 256 + len);
      ctx.stroke();
    }
  });
  fibres.wrapS = fibres.wrapT = THREE.RepeatWrapping;
  const strawMat = toon('#D8B567', {shade: 'soft', rim: 0.8, low: 0.3, map: fibres});
  strawMat.name = 'straw';
  const tieMat = toon('#7E4E2E', {shade: 'crisp', rim: 0.6});
  tieMat.name = 'tie';
  const hatMat = toon('#A88A4C', {shade: 'soft', rim: 0.8, low: 0.28});
  hatMat.name = 'hat';

  // ---------------------------------------------------------------- straw rows (one merged mesh per material, shared)
  const sm = model('prop-strawman', {straw: strawMat, tie: tieMat, hat: hatMat}, {line: 2.4});
  sm.updateMatrixWorld(true);
  const parts: Record<string, THREE.BufferGeometry> = {};
  sm.traverse(o => {
    const m = o as THREE.Mesh;
    if (m.isMesh && !m.userData.isOutline) parts[(m.material as THREE.Material).name] = m.geometry.clone().applyMatrix4(m.matrixWorld);
  });
  if (parts.straw) {
    // cylindrical UVs round the dummy's own axis: fibres run up the body
    const g = parts.straw;
    const P = g.attributes.position as THREE.BufferAttribute;
    const uv = new Float32Array(P.count * 2);
    for (let k = 0; k < P.count; k++) {
      uv[k * 2] = (Math.atan2(P.getX(k), P.getZ(k)) / (Math.PI * 2) + 0.5) * 3;
      uv[k * 2 + 1] = P.getY(k) / 0.9;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }
  const rnd = prng(77);
  /** Each dummy: centre on the deck (local), outward normal x sign, scale. */
  const men: {pos: THREE.Vector3; side: number; s: number; m: THREE.Matrix4}[] = [];
  const S = BOAT.straw;
  for (const side of [1, -1])
    for (let k = 0; k < S.n; k++) {
      const s = 0.95 + rnd() * 0.1;
      const pos = V3(side * S.x, BOAT.deck, S.z0 + k * S.dz);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.07, side * Math.PI / 2 + (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.07));
      const m = new THREE.Matrix4().compose(pos, q, V3(s, s * (0.96 + rnd() * 0.08), s));
      men.push({pos, side, s, m});
    }
  const merged: Record<string, THREE.BufferGeometry> = {};
  for (const [name, g] of Object.entries(parts)) merged[name] = mergeGeometries(men.map(mm => g.clone().applyMatrix4(mm.m)));
  const strawMats: Record<string, THREE.Material> = {straw: strawMat, tie: tieMat, hat: hatMat};

  // ---------------------------------------------------------------- the wash at the waterline
  // foam: broken white dashes, dense at the inner edge (u runs along the ring, v outward)
  const {tex: foamTex} = canvasTexture(512, 64, ctx => {
    const fr = prng(919);
    ctx.clearRect(0, 0, 512, 64);
    for (let i = 0; i < 120; i++) {
      const x = fr() * 512;
      const v = Math.pow(fr(), 1.8);
      const w = 10 + fr() * 46;
      const h = 4 + (1 - v) * 10;
      ctx.fillStyle = `rgba(255,255,255,${(0.45 + fr() * 0.55) * (1 - v * 0.8)})`;
      ctx.beginPath();
      ctx.roundRect(x - w / 2, 4 + v * 50, w, h, h / 2);
      ctx.fill();
      if (x + w > 512) {
        ctx.beginPath();
        ctx.roundRect(x - 512 - w / 2, 4 + v * 50, w, h, h / 2);
        ctx.fill();
      }
    }
  });
  foamTex.wrapS = THREE.RepeatWrapping;
  const foamMat = new THREE.MeshBasicMaterial({map: foamTex, color: '#ffffff', transparent: true, depthWrite: false, fog: true, opacity: 0.6, side: THREE.DoubleSide});
  const wakeMat = foamMat.clone();
  const wakeTex = foamTex.clone();
  wakeTex.needsUpdate = true;
  wakeMat.map = wakeTex;
  const {tex: shadeTex} = canvasTexture(64, 256, ctx => {
    const g = ctx.createRadialGradient(32, 128, 4, 32, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.75)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 256);
  });
  const shadeMat = new THREE.MeshBasicMaterial({map: shadeTex, color: '#000000', transparent: true, depthWrite: false, fog: false, opacity: 0.32});
  // the waterline in plan: a boxy oval (bow at -z), from the hull stations of models/boat.mjs
  const ringGeo = (() => {
    const N = 120;
    const W = 1.6;
    const L = 6.45;
    const zc = 0.15;
    const pts: [number, number][] = [];
    for (let k = 0; k < N; k++) {
      const a = (k / N) * Math.PI * 2;
      const c = Math.cos(a);
      const sn = Math.sin(a);
      pts.push([Math.sign(c) * Math.pow(Math.abs(c), 2 / 3), Math.sign(sn) * Math.pow(Math.abs(sn), 2 / 3)]);
    }
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    let run = 0;
    for (let k = 0; k <= N; k++) {
      const [cx, cz] = pts[k % N];
      if (k > 0) {
        const [px, pz] = pts[k - 1];
        run += Math.hypot((cx - px) * W, (cz - pz) * L);
      }
      for (const [off, v] of [[0.02, 0], [0.42, 1]] as const) {
        pos.push(cx * (W + off), 0, zc + cz * (L + off));
        uv.push(run / 3.2, v);
      }
      if (k < N) {
        const a = k * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  })();
  // the bow wake: two strips spreading back from the bow at the Kelvin angle
  const wakeGeo = (() => {
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const ang = THREE.MathUtils.degToRad(19.5);
    const len = 18;
    let base = 0;
    for (const side of [-1, 1]) {
      const n = 16;
      for (let k = 0; k <= n; k++) {
        const u = k / n;
        const d = u * len;
        const cx = side * (0.75 + Math.sin(ang) * d);
        const cz = -6.1 + Math.cos(ang) * d;
        const w = 0.18 + u * 0.9;
        // across the strip, perpendicular to its direction
        const nx = Math.cos(ang) * side;
        const nz = -Math.sin(ang);
        pos.push(cx - nx * w * 0.5 * side, 0, cz - nz * w * 0.5 * side, cx + nx * w * 0.5 * side, 0, cz + nz * w * 0.5 * side);
        uv.push(d / 3.2, 0, d / 3.2, 1);
        if (k < n) {
          const a = base + k * 2;
          idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      }
      base += (n + 1) * 2;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    // alpha fade along the wake: vertex colours
    const col: number[] = [];
    for (let side = 0; side < 2; side++)
      for (let k = 0; k <= 16; k++) {
        const f = Math.pow(1 - k / 16, 1.4);
        col.push(f, f, f, f, f, f);
      }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    return g;
  })();
  wakeMat.vertexColors = true;
  wakeMat.blending = THREE.AdditiveBlending;

  // ---------------------------------------------------------------- the boats
  const boats: Fleet['boats'] = [];
  const washes: {group: THREE.Group; wake: THREE.Mesh}[] = [];
  for (let i = 0; i < F.count; i++) {
    const group = new THREE.Group();
    const inner = new THREE.Group();
    const hull = model('boat-straw', hullSkin, {line: 2.6});
    inner.add(hull);
    const straw = new THREE.Group();
    for (const [name, g] of Object.entries(merged)) straw.add(new THREE.Mesh(g, strawMats[name]));
    outline(straw, 2.4);
    shadows(straw, true, true);
    inner.add(straw);
    group.add(inner);
    // the wash lies flat on the water (it does not roll with the hull)
    const wash = new THREE.Group();
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 16.5).rotateX(-Math.PI / 2), shadeMat);
    shade.position.set(0, -0.004, 0.15);
    shade.renderOrder = 1;
    const ring = new THREE.Mesh(ringGeo, foamMat);
    ring.renderOrder = 2;
    const wake = new THREE.Mesh(wakeGeo, wakeMat);
    wake.renderOrder = 2;
    wash.add(shade, ring, wake);
    wash.traverse(o => {
      o.userData.noOutline = true;
      o.raycast = () => {};
    });
    group.add(wash);
    washes.push({group: wash, wake});
    world.root.add(group);
    boats.push({group, inner, straw});
  }

  // ---------------------------------------------------------------- poses
  const phase = (i: number, k: number) => ((i * 7919 + k * 104729) % 1000) / 159.2;
  const baseX = (i: number) => (i - F.hero) * F.spacing;
  /** Lean (rad, + = toward the north side) from the arrow load. */
  const lean = (i: number, s: number) => {
    const w = 1 - Math.min(1, Math.abs(i - F.hero) / 12) * 0.4;
    const a = smooth(s, F.arrive + 1.2, F.turn - 0.3) * 0.1 * w; // side A fills
    const b = smooth(s, F.turn + F.turnDur + 0.2, F.turn + F.turnDur + 2.4) * 0.1 * w; // side B balances it
    return {a, b};
  };
  const pose = (i: number, s: number): BoatPose => {
    // along-river position: glide in from the east, stop, and (after DEPART) sail east
    let x = baseX(i);
    if (s < F.arrive) {
      const d = F.arrive - s;
      // decelerate over the last 4 s: distance = v * (d - 2 + 2 * exp-ish) approximated smoothly
      x += F.approach * (d > 4 ? d - 2 : (d * d) / 8);
    }
    if (s > F.depart) {
      const d = s - F.depart;
      x += F.sail * (d > 3 ? d - 1.5 : (d * d) / 6);
    }
    const stag = Math.abs(i - F.hero) * 0.035 + (i % 3) * 0.05;
    const u = smooth(s, F.turn + stag, F.turn + stag + F.turnDur);
    const yaw = Math.PI / 2 - Math.PI * u; // bow west (-x) -> bow east (+x)
    const {a, b} = lean(i, s);
    // the load sits on the boat's own sides whatever its heading: side A (starboard, +x) fills
    // first and pulls that side down (negative roll about the bow axis), side B evens it out
    const load = -(a - b);
    const t = s;
    return {
      x,
      z: F.lineZ + Math.sin(i * 1.7) * 0.6,
      yaw,
      roll: load + 0.012 * Math.sin(t * 1.25 + phase(i, 1)) + 0.006 * Math.sin(t * 2.1 + phase(i, 2)),
      pitch: 0.008 * Math.sin(t * 1.05 + phase(i, 3)) + 0.004 * Math.sin(t * 1.9 + phase(i, 4)),
      heave: 0.035 * Math.sin(t * 1.6 + phase(i, 5)),
    };
  };
  const tmpG = new THREE.Object3D();
  const tmpI = new THREE.Object3D();
  tmpG.add(tmpI);
  const matrix = (i: number, s: number, out = new THREE.Matrix4()) => {
    const p = pose(i, s);
    tmpG.position.set(p.x, WATER_Y + p.heave, p.z);
    tmpG.rotation.set(0, p.yaw, 0);
    tmpI.rotation.set(p.pitch, 0, p.roll, 'YXZ');
    tmpG.updateMatrixWorld(true);
    return out.copy(tmpI.matrixWorld);
  };
  const w = (i: number, local: THREE.Vector3Like, s: number) => V3(local.x, local.y, local.z).applyMatrix4(matrix(i, s));

  // ---------------------------------------------------------------- the arrow storm
  const arrows: Arrow[] = [];
  const ar = prng(4242);
  const volleyA: number[] = [];
  for (let t = 24.25; t < F.turn - 1.45; t += 0.5 + ar() * 0.12) volleyA.push(t);
  const volleyB: number[] = [];
  for (let t = F.turn + 0.05; t < F.turn + 1.0; t += 0.32) volleyB.push(t);
  const perBoat = (i: number) => {
    const d = Math.abs(i - F.hero);
    return d === 0 ? 520 : d === 1 ? 300 : d <= 3 ? 170 : 55;
  };
  const up = V3(0, 1, 0);
  // the hit side's dummies (local), by side sign: +1 starboard (side A), -1 port (side B)
  const sideMen = (side: number) => men.filter(m => m.side === side);
  const makeArrow = (i: number, side: number, t0: number, miss: boolean) => {
    const flight = 1.28 + ar() * 0.22;
    const t1 = t0 + flight;
    const bx = baseX(i);
    const from = V3(bx + (ar() - 0.5) * 50, 3.9 + ar() * 0.6, -95.5 - ar() * 1.2);
    const apex = 7 + ar() * 5;
    if (miss) {
      const water = V3(bx + (ar() - 0.5) * 16, WATER_Y, F.lineZ - 3 - ar() * 10);
      arrows.push({boat: i, t0, t1, from, apex, local: null, water, hit: null, end: water});
      return;
    }
    // hit point: a dummy on the side facing the camp, on its body or head
    const mm = sideMen(side)[Math.floor(ar() * S.n)];
    const h = ar();
    const y = h < 0.82 ? BOAT.deck + 0.12 + h * 1.0 : BOAT.deck + 1.08 + ar() * 0.2;
    const r = (y > BOAT.deck + 1.05 ? 0.15 : STRAW_R) * mm.s;
    const along = (ar() - 0.5) * (y > BOAT.deck + 0.82 && y < BOAT.deck + 0.95 ? 0.7 : 0.26);
    const a = (ar() - 0.5) * 1.3; // angle around the body, facing out
    const hit = V3(mm.pos.x + side * Math.cos(a) * r, y, mm.pos.z + along + Math.sin(a) * r * 0.6);
    // incoming direction in local space at t1: from the launch point along the arc's end tangent
    const M = matrix(i, t1);
    const end = hit.clone().applyMatrix4(M);
    const dir = end.clone().sub(from).addScaledVector(up, -4 * apex).normalize();
    const inv = new THREE.Matrix4().copy(M).invert();
    const dl = dir.clone().transformDirection(inv);
    // wobble the stuck angle a little, bury the tip ~0.16 m
    dl.x += (ar() - 0.5) * 0.25;
    dl.y += (ar() - 0.5) * 0.2;
    dl.z += (ar() - 0.5) * 0.25;
    dl.normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, -1), dl);
    const tip = hit.clone().addScaledVector(dl, 0.16);
    const centre = tip.clone().addScaledVector(dl, -0.47); // the model's tip is 0.47 ahead of its origin
    arrows.push({boat: i, t0, t1, from, apex, local: new THREE.Matrix4().compose(centre, q, V3(1, 1, 1)), water: null, hit, end: centre});
  };
  for (let i = 0; i < F.count; i++) {
    const n = perBoat(i);
    // (end points are filled in below, once every arrow exists)
    for (let k = 0; k < n; k++) {
      const vA = volleyA[Math.floor(ar() * volleyA.length)] + ar() * 0.22;
      makeArrow(i, 1, vA, ar() < 0.08);
      const vB = volleyB[Math.floor(ar() * volleyB.length)] + ar() * 0.22;
      makeArrow(i, -1, vB, ar() < 0.08);
    }
  }
  // the hero boat's canopy: arrows that clear the dummies' heads and punch through the roof
  // cloth, their tips poking into the cabin (story hit times; side A before the turn, B after)
  const clothHit = (side: number, t1: number) => {
    const flight = 1.3 + ar() * 0.15;
    const t0 = t1 - flight;
    const i = F.hero;
    const from = V3(baseX(i) + (ar() - 0.5) * 30, 4.1 + ar() * 0.4, -95.5 - ar());
    const apex = 7 + ar() * 4;
    const ang = 0.86 + ar() * 0.38;
    const C = BOAT.canopy;
    const hit = V3(side * C.half * Math.pow(Math.cos(ang), 2 / 2.6), BOAT.deck - 0.02 + C.rise * Math.pow(Math.sin(ang), 2 / 2.6), C.z0 + 0.5 + ar() * (C.z1 - C.z0 - 1.0));
    const M = matrix(i, t1);
    const endW = hit.clone().applyMatrix4(M);
    const dir = endW.clone().sub(from).addScaledVector(up, -4 * apex).normalize();
    const dl = dir.clone().transformDirection(new THREE.Matrix4().copy(M).invert());
    dl.x += (ar() - 0.5) * 0.12;
    dl.z += (ar() - 0.5) * 0.2;
    dl.normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, -1), dl);
    const tip = hit.clone().addScaledVector(dl, 0.27);
    const centre = tip.clone().addScaledVector(dl, -0.47);
    arrows.push({boat: i, t0, t1, from, apex, local: new THREE.Matrix4().compose(centre, q, V3(1, 1, 1)), water: null, hit: null, end: centre});
  };
  for (const t1 of CLOTH_HITS.a) clothHit(1, t1);
  for (const t1 of CLOTH_HITS.b) clothHit(-1, t1);

  // where each flight ends: the buried tip of a hit (world, at its hit time) or the water
  for (const a of arrows) a.end = a.local ? V3(0, 0, -0.47).applyMatrix4(a.local).applyMatrix4(matrix(a.boat, a.t1)) : a.water!.clone();
  // the legend's total: over 100,000 arrows across the line by the end
  const tHits = arrows.filter(a => a.local).map(a => a.t1).sort((a, b) => a - b);
  const count = (s: number) => {
    let lo = 0;
    let hi = tHits.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (tHits[mid] <= s) lo = mid + 1;
      else hi = mid;
    }
    return Math.round((lo / tHits.length) * 104000);
  };

  // instanced arrows: shaft, head and fletches from the Sculta model
  const shaftMat = toon('#5E4430', {shade: 'crisp', rim: 1.1});
  shaftMat.name = 'shaft';
  const headMat = toon('#3C3C46', {shade: 'crisp', rim: 1, highlight: 0.3});
  headMat.name = 'head';
  const fletchMat = toon('#F3EEE2', {shade: 'crisp', rim: 0.8, side: THREE.DoubleSide});
  fletchMat.name = 'fletch';
  const am = model('prop-arrow', {shaft: shaftMat, head: headMat, fletch: fletchMat}, {line: 0});
  am.updateMatrixWorld(true);
  const ageo: THREE.BufferGeometry[] = [];
  const amats: THREE.Material[] = [];
  am.traverse(o => {
    const m = o as THREE.Mesh;
    if (m.isMesh && !m.userData.isOutline) {
      const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      ageo.push(g);
      amats.push(m.material as THREE.Material);
    }
  });
  const arrowMesh = new THREE.InstancedMesh(mergeGeometries(ageo, true), amats, arrows.length);
  arrowMesh.frustumCulled = false;
  arrowMesh.castShadow = true;
  arrowMesh.userData.noOutline = true;
  world.root.add(arrowMesh);

  // splash rings for misses, straw puffs for hits near the hero
  const ringMat = new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: true});
  const misses = arrows.filter(a => a.water);
  const rings = new THREE.InstancedMesh(new THREE.RingGeometry(0.88, 1, 40).rotateX(-Math.PI / 2), ringMat, misses.length);
  rings.frustumCulled = false;
  rings.userData.noOutline = true;
  rings.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(misses.length * 3), 3);
  world.root.add(rings);
  const puffArrows = arrows.filter(a => a.hit && Math.abs(a.boat - F.hero) <= 1);
  const PUFF = 4;
  const bitGeo = new THREE.PlaneGeometry(0.05, 0.016);
  const bits = new THREE.InstancedMesh(bitGeo, toon('#E8CB82', {shade: 'soft', rim: 0.6, side: THREE.DoubleSide}), puffArrows.length * PUFF);
  bits.frustumCulled = false;
  bits.userData.noOutline = true;
  world.root.add(bits);

  // ---------------------------------------------------------------- ropes between neighbours
  const ropes = new THREE.Group();
  const ropeMat = toon('#9A7A50', {shade: 'crisp', rim: 0.6});
  const ropeMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < F.count - 1; i++) {
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(V3(0, 0, 0), V3(1, 0, 0)), 12, 0.035, 6), ropeMat);
    m.userData.liveGeometry = true;
    ropes.add(m);
    ropeMeshes.push(m);
  }
  world.root.add(ropes);
  const postFwd = V3(0, 1.2, -5.95);
  const postAft = V3(0, 1.25, 5.95);

  const fleet: Fleet = {
    boats,
    clock: t => t,
    pose,
    matrix,
    w,
    count,
    ropes,
    window: [0, F.count - 1],
    hitAfter(i, side, s0) {
      let best: Arrow | null = null;
      for (const a of arrows) if (a.boat === i && a.hit && Math.sign(a.hit.x) === side && a.t1 >= s0 && (!best || a.t1 < best.t1)) best = a;
      return best ? {t1: best.t1, hit: best.hit!.clone(), local: best.local!.clone()} : null;
    },
    update(t) {
      const s = fleet.clock(t);
      const [w0, w1] = fleet.window;
      const mats: THREE.Matrix4[] = [];
      for (let i = 0; i < F.count; i++) {
        const b = boats[i];
        const p = pose(i, s);
        b.group.visible = i >= w0 && i <= w1;
        b.group.position.set(p.x, WATER_Y + p.heave, p.z);
        b.group.rotation.set(0, p.yaw, 0);
        b.inner.rotation.set(p.pitch, 0, p.roll, 'YXZ');
        const wsh = washes[i];
        wsh.group.position.y = -p.heave + 0.012;
        const v = Math.abs(pose(i, s + 0.05).x - pose(i, s - 0.05).x) / 0.1;
        wsh.wake.visible = v > 0.05;
        wsh.wake.scale.set(1, 1, 0.5 + 0.5 * Math.min(1, v / F.approach));
        b.group.updateMatrixWorld(true);
        mats.push(b.inner.matrixWorld);
      }
      {
        const sk = world.sky0;
        foamMat.color.set(mix(sk.haze, '#ffffff', 0.55));
        foamMat.opacity = 0.62;
        foamTex.offset.x = -t * 0.12;
        wakeMat.color.set(mix(sk.haze, '#ffffff', 0.4)).multiplyScalar(0.7);
        wakeTex.offset.x = -t * 0.45;
        shadeMat.opacity = 0.3;
      }
      // arrows
      const m4 = new THREE.Matrix4();
      const zero = new THREE.Matrix4().makeScale(0, 0, 0);
      const q = new THREE.Quaternion();
      const pos = new THREE.Vector3();
      const dir = new THREE.Vector3();
      const sc = new THREE.Vector3();
      arrows.forEach((a, k) => {
        if (s < a.t0 || (a.boat < w0 - 1 || a.boat > w1 + 1)) {
          arrowMesh.setMatrixAt(k, zero);
          return;
        }
        if (s < a.t1) {
          const u = (s - a.t0) / (a.t1 - a.t0);
          const end = a.end;
          pos.copy(a.from).lerp(end, u).addScaledVector(up, a.apex * 4 * u * (1 - u));
          dir.copy(end).sub(a.from).addScaledVector(up, a.apex * 4 * (1 - 2 * u));
          const speed = dir.length() / (a.t1 - a.t0);
          dir.normalize();
          q.setFromUnitVectors(V3(0, 0, -1), dir);
          sc.set(1, 1, 1 + Math.min(1.2, speed / 30 / 0.93) * 0.55);
          m4.compose(pos.addScaledVector(dir, -0.47), q, sc);
          arrowMesh.setMatrixAt(k, m4);
          return;
        }
        if (!a.local) {
          arrowMesh.setMatrixAt(k, zero);
          return;
        }
        m4.multiplyMatrices(mats[a.boat], a.local);
        arrowMesh.setMatrixAt(k, m4);
      });
      arrowMesh.instanceMatrix.needsUpdate = true;
      // splash rings (0.7 s)
      misses.forEach((a, k) => {
        const age = s - a.t1;
        if (age < 0 || age > 0.75 || a.boat < w0 || a.boat > w1) {
          rings.setMatrixAt(k, zero);
          return;
        }
        const r = 0.12 + age * 1.5;
        m4.compose(V3(a.water!.x, WATER_Y + 0.02, a.water!.z), q.identity(), V3(r, 1, r));
        rings.setMatrixAt(k, m4);
        const f = (1 - age / 0.75) * 0.5;
        rings.setColorAt(k, new THREE.Color(f, f, f));
      });
      rings.instanceMatrix.needsUpdate = true;
      if (rings.instanceColor) rings.instanceColor.needsUpdate = true;
      // straw bits burst from each hit near the hero (0.5 s, ballistic, spinning)
      puffArrows.forEach((a, k) => {
        const age = s - a.t1;
        for (let j = 0; j < PUFF; j++) {
          const idx = k * PUFF + j;
          if (age < 0 || age > 0.5) {
            bits.setMatrixAt(idx, zero);
            continue;
          }
          const sd = (k * 13 + j * 7) % 17;
          const out = V3(Math.sign(a.hit!.x) * (0.8 + (sd % 5) * 0.3), 0.6 + (sd % 4) * 0.4, (sd % 7) / 3 - 1).normalize();
          const p = a.hit!.clone().addScaledVector(out, age * (1.6 + (sd % 3) * 0.5));
          p.y -= 4.9 * age * age;
          q.setFromEuler(new THREE.Euler(age * 14 + sd, age * 9 + j, sd));
          const k2 = 1 - age / 0.5;
          m4.compose(p, q, V3(k2, k2, k2));
          m4.premultiply(mats[a.boat]);
          bits.setMatrixAt(idx, m4);
        }
      });
      bits.instanceMatrix.needsUpdate = true;
      // ropes: a sagging line from each boat's aft post to the next boat's fore post
      const turning = s > F.turn - 0.05 && s < F.turn + F.turnDur + 0.9;
      ropes.visible = !turning;
      if (!turning)
        for (let i = 0; i < F.count - 1; i++) {
          const rm = ropeMeshes[i];
          rm.visible = i >= w0 && i < w1;
          if (!rm.visible) continue;
          // before the turn bows point west: boat i's aft post faces boat i+1
          const after = s > F.turn;
          const a0 = (after ? postFwd : postAft).clone().applyMatrix4(mats[i]);
          const b0 = (after ? postAft : postFwd).clone().applyMatrix4(mats[i + 1]);
          const mid = a0.clone().lerp(b0, 0.5);
          mid.y -= 0.35 + 0.05 * Math.sin(s * 1.3 + i);
          const curve = new THREE.QuadraticBezierCurve3(a0, mid, b0);
          rm.geometry.dispose();
          rm.geometry = new THREE.TubeGeometry(curve, 12, 0.035, 6);
        }
    },
  };
  return fleet;
}
