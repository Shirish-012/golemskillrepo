// The airport for long-walk: a glass pier (concourse) with eight gates, the baggage hall with four
// carousels at its east end, the apron with jet bridges and parked airliners, the baggage make-up
// area behind the hall, and the duty manager's office on a mezzanine in the hall's north-west
// corner (its window is the hall's north curtain wall, looking over the apron into the low sun).
//
// World: metres, y up, x east, z south. The apron and the sun are north (-z). The pier runs west
// from the hall (x 0) to AIR.pier.x0; gates sit in pairs along it (odd north, even south).
// The hall spans x 0..66. route(1, 0) (gate 1 -> carousel 1) is the "one minute" walk and
// route(8, 3) (the far gate -> the farthest carousel) is about six times as long.
//
//   AIRFIELD          the biome (dry golden grass round the airfield, blue haze hills)
//   buildAirport()    the set; returns handles for shots (roof to hide for diagrams, carousels,
//                     gates, planes, office props, the clock) and update(t)
//   route(gate, car)  a walking route on the floor (door -> carousel), smoothed
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Biome, FONTS} from '@kit/theme';
import {World} from '@kit/world/env';
import {model} from '@kit/world/models';
import {canvasTexture, glow, outline, prng, shadows, toon} from '@kit/world/toon';
import {Carousel} from './carousel';
import {pathLength, smoothPath} from './cast';

export const AIRFIELD: Biome = {
  name: 'airfield',
  ground: '#9AA062', ground2: '#8A9356',
  grass: ['#5E6B38', '#A5A85A', '#E6D88E'], grassHeight: [0.25, 0.55],
  foliage: ['#4A5E3E', '#6E8A52', '#A8C27C'], trunk: '#5A4434', rock: '#9A948A',
  hills: '#7D8FA6', road: '#8A8C94', roadLine: '#F2EBDD', flowers: ['#F2E9D0', '#E8D27A'],
};

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const AIR = {
  pier: {x0: -160, x1: 0, hw: 12, eave: 6.4, crown: 9.0},
  hall: {x0: 0, x1: 66, z0: -26, z1: 24, h: 10.5, wall: 3.4},
  /** Gate pairs (x); odd gates north (z -hw), even south (z +hw). */
  gateX: [-12, -55, -98, -141],
  carousels: [14.5, 28.5, 42.5, 56.5],
  carZ: -16.8,
  /** Duty office on the mezzanine (NW corner of the hall). */
  office: {x0: 1.2, x1: 9.8, z0: -25.8, z1: -19.4, floor: 6.2, ceil: 9.3},
  sunAzim: -32,
  /** The hall's wall clock (hangs beside carousel 1's sign). */
  clock: V(18.2, 2.6, -9.4),
};

/** South apex of a carousel's belt (z). */
export const carSouth = () => AIR.carZ + 3.5 + 2.7;

/** A walking route from gate `gate` (1..8) to beside carousel `car` (0..3), on the floor. */
export function route(gate: number, car: number, o: {lane?: number; spot?: THREE.Vector3} = {}) {
  const gx = AIR.gateX[Math.floor((gate - 1) / 2)];
  const s = gate % 2 === 1 ? -1 : 1;
  const wz = s * AIR.pier.hw;
  const walk = s * 2.4 + (o.lane ?? 0);
  const cx = AIR.carousels[car];
  const end = o.spot ?? V(cx - 1.7, 0, carSouth() + 1.7);
  const pts = [V(gx, 0, wz - s * 0.4), V(gx, 0, wz - s * 2.6), V(gx + 3, 0, walk), V(-1, 0, walk), V(end.x - 2.6, 0, end.z + 2.6), end];
  return smoothPath(pts, 2.6, 8);
}

export interface Gate {
  n: number;
  x: number;
  /** -1 north, +1 south. */
  side: number;
  /** The door in the pier wall (floor point). */
  door: THREE.Vector3;
  /** Plane stand: origin and yaw of a parked airliner, and its L1 door (world). */
  stand: {x: number; z: number; yaw: number};
  planeDoor: THREE.Vector3;
  bridge: THREE.Group;
}

// ------------------------------------------------------------------ shared materials
function mats(accent: string) {
  return {
    wall: toon('#E8E2D6', {shade: 'soft', rim: 0.2}),
    wallWarm: toon('#D9CFC0', {shade: 'soft', rim: 0.2}),
    white: toon('#F3F0EA', {shade: 'crisp', rim: 0.5}),
    frame: toon('#3D4252', {shade: 'crisp', rim: 0.6}),
    fin: toon('#E9E4DA', {shade: 'crisp', rim: 0.7}),
    steel: toon('#B9C0CC', {shade: 'crisp', highlight: 0.25, rim: 0.8}),
    dark: toon('#2C3040', {shade: 'crisp'}),
    seat: toon('#3F6E8C', {shade: 'crisp', rim: 0.6}),
    seatFrame: toon('#8D95A6', {shade: 'crisp'}),
    roof: toon('#EDE8DF', {shade: 'soft', rim: 0.2, side: THREE.DoubleSide, emissive: '#8C7E70', emissiveIntensity: 1}),
    rib: toon('#F6F3EE', {shade: 'crisp', rim: 0.3, emissive: '#7A6E62', emissiveIntensity: 1}),
    ceiling: toon('#ECE6DC', {shade: 'soft', rim: 0.2, emissive: '#8C7E70', emissiveIntensity: 1}),
    glass: new THREE.MeshBasicMaterial({color: '#BFD3E6', transparent: true, opacity: 0.14, depthWrite: false}),
    bridge: toon('#D5D9E1', {shade: 'crisp', rim: 0.6}),
    bridgeBand: toon('#4E5466', {shade: 'crisp'}),
    accent: toon(accent, {shade: 'crisp', rim: 0.5}),
    desk: toon('#7F8E9C', {shade: 'crisp', rim: 0.5}),
  };
}

type Part = {g: THREE.BufferGeometry; m: THREE.Matrix4};
/** Merge many (geometry, matrix) pairs into one mesh. */
function merged(parts: Part[], mat: THREE.Material) {
  const gs = parts.map(({g, m}) => {
    const c = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(m);
    c.deleteAttribute('uv');
    return c;
  });
  return new THREE.Mesh(mergeGeometries(gs, false)!, mat);
}
const M = (x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1));

/** A sign texture: dark panel, then whatever `draw` paints. */
function signTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  return canvasTexture(w, h, ctx => {
    ctx.fillStyle = '#232634';
    ctx.fillRect(0, 0, w, h);
    draw(ctx);
  }).tex;
}

/** A box sign with a face on +z and another on -z. */
function boxSign(w: number, h: number, front: THREE.Texture, back: THREE.Texture, depth = 0.14) {
  const side = toon('#2C3040', {shade: 'crisp'});
  const f = toon('#ffffff', {map: front, shade: 'crisp', rim: 0.15});
  const b = toon('#ffffff', {map: back, shade: 'crisp', rim: 0.15});
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, depth), [side, side, side, side, f, b]);
}

/** Make a mesh a see-through pane: no outline, no shadow, no glare raycast. */
function pane<T extends THREE.Mesh>(m: T): T {
  m.userData.noOutline = true;
  m.castShadow = false;
  m.raycast = () => {};
  return m;
}

// ------------------------------------------------------------------ textures
function terrazzoTexture() {
  const r = prng(77);
  const W = 512;
  const {tex} = canvasTexture(W, W, ctx => {
    ctx.fillStyle = '#E7DFD1';
    ctx.fillRect(0, 0, W, W);
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = ['#D3C8B6', '#F4EEE3', '#C9BBA6', '#DCD3C4'][Math.floor(r() * 4)];
      ctx.globalAlpha = 0.5;
      ctx.fillRect(r() * W, r() * W, 1 + r() * 3, 1 + r() * 3);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#CDBFAA';
    for (const p of [0, W / 2]) {
      ctx.fillRect(p, 0, 3, W);
      ctx.fillRect(0, p, W, 3);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function concreteTexture() {
  const r = prng(31);
  const W = 512;
  const {tex} = canvasTexture(W, W, ctx => {
    ctx.fillStyle = '#B9B5AC';
    ctx.fillRect(0, 0, W, W);
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = r() > 0.5 ? '#AEA99F' : '#C4C0B7';
      ctx.globalAlpha = 0.45;
      ctx.fillRect(r() * W, r() * W, 2 + r() * 5, 2 + r() * 5);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#9C978D';
    ctx.fillRect(0, 0, W, 3);
    ctx.fillRect(0, 0, 3, W);
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function carpetTexture() {
  const r = prng(5);
  const W = 256;
  const {tex} = canvasTexture(W, W, ctx => {
    ctx.fillStyle = '#5E7A8C';
    ctx.fillRect(0, 0, W, W);
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle = r() > 0.5 ? '#557083' : '#698597';
      ctx.fillRect(r() * W, r() * W, 2, 2);
    }
    ctx.strokeStyle = '#6E8A9C';
    ctx.lineWidth = 3;
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.moveTo(0, k * 64 + 32);
      ctx.lineTo(W, k * 64 + 32);
      ctx.stroke();
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** A floor: a plane at height y, textured in world units (one texture tile per `tile` m). */
export function slab(x0: number, x1: number, z0: number, z1: number, y: number, tex: THREE.Texture, tile: number, color = '#ffffff') {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (x1 - x0)) / tile, (uv.getY(i) * (z1 - z0)) / tile);
  const t = tex.clone();
  t.needsUpdate = true;
  const m = new THREE.Mesh(g, toon(color, {map: t, shade: 'soft', rim: 0}));
  m.rotation.x = -Math.PI / 2;
  m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  m.receiveShadow = true;
  m.userData.noOutline = true;
  m.userData.floor = true;
  return m;
}

// ------------------------------------------------------------------ the airport
export function buildAirport(world: World, accent: string) {
  const A = AIR;
  const H = A.hall;
  const m = mats(accent);
  const root = new THREE.Group();
  world.root.add(root);
  /** Static set (outlined and shadowed in one pass at the end). */
  const set = new THREE.Group();
  root.add(set);
  /** What disappears in a cutaway diagram (roofs, ceilings, hanging signs). */
  const roof: THREE.Object3D[] = [];
  const terr = terrazzoTexture();

  // ---- apron, taxiways and paint; the airfield round them is grass (the landside south of the
  // hall is paved in dressing.ts). Grass masks 0-1 are the apron, 2-3 belong to the landside.
  const conc = concreteTexture();
  const paved = (x0: number, x1: number, z0: number, z1: number) => {
    const s = slab(x0, x1, z0, z1, 0.015, conc, 6);
    const am = s.material as THREE.Material;
    am.polygonOffset = true;
    am.polygonOffsetFactor = -1;
    am.polygonOffsetUnits = -2;
    set.add(s);
  };
  paved(-200, 92, -86, 24);
  paved(-200, 8, 24, 86);
  for (const x of [-120, 50]) paved(x - 12, x + 12, -282, -86);
  world.grass?.mask(0, -200, -86, 92, 24);
  world.grass?.mask(1, -200, 24, 8, 86);
  const paint = (pts: [number, number][], w: number, color: string, y = 0.03) => {
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / l;
      const nz = (b[0] - a[0]) / l;
      pos.push(pts[i][0] + nx * w * 0.5, y, pts[i][1] + nz * w * 0.5, pts[i][0] - nx * w * 0.5, y, pts[i][1] - nz * w * 0.5);
      if (i < pts.length - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, toon(color, {shade: 'soft', rim: 0, side: THREE.DoubleSide}));
    mesh.receiveShadow = true;
    mesh.userData.noOutline = true;
    mesh.userData.floor = true;
    set.add(mesh);
    return mesh;
  };
  const YELLOW = '#E9C64A';
  // taxilanes behind the stands, joined round the pier's west end, and out to the runway
  const lane: [number, number][] = [[85, -64]];
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * (Math.PI / 2);
    lane.push([-150 - Math.sin(a) * 28, -36 - Math.cos(a) * 28]);
  }
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * (Math.PI / 2);
    lane.push([-178 + (1 - Math.cos(a)) * 28, 36 + Math.sin(a) * 28]);
  }
  lane.push([7, 64]);
  paint(lane, 0.32, YELLOW);
  for (const x of [-120, 50]) paint([[x, -64], [x, -280]], 0.32, YELLOW);
  for (const gx of A.gateX)
    for (const s of [-1, 1]) {
      // lead-in: a quarter arc off the taxilane into the stand, then straight to the stop bar
      const xs = s < 0 ? gx - 4.5 : gx + 4.5;
      const pts: [number, number][] = [];
      for (let i = 0; i <= 16; i++) {
        const a = (i / 16) * (Math.PI / 2);
        pts.push([xs + 14 - Math.sin(a) * 14, s * (50 + Math.cos(a) * 14)]);
      }
      pts.push([xs, s * 20]);
      paint(pts, 0.3, YELLOW);
      paint([[xs - 1.6, s * 19.4], [xs + 1.6, s * 19.4]], 0.4, '#F4F1EA');
    }

  // ---- floors: terrazzo through the pier and the hall, carpet in the holdrooms
  set.add(slab(A.pier.x0, H.x1, -A.pier.hw, A.pier.hw, 0.02, terr, 3.2));
  set.add(slab(H.x0, H.x1, H.z0, -A.pier.hw, 0.02, terr, 3.2));
  set.add(slab(H.x0, H.x1, A.pier.hw, H.z1, 0.02, terr, 3.2));
  const carpet = carpetTexture();
  for (const gx of A.gateX)
    for (const s of [-1, 1]) set.add(slab(gx - 11, gx + 11, s < 0 ? -A.pier.hw + 0.3 : 5.6, s < 0 ? -5.6 : A.pier.hw - 0.3, 0.028, carpet, 2.4));

  // ---- pier walls: glass between mullions, transoms, sun-shade fins outside the north wall
  const pierLen = A.pier.x1 - A.pier.x0;
  const pierMid = (A.pier.x0 + A.pier.x1) / 2;
  const mull: Part[] = [];
  const fins: Part[] = [];
  const mullG = new THREE.BoxGeometry(0.1, A.pier.eave, 0.16);
  const finG = new THREE.BoxGeometry(0.12, A.pier.eave - 0.4, 1.15);
  const doorHalf = 1.3;
  const nearDoor = (x: number) => A.gateX.some(g => Math.abs(x - g) < doorHalf + 0.05);
  for (const s of [-1, 1]) {
    const z = s * A.pier.hw;
    for (let x = A.pier.x0; x <= A.pier.x1 + 0.01; x += 2.0) {
      if (nearDoor(x)) continue;
      mull.push({g: mullG, m: M(x, A.pier.eave / 2, z)});
      if (s < 0) fins.push({g: finG, m: M(x, A.pier.eave / 2 + 0.2, z - 0.7)});
    }
    for (const y of [2.7, 5.0]) mull.push({g: new THREE.BoxGeometry(pierLen, 0.12, 0.14), m: M(pierMid, y, z)});
    mull.push({g: new THREE.BoxGeometry(pierLen, 0.3, 0.3), m: M(pierMid, 0.15, z)});
    mull.push({g: new THREE.BoxGeometry(pierLen, 0.5, 0.5), m: M(pierMid, A.pier.eave - 0.05, z)});
    // glass panes between the gate doorways (the doorways stay open), and over each doorway
    const cuts = [A.pier.x0, ...A.gateX.flatMap(g => [g - doorHalf, g + doorHalf]).sort((a, b) => a - b), A.pier.x1];
    for (let i = 0; i < cuts.length; i += 2) {
      const [a, b] = [cuts[i], cuts[i + 1]];
      const gl = pane(new THREE.Mesh(new THREE.PlaneGeometry(b - a, A.pier.eave - 0.3), m.glass));
      gl.position.set((a + b) / 2, A.pier.eave / 2 + 0.1, z);
      set.add(gl);
    }
    for (const g of A.gateX) {
      const gl = pane(new THREE.Mesh(new THREE.PlaneGeometry(doorHalf * 2, A.pier.eave - 2.8), m.glass));
      gl.position.set(g, 2.75 + (A.pier.eave - 2.8) / 2, z);
      set.add(gl);
    }
  }
  // west end wall: glass and mullions (the bright far end of the long walk)
  for (let z = -A.pier.hw; z <= A.pier.hw + 0.01; z += 2) mull.push({g: mullG, m: M(A.pier.x0, A.pier.eave / 2, z)});
  for (const y of [2.7, 5.0]) mull.push({g: new THREE.BoxGeometry(0.14, 0.12, A.pier.hw * 2), m: M(A.pier.x0, y, 0)});
  const endGlass = pane(new THREE.Mesh(new THREE.PlaneGeometry(A.pier.hw * 2, A.pier.eave), m.glass));
  endGlass.rotation.y = Math.PI / 2;
  endGlass.position.set(A.pier.x0, A.pier.eave / 2, 0);
  set.add(endGlass);

  // ---- pier roof: a shallow barrel vault, arched ribs under it, two light strips
  const R = (A.pier.hw ** 2 + (A.pier.crown - A.pier.eave) ** 2) / (2 * (A.pier.crown - A.pier.eave));
  const cy = A.pier.crown - R;
  const half = Math.asin(A.pier.hw / R);
  const vaultY = (z: number) => cy + Math.sqrt(R * R - z * z);
  const arcBand = (r0: number, r1: number) => {
    const sh = new THREE.Shape();
    const n = 40;
    for (let i = 0; i <= n; i++) {
      const a = -half + (2 * half * i) / n;
      if (i === 0) sh.moveTo(Math.sin(a) * r1, cy + Math.cos(a) * r1);
      else sh.lineTo(Math.sin(a) * r1, cy + Math.cos(a) * r1);
    }
    for (let i = n; i >= 0; i--) {
      const a = -half + (2 * half * i) / n;
      sh.lineTo(Math.sin(a) * r0, cy + Math.cos(a) * r0);
    }
    return sh;
  };
  const vaultG = new THREE.ExtrudeGeometry(arcBand(R, R + 0.35), {depth: pierLen + 1, bevelEnabled: false, curveSegments: 1});
  vaultG.rotateY(Math.PI / 2);
  vaultG.translate(A.pier.x0 - 0.5, 0, 0);
  const vault = new THREE.Mesh(vaultG, m.roof);
  vault.userData.noOutline = true;
  set.add(vault);
  roof.push(vault);
  const ribG = new THREE.ExtrudeGeometry(arcBand(R - 0.45, R), {depth: 0.28, bevelEnabled: false, curveSegments: 1});
  ribG.rotateY(Math.PI / 2);
  const ribs: Part[] = [];
  for (let x = A.pier.x0 + 4.75; x < A.pier.x1; x += 9.5) ribs.push({g: ribG, m: M(x - 0.14, 0, 0)});
  const ribMesh = merged(ribs, m.rib);
  set.add(ribMesh);
  roof.push(ribMesh);
  for (const z of [-3.2, 3.2]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(pierLen - 2, 0.07, 0.3), glow('#FFF1D6', 1.2));
    strip.position.set(pierMid, vaultY(z) - 0.5, z);
    strip.userData.noOutline = true;
    set.add(strip);
    roof.push(strip);
  }
  const cols: Part[] = [];
  for (let x = A.pier.x0 + 9.5; x < A.pier.x1 - 2; x += 19)
    for (const z of [-6.2, 6.2]) {
      const top = vaultY(z) - 0.3;
      cols.push({g: new THREE.CylinderGeometry(0.32, 0.36, top, 20), m: M(x, top / 2, z)});
    }
  set.add(merged(cols, m.white));

  // ---- gates: doorways, holdroom seats, podiums, hanging numbers, jet bridges
  const gates: Gate[] = [];
  const seatParts: Part[] = [];
  const seatFrame: Part[] = [];
  const pan = new THREE.BoxGeometry(0.5, 0.07, 0.44);
  const back = new THREE.BoxGeometry(0.5, 0.5, 0.07);
  const leg = new THREE.BoxGeometry(0.06, 0.34, 0.36);
  let n = 1;
  for (const gx of A.gateX) {
    for (const s of [-1, 1]) {
      const wz = s * A.pier.hw;
      // seating: three rows of eight either side of the doorway, facing the walkway
      for (let row = 0; row < 3; row++) {
        const z = s * (6.9 + row * 1.25);
        for (const blk of [-1, 1]) {
          const x0 = gx + blk * 5.8 - 1.75;
          for (let i = 0; i < 8; i++) {
            const x = x0 + i * 0.52 - 0.1;
            seatParts.push({g: pan, m: M(x, 0.36, z)});
            seatParts.push({g: back, m: M(x, 0.62, z + s * 0.2, 0, s < 0 ? -0.18 : 0.18)});
          }
          seatFrame.push({g: new THREE.BoxGeometry(4.2, 0.06, 0.08), m: M(x0 + 1.72, 0.3, z)});
          for (const lx of [x0, x0 + 3.5]) seatFrame.push({g: leg, m: M(lx, 0.17, z)});
        }
      }
      // doorway: a dark frame and the gate number above it
      const door = new THREE.Group();
      const fr = (w: number, h: number, x: number, y: number) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.22), m.frame);
        b.position.set(x, y, 0);
        door.add(b);
      };
      fr(0.16, 2.7, -doorHalf, 1.35);
      fr(0.16, 2.7, doorHalf, 1.35);
      fr(doorHalf * 2 + 0.16, 0.2, 0, 2.62);
      const num = n;
      const numTex = signTexture(512, 256, ctx => {
        ctx.fillStyle = '#F4EEE2';
        ctx.font = `700 104px ${FONTS.tape}`;
        ctx.textBaseline = 'middle';
        ctx.fillText('GATE', 40, 134);
        ctx.fillStyle = accent;
        ctx.fillRect(312, 0, 200, 256);
        ctx.fillStyle = '#1E1A2B';
        ctx.font = `800 190px ${FONTS.caption}`;
        ctx.textAlign = 'center';
        ctx.fillText(String(num), 412, 142);
      });
      const doorSign = boxSign(1.6, 0.8, numTex, numTex, 0.1);
      doorSign.position.set(0, 3.3, -s * 0.15);
      door.add(doorSign);
      door.position.set(gx, 0, wz);
      set.add(door);
      // hanging gate number over the holdroom (faces along the pier)
      const hang = new THREE.Group();
      const hs = boxSign(1.5, 0.75, numTex, numTex);
      hs.rotation.y = Math.PI / 2;
      hang.add(hs);
      for (const k of [-1, 1]) {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.9, 6), m.frame);
        rod.position.set(0, 1.8, k * 0.55);
        hang.add(rod);
      }
      hang.position.set(gx + 9.5, 4.3, s * 8.5);
      set.add(hang);
      roof.push(hang);
      // podium beside the doorway
      const pod = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.95, 0.8), m.wallWarm);
      pod.position.set(gx + 2.7, 0.48, s * 10.6);
      const podTop = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.06, 0.9), m.dark);
      podTop.position.set(gx + 2.7, 0.98, s * 10.6);
      set.add(pod, podTop);

      // ---- jet bridge: rotunda at the wall, a sloping tunnel, a drive leg and the cab
      const stand = s < 0 ? {x: gx - 4.5, z: -34, yaw: Math.PI} : {x: gx + 4.5, z: 34, yaw: 0};
      const planeDoor = V(stand.x + (s < 0 ? 1.66 : -1.66), 2.32, stand.z + (s < 0 ? 11.35 : -11.35));
      const bridge = new THREE.Group();
      // the rotunda stands 3.4 m out, so a short lit corridor shows through the doorway
      const rot0 = V(gx, 0, wz + s * 3.4);
      const rotunda = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 3.0, 24), m.bridge);
      rotunda.position.set(rot0.x, 1.5, rot0.z);
      const rcap = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.25, 24), m.bridgeBand);
      rcap.position.set(rot0.x, 3.1, rot0.z);
      // the link from the doorway to the rotunda: an open corridor, so the doorway reads as a way through
      const lz = wz + s * 1.15;
      for (const [w, h, x, y] of [[2.6, 0.12, 0, -0.04], [2.6, 0.12, 0, 2.84], [0.12, 2.9, -1.24, 1.45], [0.12, 2.9, 1.24, 1.45]] as const) {
        const piece = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2.2), m.bridge);
        piece.position.set(gx + x, y, lz);
        bridge.add(piece);
      }
      bridge.add(rotunda, rcap);
      const cab0 = V(planeDoor.x + (s < 0 ? 1.45 : -1.45), 0, planeDoor.z);
      const a0 = V(rot0.x, 1.4, rot0.z + s * 1.7);
      const a1 = V(cab0.x, planeDoor.y + 1.25, cab0.z - s * 1.3);
      const tl = a0.distanceTo(a1);
      const tunnel = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.7, tl), m.bridge);
      tunnel.position.copy(a0).lerp(a1, 0.5);
      tunnel.lookAt(a1);
      const band = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.5, tl - 0.4), m.bridgeBand);
      band.position.y = 0.45;
      tunnel.add(band);
      bridge.add(tunnel);
      const leg0 = a0.clone().lerp(a1, 0.78);
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.5, leg0.y - 1.2, 0.5), m.bridgeBand);
      col.position.set(leg0.x, (leg0.y - 1.2) / 2 + 0.25, leg0.z);
      const bogie = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 0.7), m.dark);
      bogie.position.set(leg0.x, 0.45, leg0.z);
      for (const k of [-1, 1]) {
        const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.35, 20), toon('#24242C', {shade: 'soft'}));
        wh.rotation.z = Math.PI / 2;
        wh.position.set(leg0.x + k * 0.9, 0.42, leg0.z);
        bridge.add(wh);
      }
      bridge.add(col, bogie);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.9, 2.8), m.bridge);
      cab.position.set(cab0.x, planeDoor.y + 1.25, cab0.z);
      const bellows = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.6, 2.5), m.bridgeBand);
      bellows.position.set(cab0.x + (s < 0 ? -1.4 : 1.4), planeDoor.y + 1.2, cab0.z);
      bridge.add(cab, bellows);
      set.add(bridge);
      gates.push({n, x: gx, side: s, door: V(gx, 0, wz), stand, planeDoor, bridge});
      n++;
    }
  }
  set.add(merged(seatParts, m.seat), merged(seatFrame, m.seatFrame));

  // overhead wayfinding over the walkway: gates one way, baggage claim the other
  const wayTex = (text: string, sub: string) =>
    signTexture(1024, 192, ctx => {
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, 1024, 192);
      ctx.fillStyle = '#1E1A2B';
      ctx.font = `800 96px ${FONTS.caption}`;
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 150, 92);
      ctx.font = `700 52px ${FONTS.tape}`;
      ctx.fillText(sub, 760, 96);
      ctx.beginPath();
      ctx.moveTo(70, 34);
      ctx.lineTo(120, 92);
      ctx.lineTo(88, 92);
      ctx.lineTo(88, 160);
      ctx.lineTo(52, 160);
      ctx.lineTo(52, 92);
      ctx.lineTo(20, 92);
      ctx.closePath();
      ctx.fill();
    });
  const toClaim = wayTex('Baggage claim', 'EXIT');
  const toGates = wayTex('Gates 1-8', '');
  for (const x of [-33.5, -76.5, -119.5, -4]) {
    const g = new THREE.Group();
    const sg = boxSign(6, 1.1, toGates, toClaim, 0.18);
    sg.rotation.y = Math.PI / 2;
    g.add(sg);
    for (const k of [-1, 1]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 3.2, 6), m.frame);
      rod.position.set(0, 2.1, k * 2.6);
      g.add(rod);
    }
    g.position.set(x, 5.0, 0);
    set.add(g);
    roof.push(g);
  }

  // ---- the hall
  const wallBox = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, mat: THREE.Material) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)), mat);
    b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    set.add(b);
    return b;
  };
  // north wall: a solid band with an opening and rubber flaps per carousel; glazing above, fins outside
  const T = 0.4;
  const chuteW = 2.0;
  const flapMat = toon('#22232B', {shade: 'crisp'});
  let xs = H.x0;
  for (const cx of A.carousels) {
    wallBox(xs, cx - chuteW / 2, 0, H.wall, H.z0 - T, H.z0, m.wallWarm);
    wallBox(cx - chuteW / 2, cx + chuteW / 2, 0, 1.45, H.z0 - T, H.z0, m.wallWarm);
    wallBox(cx - chuteW / 2, cx + chuteW / 2, 2.75, H.wall, H.z0 - T, H.z0, m.wallWarm);
    for (let k = 0; k < 8; k++) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(chuteW / 8 - 0.02, 1.25, 0.02), flapMat);
      f.position.set(cx - chuteW / 2 + (k + 0.5) * (chuteW / 8), 2.1, H.z0 - T / 2);
      f.userData.noOutline = true;
      set.add(f);
    }
    xs = cx + chuteW / 2;
  }
  wallBox(xs, H.x1, 0, H.wall, H.z0 - T, H.z0, m.wallWarm);
  const hm: Part[] = [];
  const hf: Part[] = [];
  const gh = H.h - H.wall;
  for (let x = H.x0; x <= H.x1 + 0.01; x += 2) {
    hm.push({g: new THREE.BoxGeometry(0.1, gh, 0.16), m: M(x, H.wall + gh / 2, H.z0)});
    hf.push({g: new THREE.BoxGeometry(0.12, gh - 0.3, 1.2), m: M(x, H.wall + gh / 2, H.z0 - 0.75)});
  }
  for (const y of [H.wall + 0.1, 6.6, 9.0]) hm.push({g: new THREE.BoxGeometry(H.x1 - H.x0, 0.12, 0.14), m: M((H.x0 + H.x1) / 2, y, H.z0)});
  const hg = pane(new THREE.Mesh(new THREE.PlaneGeometry(H.x1 - H.x0, gh), m.glass));
  hg.position.set((H.x0 + H.x1) / 2, H.wall + gh / 2, H.z0);
  set.add(hg);
  // south wall: a glass curtain wall with the exit doors
  for (let x = H.x0; x <= H.x1 + 0.01; x += 2.4) hm.push({g: new THREE.BoxGeometry(0.1, H.h, 0.16), m: M(x, H.h / 2, H.z1)});
  for (const y of [3.0, 6.6]) hm.push({g: new THREE.BoxGeometry(H.x1 - H.x0, 0.14, 0.16), m: M((H.x0 + H.x1) / 2, y, H.z1)});
  const sgl = pane(new THREE.Mesh(new THREE.PlaneGeometry(H.x1 - H.x0, H.h), m.glass));
  sgl.position.set((H.x0 + H.x1) / 2, H.h / 2, H.z1);
  set.add(sgl);
  // west wall either side of the pier, and over the vault (an arched cut-out); the east wall
  wallBox(H.x0 - T, H.x0, 0, H.h, H.z0, -A.pier.hw, m.wall);
  wallBox(H.x0 - T, H.x0, 0, H.h, A.pier.hw, H.z1, m.wall);
  const arch = new THREE.Shape();
  arch.moveTo(-A.pier.hw - 0.01, A.pier.eave);
  for (let i = 0; i <= 40; i++) {
    const a = -half + (2 * half * i) / 40;
    arch.lineTo(Math.sin(a) * R, cy + Math.cos(a) * R);
  }
  arch.lineTo(A.pier.hw + 0.01, H.h);
  arch.lineTo(-A.pier.hw - 0.01, H.h);
  arch.closePath();
  const archG = new THREE.ExtrudeGeometry(arch, {depth: T, bevelEnabled: false, curveSegments: 1});
  archG.rotateY(Math.PI / 2);
  archG.translate(H.x0 - T, 0, 0);
  set.add(new THREE.Mesh(archG, m.wall));
  wallBox(H.x1, H.x1 + T, 0, H.h, H.z0, H.z1, m.wall);
  set.add(merged(hm, m.frame), merged(hf, m.fin), merged(mull, m.frame), merged(fins, m.fin));
  // roof slab and ceiling light panels
  const hallRoof = new THREE.Mesh(new THREE.BoxGeometry(H.x1 - H.x0 + 1, 0.5, H.z1 - H.z0 + 1), m.roof);
  hallRoof.position.set((H.x0 + H.x1) / 2, H.h + 0.25, (H.z0 + H.z1) / 2);
  hallRoof.userData.noOutline = true;
  set.add(hallRoof);
  roof.push(hallRoof);
  const panels: Part[] = [];
  for (let x = 6; x < H.x1; x += 7) for (let z = -20; z < 22; z += 7) panels.push({g: new THREE.BoxGeometry(2.4, 0.05, 2.4), m: M(x, H.h - 0.05, z)});
  const panelMesh = merged(panels, glow('#FFF3DC', 1.0));
  panelMesh.userData.noOutline = true;
  set.add(panelMesh);
  roof.push(panelMesh);
  // EXIT sign over the doors
  const exitTex = signTexture(512, 160, ctx => {
    ctx.fillStyle = '#3BB273';
    ctx.fillRect(0, 0, 512, 160);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 104px ${FONTS.caption}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EXIT', 256, 86);
  });
  const exitSign = boxSign(2.2, 0.7, exitTex, exitTex, 0.12);
  exitSign.position.set(34, 4.0, H.z1 - 0.4);
  set.add(exitSign);

  // ---- the hall clock: a two-sided station clock hanging beside carousel 1's sign
  const clock = new THREE.Group();
  const face = canvasTexture(512, 512, ctx => {
    ctx.fillStyle = '#FBF8F1';
    ctx.beginPath();
    ctx.arc(256, 256, 250, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E1A2B';
    for (let k = 0; k < 60; k++) {
      const a = (k / 60) * Math.PI * 2;
      const big = k % 5 === 0;
      ctx.save();
      ctx.translate(256 + Math.sin(a) * 215, 256 - Math.cos(a) * 215);
      ctx.rotate(a);
      ctx.fillRect(big ? -7 : -3, big ? -26 : -10, big ? 14 : 6, big ? 52 : 20);
      ctx.restore();
    }
  });
  const faceMat = toon('#ffffff', {map: face.tex, shade: 'crisp', rim: 0.2});
  const rimMat = toon('#2C3040', {shade: 'crisp', highlight: 0.3});
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.24, 40), [rimMat, faceMat, faceMat]);
  body.rotation.x = Math.PI / 2;
  clock.add(body);
  const hands: THREE.Object3D[][] = [[], [], []];
  for (const sd of [-1, 1]) {
    const mk = (len: number, w: number, color: string, z: number) => {
      const pivot = new THREE.Object3D();
      const h = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.02), toon(color, {shade: 'crisp'}));
      h.position.y = len / 2 - 0.06;
      h.userData.noOutline = true;
      pivot.add(h);
      pivot.position.z = sd * z;
      if (sd < 0) pivot.rotation.y = Math.PI;
      clock.add(pivot);
      return pivot;
    };
    hands[0].push(mk(0.42, 0.06, '#1E1A2B', 0.135));
    hands[1].push(mk(0.6, 0.045, '#1E1A2B', 0.145));
    hands[2].push(mk(0.62, 0.018, '#D9433A', 0.155));
  }
  const rodLen = H.h - A.clock.y - 0.7;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, rodLen, 8), m.frame);
  rod.position.y = 0.7 + rodLen / 2;
  clock.add(rod);
  clock.position.copy(A.clock);
  set.add(clock);
  /** Show a time of day in minutes (floats fine): hour, minute and sweep-second hands. */
  const setClock = (minutes: number) => {
    // clockwise as seen from either face is a negative turn about each pivot's own z
    const turn = (p: THREE.Object3D, f: number) => (p.rotation.z = -f * Math.PI * 2);
    for (const p of hands[0]) turn(p, (minutes / 720) % 1);
    for (const p of hands[1]) turn(p, (minutes % 60) / 60);
    for (const p of hands[2]) turn(p, ((minutes * 60) % 60) / 60);
  };
  setClock(17 * 60 + 52);

  // ---- duty office on the mezzanine (NW corner of the hall)
  const O = A.office;
  const office = new THREE.Group();
  const ob = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    b.position.set(x, y, z);
    office.add(b);
    return b;
  };
  const ox = (O.x0 + O.x1) / 2;
  const oz = (O.z0 + O.z1) / 2;
  const ow = O.x1 - O.x0;
  const od = O.z1 - O.z0;
  ob(ow + 0.4, 0.4, od + 0.4, ox, O.floor - 0.2, oz, m.wallWarm);
  office.add(slab(O.x0, O.x1, O.z0 - 0.2, O.z1, O.floor + 0.005, carpet, 1.6, '#C9B9A6'));
  const ceil = ob(ow + 0.4, 0.3, od + 0.4, ox, O.ceil + 0.15, oz, m.ceiling);
  roof.push(ceil);
  ob(0.2, O.ceil - O.floor, od, O.x0 - 0.1, (O.floor + O.ceil) / 2, oz, m.wall);
  ob(0.2, O.ceil - O.floor, od, O.x1 + 0.1, (O.floor + O.ceil) / 2, oz, m.wall);
  ob(ow, 1.0, 0.16, ox, O.floor + 0.5, O.z1, m.wallWarm);
  const glazeH = O.ceil - O.floor - 1;
  for (let x = O.x0; x <= O.x1 + 0.01; x += 2.15) ob(0.08, glazeH, 0.1, x, O.floor + 1 + glazeH / 2, O.z1, m.frame);
  const og = pane(new THREE.Mesh(new THREE.PlaneGeometry(ow, glazeH), m.glass));
  og.position.set(ox, O.floor + 1 + glazeH / 2, O.z1);
  office.add(og);
  for (const x of [O.x0 + 0.3, O.x1 - 0.3]) ob(0.35, O.floor - 0.4, 0.35, x, (O.floor - 0.4) / 2, O.z1 - 0.3, m.white);
  // desk (the manager sits on its north side, facing the hall), chair, tray, lamp, mug, monitor, plant
  const deskZ = -22.0;
  const deskX = 5.4;
  const deskTop = O.floor + 0.52;
  ob(2.2, 0.06, 0.95, deskX, deskTop - 0.03, deskZ, m.desk);
  ob(2.1, 0.36, 0.05, deskX, O.floor + 0.3, deskZ + 0.42, toon('#8C6A4C', {shade: 'crisp'}));
  for (const k of [-1, 1]) ob(0.06, 0.49, 0.85, deskX + k * 1.02, O.floor + 0.245, deskZ, m.dark);
  const tray = new THREE.Group();
  const trayMat = toon('#3D4252', {shade: 'crisp', rim: 0.6});
  tray.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.5), trayMat));
  for (const [w, d, x, z] of [[0.42, 0.02, 0, 0.24], [0.42, 0.02, 0, -0.24], [0.02, 0.5, 0.2, 0], [0.02, 0.5, -0.2, 0]] as const) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), trayMat);
    e.position.set(x, 0.04, z);
    tray.add(e);
  }
  tray.position.set(deskX - 0.72, deskTop + 0.01, deskZ + 0.1);
  tray.rotation.y = 0.1;
  office.add(tray);
  const mug = new THREE.Group();
  const mugMat = toon(accent, {shade: 'crisp', rim: 0.6});
  const mb = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.11, 20), mugMat);
  mb.position.y = 0.055;
  const mh = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.011, 8, 16), mugMat);
  mh.position.set(0.055, 0.06, 0);
  mug.add(mb, mh);
  mug.position.set(deskX + 0.42, deskTop, deskZ - 0.2);
  office.add(mug);
  const scr = canvasTexture(320, 200, ctx => {
    ctx.fillStyle = '#16203A';
    ctx.fillRect(0, 0, 320, 200);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 320, 34);
    ctx.fillStyle = '#16203A';
    ctx.font = `700 24px ${FONTS.tape}`;
    ctx.fillText('ARRIVALS', 12, 25);
    ctx.fillStyle = '#E8E4DA';
    for (let k = 0; k < 6; k++) ctx.fillRect(12, 52 + k * 26, 150 - k * 9, 10);
  });
  const mon = new THREE.Group();
  const scrMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.39), new THREE.MeshBasicMaterial({map: scr.tex}));
  scrMesh.position.z = 0.026;
  scrMesh.userData.noOutline = true;
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.06), m.dark);
  stand.position.y = -0.3;
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.18), m.dark);
  foot.position.y = -0.4;
  mon.add(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.04), m.dark), scrMesh, stand, foot);
  mon.position.set(deskX + 0.8, deskTop + 0.41, deskZ + 0.15);
  mon.rotation.y = Math.PI + 0.6;
  office.add(mon);
  // a warm fill on the manager's face (an off-screen desk lamp)
  const deskLight = new THREE.PointLight('#FFC98A', 0, 6, 1.4);
  deskLight.position.set(deskX - 0.3, deskTop + 1.0, deskZ + 1.2);
  office.add(deskLight);
  const chair = new THREE.Group();
  const cm = toon('#2E3446', {shade: 'crisp', rim: 0.6});
  const cseat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.48), cm);
  cseat.position.y = 0.21;
  const cback = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.5, 0.07), cm);
  cback.position.set(0, 0.52, -0.26);
  const cpost = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 8), m.steel);
  cpost.position.y = 0.12;
  const cfoot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 5), m.dark);
  cfoot.position.y = 0.04;
  chair.add(cseat, cback, cpost, cfoot);
  chair.position.set(deskX, O.floor, deskZ - 0.95);
  office.add(chair);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.4, 20), toon('#C4704A', {shade: 'crisp'}));
  pot.position.set(9.1, O.floor + 0.2, -24.9);
  office.add(pot);
  for (const [dx, dy, dz, r] of [[0, 0.65, 0, 0.36], [0.16, 0.9, 0.05, 0.26], [-0.14, 0.95, -0.06, 0.24]] as const) {
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), toon('#5E8A50', {shade: 'soft', rim: 0.6}));
    leaf.position.set(9.1 + dx, O.floor + dy, -24.9 + dz);
    office.add(leaf);
  }
  // the wall map of the terminal (west wall, facing east), in portrait like the overhead plan
  // shots: the far gates at the top, the hall and its four carousels at the bottom, north gates
  // (odd numbers) on the right. Hung low enough for the manager's pointer.
  const MAPW = 0.95;
  const MAPH = 1.6;
  const CW = 570;
  const CH = 960;
  const mapY = O.floor + 1.5;
  const X0 = A.pier.x0 - 6;
  const XW = H.x1 + 6 - X0;
  /** Canvas point (px) of a terminal point: +x (east) runs down the canvas, north (-z) to the right. */
  const mY = (x: number) => 50 + ((x - X0) / XW) * 870;
  const mX = (z: number) => CW / 2 - z * 6.5;
  const gateC = (n: number) => {
    const gx = A.gateX[Math.floor((n - 1) / 2)];
    const north = n % 2 === 1;
    return {x: north ? mX(-A.pier.hw) + 52 : mX(A.pier.hw) - 52, y: mY(gx)};
  };
  const mapC = canvasTexture(CW, CH, ctx => {
    ctx.fillStyle = '#1F2B45';
    ctx.fillRect(0, 0, CW, CH);
    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.lineWidth = 2;
    for (let x = 15; x < CW; x += 38) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CH);
      ctx.stroke();
    }
    for (let y = 15; y < CH; y += 38) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CW, y);
      ctx.stroke();
    }
    // pier and hall
    ctx.fillStyle = '#E8E1D2';
    const rr = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.fill();
    };
    rr(mX(A.pier.hw), mY(A.pier.x0), mX(-A.pier.hw) - mX(A.pier.hw), mY(0) - mY(A.pier.x0) + 4, 14);
    rr(mX(H.z1), mY(0), mX(H.z0) - mX(H.z1), mY(H.x1) - mY(0), 12);
    // carousels, numbered
    ctx.fillStyle = '#9DB4C8';
    for (const c of A.carousels) rr(mX(A.carZ) - 46, mY(c) - 13, 92, 26, 13);
    ctx.fillStyle = '#1F2B45';
    ctx.font = `700 22px ${FONTS.tape}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    A.carousels.forEach((c, i) => ctx.fillText(String(i + 1), mX(A.carZ), mY(c) + 1));
    // a parked airliner at every gate, nose to the pier
    const jet = (x: number, y: number, dir: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(dir, 1);
      ctx.fillStyle = 'rgba(244,238,226,0.85)';
      ctx.beginPath();
      ctx.roundRect(-34, -5, 68, 10, 5);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-4, -4);
      ctx.lineTo(10, -32);
      ctx.lineTo(18, -32);
      ctx.lineTo(10, -4);
      ctx.moveTo(-4, 4);
      ctx.lineTo(10, 32);
      ctx.lineTo(18, 32);
      ctx.lineTo(10, 4);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(26, -3);
      ctx.lineTo(34, -13);
      ctx.lineTo(38, -13);
      ctx.lineTo(34, -3);
      ctx.moveTo(26, 3);
      ctx.lineTo(34, 13);
      ctx.lineTo(38, 13);
      ctx.lineTo(34, 3);
      ctx.fill();
      ctx.restore();
    };
    for (let n = 1; n <= 8; n++) {
      const g = gateC(n);
      const north = n % 2 === 1;
      jet(north ? g.x + 72 : g.x - 72, g.y, north ? 1 : -1);
    }
    // title band, labels and a north arrow
    ctx.fillStyle = '#F2C230';
    ctx.fillRect(0, 0, CW, 40);
    ctx.fillStyle = '#1F2B45';
    ctx.font = `700 26px ${FONTS.tape}`;
    ctx.textAlign = 'left';
    ctx.fillText('TERMINAL  ·  ARRIVALS', 18, 21);
    ctx.save();
    ctx.translate(mX(0), (mY(-40) + mY(-110)) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = 'rgba(31,43,69,0.55)';
    ctx.font = `700 24px ${FONTS.tape}`;
    ctx.textAlign = 'center';
    (ctx as any).letterSpacing = '8px';
    ctx.fillText('PIER', 0, 2);
    ctx.restore();
    ctx.strokeStyle = 'rgba(244,238,226,0.8)';
    ctx.fillStyle = 'rgba(244,238,226,0.8)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(470, 905);
    ctx.lineTo(530, 905);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(540, 905);
    ctx.lineTo(526, 896);
    ctx.lineTo(526, 914);
    ctx.fill();
    ctx.font = `700 20px ${FONTS.tape}`;
    ctx.textAlign = 'center';
    ctx.fillText('N', 500, 884);
    // gates: a stub from the pier and a numbered disc
    ctx.font = `700 30px ${FONTS.tape}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let n = 1; n <= 8; n++) {
      const g = gateC(n);
      const edge = n % 2 === 1 ? mX(-A.pier.hw) : mX(A.pier.hw);
      ctx.strokeStyle = '#E8E1D2';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(edge, g.y);
      ctx.lineTo(g.x, g.y);
      ctx.stroke();
      ctx.fillStyle = '#F2C230';
      ctx.beginPath();
      ctx.arc(g.x, g.y, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1F2B45';
      ctx.fillText(String(n), g.x, g.y + 2);
    }
    ctx.fillStyle = '#1F2B45';
    ctx.font = `700 24px ${FONTS.tape}`;
    ctx.fillText('BAGS', mX(H.z1) + 46, mY(H.x1) - 26);
  });
  const mapMesh = new THREE.Mesh(new THREE.PlaneGeometry(MAPW, MAPH), toon('#ffffff', {map: mapC.tex, shade: 'crisp', rim: 0.2}));
  mapMesh.rotation.y = Math.PI / 2;
  mapMesh.position.set(O.x0 + 0.04, mapY, oz);
  mapMesh.userData.noOutline = true;
  office.add(mapMesh);
  ob(0.04, MAPH + 0.08, MAPW + 0.08, O.x0 + 0.015, mapY, oz, m.dark);
  /** World point on the wall map for a canvas point (px). */
  const onMap = (px: number, py: number) => V(O.x0 + 0.06, mapY + MAPH / 2 - (py / CH) * MAPH, oz + MAPW / 2 - (px / CW) * MAPW);
  /** World point on the wall map for a terminal point (x, z). */
  const mapAt = (x: number, z: number) => onMap(mX(z), mY(x));
  /** World point of gate n's disc on the wall map. */
  const gateOnMap = (n: number) => {
    const g = gateC(n);
    return onMap(g.x, g.y);
  };
  const marker = new THREE.Group();
  const md = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.03, 20), toon('#E2475B', {shade: 'crisp', rim: 0.6}));
  md.rotation.z = Math.PI / 2;
  md.position.x = 0.02;
  const mp = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.08, 6), m.dark);
  mp.rotation.z = Math.PI / 2;
  mp.position.x = 0.045;
  marker.add(md, mp);
  marker.position.copy(gateOnMap(1));
  office.add(marker);
  set.add(office);

  // ---- make-up area behind the hall: a canopy, feed belts up to the chute openings
  const mk = new THREE.Group();
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(60, 0.35, 12), m.roof);
  canopy.position.set(34, 4.6, H.z0 - 6.4);
  mk.add(canopy);
  for (let x = 6; x <= 62; x += 8) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.4, 0.3), m.white);
    p.position.set(x, 2.2, H.z0 - 12);
    mk.add(p);
  }
  const feedBelts: {top: THREE.Vector3; low: THREE.Vector3}[] = [];
  for (const cx of A.carousels) {
    const low = V(cx, 0.75, H.z0 - 9);
    const top = V(cx, 1.6, H.z0 - 0.6);
    const L = low.distanceTo(top);
    const fb = new THREE.Group();
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.18, L), m.dark);
    const side1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, L), m.steel);
    side1.position.x = 0.64;
    const side2 = side1.clone();
    side2.position.x = -0.64;
    fb.add(bed, side1, side2);
    fb.position.copy(low).lerp(top, 0.5);
    fb.lookAt(top);
    mk.add(fb);
    for (const f of [0.15, 0.55]) {
      const p = low.clone().lerp(top, f);
      const lg = new THREE.Mesh(new THREE.BoxGeometry(1.0, p.y - 0.1, 0.08), m.steel);
      lg.position.set(p.x, (p.y - 0.1) / 2, p.z);
      mk.add(lg);
    }
    feedBelts.push({top, low});
  }
  set.add(mk);

  // ---- the distant airfield: control tower, a runway with dashes
  const tower = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.4, 40, 24), m.white);
  shaft.position.y = 20;
  const cabB = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 4.6, 2.6, 8), m.wallWarm);
  cabB.position.y = 41.3;
  const cabG = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 6.2, 4.0, 8), toon('#3A4A66', {shade: 'crisp', rim: 0.8, highlight: 0.4}));
  cabG.position.y = 44.6;
  const cabR = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 7.0, 0.9, 8), m.white);
  cabR.position.y = 47.0;
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 7, 6), m.frame);
  ant.position.y = 51;
  tower.add(shaft, cabB, cabG, cabR, ant);
  tower.position.set(-70, 0, -235);
  set.add(tower);
  const runway = new THREE.Mesh(new THREE.PlaneGeometry(1400, 46), toon('#6E7180', {shade: 'soft', rim: 0}));
  runway.rotation.x = -Math.PI / 2;
  runway.position.set(0, 0.02, -300);
  runway.userData.noOutline = true;
  runway.userData.floor = true;
  runway.receiveShadow = true;
  set.add(runway);
  const dash: Part[] = [];
  for (let x = -680; x < 680; x += 30) dash.push({g: new THREE.BoxGeometry(14, 0.02, 0.9), m: M(x, 0.03, -300)});
  const dashes = merged(dash, toon('#F2F0EA', {shade: 'soft', rim: 0}));
  dashes.userData.noOutline = true;
  dashes.userData.floor = true;
  set.add(dashes);

  // one ink + shadow pass over the static set; panes and floors never cast
  outline(set, 2.0);
  shadows(set, true, true);
  set.traverse(o => {
    const mm = o as THREE.Mesh;
    if (!mm.isMesh) return;
    if (mm.material === m.glass || mm.userData.floor) mm.castShadow = false;
  });

  // ---- carousels (outlined by their own class)
  const carousels = A.carousels.map((cx, i) => {
    const c = new Carousel({n: i + 1, cx, cz: A.carZ, wallZ: H.z0, accent});
    root.add(c.group);
    return c;
  });

  // ---- parked airliners (one per stand; shots move or hide them). Liveries are our own.
  const LIVERY: [string, string][] = [
    ['#D9534A', '#F7D774'],
    ['#2A8C86', '#F4EEE2'],
    ['#4B4A8C', '#F2C14E'],
    ['#C9503E', '#F4EEE2'],
    ['#2E6FA8', '#F7D774'],
    ['#7A4E8C', '#F4EEE2'],
    ['#2A8C86', '#F7D774'],
    ['#D9534A', '#F4EEE2'],
  ];
  const planeSkin = (tail: string, logo: string) => ({
    body: toon('#F2EFE8', {shade: 'crisp', rim: 0.9, highlight: 0.15}),
    belly: toon('#A9B3C4', {shade: 'crisp', rim: 0.8}),
    wing: toon('#C8CDD6', {shade: 'crisp', rim: 0.8}),
    tail: toon(tail, {shade: 'crisp', rim: 0.9}),
    logo: toon(logo, {shade: 'crisp', rim: 0.6}),
    engine: toon('#E9E6DF', {shade: 'crisp', rim: 0.9}),
    intake: toon('#30333E', {shade: 'crisp'}),
    glass: toon('#1E2638', {shade: 'crisp', highlight: 0.5, streaks: 0.6}),
    window: toon('#26304A', {shade: 'crisp'}),
    door: toon('#DCD8CF', {shade: 'crisp', rim: 0.6}),
    gear: toon('#9AA0AA', {shade: 'crisp'}),
    tyre: toon('#22232A', {shade: 'soft'}),
  });
  const planes = gates.map((g, i) => {
    const p = model('plane-airliner', planeSkin(...LIVERY[i]), {line: 2.4});
    p.position.set(g.stand.x, 0, g.stand.z);
    p.rotation.y = g.stand.yaw;
    root.add(p);
    return p;
  });

  const update = (t: number) => {
    for (const c of carousels) c.update(t);
  };
  return {
    root, roof, gates, planes, carousels, clock, setClock, feedBelts, makeup: mk, tower, update,
    office: {group: office, tray, mug, mon, chair, deskLight, deskX, deskZ, deskTop, marker, mapAt, gateOnMap, mapCentre: V(O.x0, mapY, oz)},
  };
}

export type Airport = ReturnType<typeof buildAirport>;

/** Walking distances of the two routes in the story (m), for checks and the diagram. */
export const ROUTES = () => ({near: pathLength(route(1, 0)), far: pathLength(route(8, 3))});
