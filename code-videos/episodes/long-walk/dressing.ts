// Set dressing for long-walk, on top of airport.ts: what makes the airport look lived in.
//  - pier: a shop on each stretch between holdrooms (south wall: lit fascia, shelves of goods, a
//    counter, cafe tables or a magazine rack or a drinks fridge); planters with small trees,
//    benches and a departures totem along the sunny north glass
//  - hall: columns with light-box posters, big posters on the east wall, rows of trolleys by
//    the exits, benches
//  - office: a name plate, desk lamp, pen pot, keyboard and phone; a credenza under the window
//    with binders and a model airliner; roller blinds; a pin board and a clock by the wall map
//  - apron: red restraint lines and painted stand numbers; a tug, carts and cones at each stand
//  - landside (outside the hall's south glass): a fence, the kerb, a three-lane road with taxis
//    and moving cars, a tree-lined median with lamps, a car park, a parking garage and a hotel
// Static pieces are merged per material and outlined in one pass; models come pre-outlined.
// Every moving piece is a pure function of time (update(t)).
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {FONTS, mix} from '@kit/theme';
import {World} from '@kit/world/env';
import {Car, car, model} from '@kit/world/models';
import {lampPost, tree} from '@kit/world/props';
import {canvasTexture, glow, outline, prng, shadows, toon} from '@kit/world/toon';
import {AIR, AIRFIELD, Airport, concreteTexture, slab} from './airport';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const M = (x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1));

/** Collects (geometry, matrix) pieces per material; build() merges each material into one mesh. */
class Batch {
  private readonly parts = new Map<THREE.Material, {g: THREE.BufferGeometry; m: THREE.Matrix4}[]>();
  add(mat: THREE.Material, g: THREE.BufferGeometry, m: THREE.Matrix4) {
    let list = this.parts.get(mat);
    if (!list) this.parts.set(mat, (list = []));
    list.push({g, m});
  }
  box(mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) {
    this.add(mat, new THREE.BoxGeometry(w, h, d), M(x, y, z, ry, rx, rz));
  }
  cyl(mat: THREE.Material, r0: number, r1: number, h: number, x: number, y: number, z: number, seg = 14, rx = 0, rz = 0) {
    this.add(mat, new THREE.CylinderGeometry(r0, r1, h, seg), M(x, y, z, 0, rx, rz));
  }
  /** A round rod from a to b. */
  rod(mat: THREE.Material, a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 8) {
    const d = b.clone().sub(a);
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
    this.add(mat, new THREE.CylinderGeometry(r, r, d.length(), seg), new THREE.Matrix4().compose(a.clone().lerp(b, 0.5), q, V(1, 1, 1)));
  }
  blob(mat: THREE.Material, r: number, x: number, y: number, z: number, squash = 0.85) {
    const m = M(x, y, z).multiply(new THREE.Matrix4().makeScale(1, squash, 1));
    this.add(mat, new THREE.IcosahedronGeometry(r, 1), m);
  }
  build(into: THREE.Object3D) {
    for (const [mat, list] of this.parts) {
      const gs = list.map(({g, m}) => {
        const c = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(m);
        c.deleteAttribute('uv');
        return c;
      });
      into.add(new THREE.Mesh(mergeGeometries(gs, false)!, mat));
    }
    this.parts.clear();
  }
}

/** A light-box face: the texture shows at full strength whatever the light (a backlit print). */
function lightbox(tex: THREE.Texture, strength = 0.5) {
  const m = toon('#ffffff', {map: tex, shade: 'soft', rim: 0, cache: false});
  m.emissive = new THREE.Color('#ffffff');
  m.emissiveMap = tex;
  m.emissiveIntensity = strength;
  return m;
}

/** A flat textured panel (w x h) facing +z, no outline. */
function panel(w: number, h: number, mat: THREE.Material) {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  p.userData.noOutline = true;
  p.castShadow = false;
  return p;
}

// ------------------------------------------------------------------ painted textures
type PosterKind = 'coast' | 'peaks' | 'city' | 'balloons';
/** Travel posters in a flat illustrated style (no brands, no real places). */
function poster(kind: PosterKind, W = 256, H = 448) {
  return canvasTexture(W, H, ctx => {
    const sky = (a: string, b: string, y1 = H) => {
      const g = ctx.createLinearGradient(0, 0, 0, y1);
      g.addColorStop(0, a);
      g.addColorStop(1, b);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, y1);
    };
    const hill = (pts: [number, number][], color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (const [x, y] of pts) ctx.lineTo(x * W, y * H);
      ctx.lineTo(W, H);
      ctx.fill();
    };
    if (kind === 'coast') {
      sky('#FF9F68', '#FFE2B0', H * 0.62);
      ctx.fillStyle = '#FFF4DC';
      ctx.beginPath();
      ctx.arc(W * 0.62, H * 0.42, W * 0.17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2E86D1';
      ctx.fillRect(0, H * 0.58, W, H * 0.2);
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 4;
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        for (let x = 0; x <= W; x += 8) ctx.lineTo(x, H * (0.62 + k * 0.04) + Math.sin(x / 14 + k) * 3);
        ctx.stroke();
      }
      hill([[0, 0.8], [0.5, 0.76], [1, 0.82]], '#F2D59B');
      ctx.strokeStyle = '#6B4A3A';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(W * 0.2, H * 0.86);
      ctx.quadraticCurveTo(W * 0.16, H * 0.62, W * 0.3, H * 0.47);
      ctx.stroke();
      ctx.fillStyle = '#2F7A4A';
      for (let k = 0; k < 5; k++) {
        ctx.save();
        ctx.translate(W * 0.3, H * 0.47);
        ctx.rotate(-2.6 + k * 0.85);
        ctx.beginPath();
        ctx.ellipse(W * 0.12, 0, W * 0.13, W * 0.035, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (kind === 'peaks') {
      sky('#8CCBE8', '#EAF5F4');
      hill([[0, 0.55], [0.25, 0.3], [0.45, 0.5], [0.7, 0.24], [1, 0.48]], '#8FA3BD');
      ctx.fillStyle = '#FFFFFF';
      for (const [x, y] of [[0.25, 0.3], [0.7, 0.24]]) {
        ctx.beginPath();
        ctx.moveTo(x * W, y * H);
        ctx.lineTo(x * W - W * 0.08, y * H + H * 0.07);
        ctx.lineTo(x * W + W * 0.09, y * H + H * 0.07);
        ctx.fill();
      }
      hill([[0, 0.7], [0.3, 0.58], [0.6, 0.68], [1, 0.6]], '#4E6A7E');
      hill([[0, 0.84], [1, 0.8]], '#3D6B4A');
      ctx.fillStyle = '#28503A';
      for (let k = 0; k < 7; k++) {
        const x = (k + 0.5) * (W / 7);
        ctx.beginPath();
        ctx.moveTo(x, H * 0.7);
        ctx.lineTo(x - 12, H * 0.84);
        ctx.lineTo(x + 12, H * 0.84);
        ctx.fill();
      }
    } else if (kind === 'city') {
      sky('#1B2240', '#5B3F6E');
      ctx.fillStyle = '#FFF4DC';
      ctx.beginPath();
      ctx.arc(W * 0.75, H * 0.2, 18, 0, Math.PI * 2);
      ctx.fill();
      const r = prng(11);
      for (let k = 0; k < 30; k++) ctx.fillRect(r() * W, r() * H * 0.45, 2, 2);
      let x = 0;
      while (x < W) {
        const bw = 26 + r() * 30;
        const bh = H * (0.22 + r() * 0.35);
        ctx.fillStyle = '#2A2F4A';
        ctx.fillRect(x, H - bh, bw - 3, bh);
        ctx.fillStyle = '#FFD98A';
        for (let wy = H - bh + 10; wy < H - 6; wy += 14) for (let wx = x + 5; wx < x + bw - 9; wx += 9) if (r() > 0.45) ctx.fillRect(wx, wy, 4, 6);
        x += bw;
      }
    } else {
      sky('#7FC8E8', '#FFE6C8');
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (const [x, y, s] of [[0.2, 0.7, 1], [0.75, 0.78, 1.3]]) {
        ctx.beginPath();
        ctx.ellipse(x * W, y * H, 40 * s, 14 * s, 0, 0, Math.PI * 2);
        ctx.ellipse(x * W + 22 * s, y * H - 10 * s, 24 * s, 14 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const [x, y, s, a, b] of [[0.32, 0.38, 1, '#E2475B', '#FFD23F'], [0.72, 0.5, 0.7, '#2BA58F', '#F4EEE2'], [0.55, 0.22, 0.5, '#7A5CD6', '#FFD23F']] as const) {
        const R = 52 * s;
        for (let k = 0; k < 5; k++) {
          ctx.fillStyle = k % 2 ? a : b;
          ctx.beginPath();
          ctx.ellipse(x * W, y * H, R * (1 - k * 0.2), R * 1.12, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#6B4A3A';
        ctx.fillRect(x * W - 9 * s, y * H + R * 1.3, 18 * s, 14 * s);
      }
    }
    // a title strip
    const title = {coast: 'SUNNY COAST', peaks: 'MOUNTAIN AIR', city: 'CITY NIGHTS', balloons: 'FLY HIGH'}[kind];
    ctx.fillStyle = 'rgba(20,16,30,0.82)';
    ctx.fillRect(0, H * 0.06, W, H * 0.11);
    ctx.fillStyle = '#FFF4DE';
    ctx.font = `800 ${Math.round(W * 0.13)}px "${FONTS.caption}"`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, W / 2, H * 0.115);
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#F4EEE2';
    ctx.strokeRect(0, 0, W, H);
  }).tex;
}

/** A long shop fascia: name in the middle, an icon on its left. */
function fascia(name: string, bg: string, ink: string, icon: 'cup' | 'book' | 'bag') {
  const W = 2048;
  const H = 104;
  return canvasTexture(W, H, ctx => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = mix(bg, '#000000', 0.25);
    ctx.fillRect(0, H - 10, W, 10);
    ctx.fillStyle = ink;
    ctx.font = `800 66px "${FONTS.caption}"`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    (ctx as any).letterSpacing = '6px';
    ctx.fillText(name, W / 2 + 40, H / 2);
    const tw = ctx.measureText(name).width;
    const ix = W / 2 - tw / 2 - 40;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    if (icon === 'cup') {
      ctx.beginPath();
      ctx.moveTo(ix - 30, 38);
      ctx.lineTo(ix - 24, 78);
      ctx.lineTo(ix + 6, 78);
      ctx.lineTo(ix + 12, 38);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ix + 16, 54, 9, -1.4, 1.4);
      ctx.stroke();
      for (const k of [-16, 0]) {
        ctx.beginPath();
        ctx.moveTo(ix + k, 30);
        ctx.quadraticCurveTo(ix + k + 8, 22, ix + k, 14);
        ctx.stroke();
      }
    } else if (icon === 'book') {
      ctx.beginPath();
      ctx.moveTo(ix - 34, 30);
      ctx.quadraticCurveTo(ix - 16, 24, ix, 34);
      ctx.quadraticCurveTo(ix + 16, 24, ix + 34, 30);
      ctx.lineTo(ix + 34, 78);
      ctx.quadraticCurveTo(ix + 16, 72, ix, 80);
      ctx.quadraticCurveTo(ix - 16, 72, ix - 34, 78);
      ctx.closePath();
      ctx.moveTo(ix, 34);
      ctx.lineTo(ix, 80);
      ctx.stroke();
    } else {
      ctx.strokeRect(ix - 26, 40, 52, 40);
      ctx.beginPath();
      ctx.arc(ix, 40, 14, Math.PI, 0);
      ctx.stroke();
    }
  }).tex;
}

/** A departures screen: header, rows of times, places and status. */
function departures(W = 256, H = 448) {
  const rows: [string, string, string][] = [
    ['17:40', 'COAST', 'BOARDING'],
    ['17:55', 'LAKES', 'ON TIME'],
    ['18:05', 'CAPITAL', 'ON TIME'],
    ['18:20', 'ISLANDS', 'ON TIME'],
    ['18:35', 'NORTH', 'DELAYED'],
    ['18:50', 'HIGHLANDS', 'ON TIME'],
    ['19:10', 'BAY CITY', 'ON TIME'],
    ['19:25', 'VALLEY', 'ON TIME'],
  ];
  return canvasTexture(W, H, ctx => {
    ctx.fillStyle = '#121A33';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#FFD23F';
    ctx.fillRect(0, 0, W, 46);
    ctx.fillStyle = '#121A33';
    ctx.font = `700 30px "${FONTS.tape}"`;
    ctx.textBaseline = 'middle';
    ctx.fillText('DEPARTURES', 12, 25);
    rows.forEach(([t, p, s], i) => {
      const y = 76 + i * 46;
      ctx.fillStyle = i % 2 ? '#18223F' : '#1D2848';
      ctx.fillRect(0, y - 20, W, 40);
      ctx.font = `600 22px "${FONTS.tape}"`;
      ctx.fillStyle = '#F4EEE2';
      ctx.fillText(t, 10, y);
      ctx.fillText(p, 72, y);
      ctx.fillStyle = s === 'DELAYED' ? '#FF8A5B' : s === 'BOARDING' ? '#7CF0A6' : '#9DB4C8';
      ctx.font = `700 18px "${FONTS.tape}"`;
      ctx.fillText(s, 178, y);
    });
  }).tex;
}

/** Text on a plain board (name plate, taxi sign...). */
function plate(text: string, bg: string, ink: string, W = 512, H = 128, size = 64) {
  return canvasTexture(W, H, ctx => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = ink;
    ctx.font = `800 ${size}px "${FONTS.tape}"`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    (ctx as any).letterSpacing = `${size * 0.08}px`;
    ctx.fillText(text, W / 2, H / 2 + 2);
  }).tex;
}

/** Asphalt with fine aggregate. */
function asphaltTexture() {
  const r = prng(41);
  const W = 256;
  const {tex} = canvasTexture(W, W, ctx => {
    ctx.fillStyle = '#5F616B';
    ctx.fillRect(0, 0, W, W);
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = r() > 0.5 ? '#575962' : '#696B75';
      ctx.fillRect(r() * W, r() * W, 2, 2);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** A building facade: rows of windows (the window texture doubles as the dusk glow map). */
function facade(cols: number, rows: number, wall: string, glass: string, lit: number, seed: number) {
  const W = cols * 32;
  const H = rows * 40;
  const r = prng(seed);
  const on: boolean[] = [];
  for (let i = 0; i < cols * rows; i++) on.push(r() < lit);
  const draw = (night: boolean) => (ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = night ? '#000000' : wall;
    ctx.fillRect(0, 0, W, H);
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const lit = on[y * cols + x];
        ctx.fillStyle = night ? (lit ? '#FFD9A0' : '#000000') : glass;
        ctx.fillRect(x * 32 + 6, y * 40 + 8, 20, 24);
      }
  };
  return {map: canvasTexture(W, H, draw(false)).tex, glow: canvasTexture(W, H, draw(true)).tex};
}

// ------------------------------------------------------------------ the dressing
export interface StandKit {
  /** Cones at the wingtips and tail (hide while the stand's airliner taxis in). */
  cones: THREE.Object3D;
  /** The tug and its carts parked beside the stand. */
  train: THREE.Object3D;
}

export function dressAirport(world: World, ap: Airport, accent: string) {
  const A = AIR;
  const H = A.hall;
  const root = new THREE.Group();
  world.root.add(root);
  /** Static pieces: outlined and shadowed together at the end. */
  const set = new THREE.Group();
  root.add(set);
  const b = new Batch();
  const r = prng(2024);

  const MAT = {
    steel: toon('#B9C0CC', {shade: 'crisp', highlight: 0.25, rim: 0.8}),
    dark: toon('#2C3040', {shade: 'crisp'}),
    frame: toon('#3D4252', {shade: 'crisp', rim: 0.6}),
    white: toon('#F3F0EA', {shade: 'crisp', rim: 0.5}),
    wood: toon('#B88A5A', {shade: 'crisp', rim: 0.5}),
    woodDark: toon('#6E4E3A', {shade: 'crisp', rim: 0.4}),
    soil: toon('#4A3B30', {shade: 'soft'}),
    planter: toon('#5E6470', {shade: 'crisp', rim: 0.5}),
    trunk: toon('#6B5040', {shade: 'soft', rim: 0.4}),
    leaf: AIRFIELD.foliage.map(c => toon(c, {shade: 'soft', rim: 0.7, low: 0.3})),
    accent: toon(accent, {shade: 'crisp', rim: 0.5}),
    seat: toon('#3F6E8C', {shade: 'crisp', rim: 0.6}),
    cone: toon('#F2782B', {shade: 'crisp', rim: 0.6}),
    coneBand: toon('#F4F1EA', {shade: 'crisp'}),
  };
  const GOODS = ['#E2475B', '#3E7BE0', '#F2C230', '#2BA58F', '#7A5CD6', '#F08A2E', '#F4F1EA', '#9CD3E8', '#C8553D', '#6A8F4E'].map(c => toon(c, {shade: 'crisp', rim: 0.5}));

  // ================================================================ pier
  const SHOPS = [
    {x: -33.5, name: 'COFFEE', bg: '#5B3A2E', ink: '#F6E7CF', wall: '#EADBC6', icon: 'cup' as const, extra: 'cafe'},
    {x: -76.5, name: 'NEWS & BOOKS', bg: '#2E4A7A', ink: '#F4EEE2', wall: '#DCE3EC', icon: 'book' as const, extra: 'rack'},
    {x: -119.5, name: 'TRAVEL SHOP', bg: '#2A8C86', ink: '#F4EEE2', wall: '#DDEBE6', icon: 'bag' as const, extra: 'fridge'},
  ];
  /** Cafe seats for extras to sit on (S1): seat point and facing yaw. */
  const cafeSeats: {x: number; z: number; yaw: number}[] = [];
  for (const sh of SHOPS) {
    const w = 12;
    const h = 3.1;
    const z1 = A.pier.hw - 0.2;
    const z0 = z1 - 3.0;
    const zc = (z0 + z1) / 2;
    const wallM = toon(sh.wall, {shade: 'soft', rim: 0.2});
    const bgM = toon(sh.bg, {shade: 'crisp', rim: 0.4});
    b.box(wallM, w, h, 0.2, sh.x, h / 2, z1 - 0.1);
    for (const k of [-1, 1]) b.box(bgM, 0.25, h, 3.0, sh.x + (k * w) / 2, h / 2, zc);
    b.box(bgM, w + 0.3, 0.3, 3.2, sh.x, h + 0.15, zc);
    // the fascia: name on the walkway (north) face
    const sign = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.62, 0.14), [bgM, bgM, bgM, bgM, bgM, lightbox(fascia(sh.name, sh.bg, sh.ink, sh.icon), 0.35)]);
    sign.position.set(sh.x, h - 0.02, z0 - 0.08);
    set.add(sign);
    // a warm strip light under the fascia
    const strip = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, 0.05, 0.16), glow('#FFE7BE', 0.9));
    strip.position.set(sh.x, h - 0.42, z0 + 0.25);
    strip.userData.noOutline = true;
    set.add(strip);
    // shelves of goods on the back wall
    for (const y of [0.5, 1.0, 1.5, 2.0]) {
      b.box(MAT.white, w - 0.8, 0.05, 0.46, sh.x, y, z1 - 0.45);
      let x = sh.x - w / 2 + 0.6;
      while (x < sh.x + w / 2 - 0.7) {
        const iw = 0.12 + r() * 0.2;
        const ih = 0.14 + r() * 0.26;
        b.box(GOODS[Math.floor(r() * GOODS.length)], iw, ih, 0.22 + r() * 0.1, x + iw / 2, y + 0.025 + ih / 2, z1 - 0.45);
        x += iw + 0.03;
      }
    }
    for (let x = sh.x - w / 2 + 0.4; x <= sh.x + w / 2 - 0.39; x += (w - 0.8) / 4) b.box(MAT.white, 0.06, 2.1, 0.46, x, 1.05, z1 - 0.45);
    // the counter, a till and a small screen
    b.box(bgM, 3.2, 0.55, 0.75, sh.x + 3.4, 0.275, z0 + 1.1);
    b.box(MAT.dark, 3.35, 0.05, 0.85, sh.x + 3.4, 0.575, z0 + 1.1);
    b.box(MAT.dark, 0.32, 0.2, 0.26, sh.x + 2.4, 0.7, z0 + 1.15);
    if (sh.extra === 'cafe') {
      // an espresso machine and a chalk menu over the counter
      b.box(MAT.steel, 0.7, 0.42, 0.4, sh.x + 4.2, 0.81, z0 + 1.2);
      b.box(MAT.dark, 0.72, 0.06, 0.42, sh.x + 4.2, 1.05, z0 + 1.2);
      const menu = panel(2.6, 0.9, lightbox(plate('ESPRESSO  ·  LATTE  ·  TEA', '#2A2B2F', '#F6E7CF', 1024, 256, 64), 0.3));
      menu.position.set(sh.x + 3.4, 2.45, z1 - 0.22);
      menu.rotation.y = Math.PI;
      set.add(menu);
      // cafe tables with two chairs each, out on the terrazzo
      for (const tx of [-4.6, -2.0, 0.6]) {
        const x = sh.x + tx;
        const z = z0 - 1.55;
        b.cyl(MAT.dark, 0.2, 0.2, 0.02, x, 0.01, z, 16);
        b.cyl(MAT.dark, 0.035, 0.035, 0.42, x, 0.22, z, 8);
        b.cyl(MAT.white, 0.33, 0.33, 0.03, x, 0.44, z, 20);
        for (const k of [-1, 1]) {
          const cx = x + k * 0.58;
          b.box(MAT.accent, 0.34, 0.04, 0.34, cx, 0.26, z);
          b.box(MAT.accent, 0.04, 0.32, 0.34, cx + k * 0.17, 0.42, z);
          for (const [lx, lz] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) b.box(MAT.dark, 0.03, 0.25, 0.03, cx + lx, 0.125, z + lz);
          cafeSeats.push({x: cx, z, yaw: k < 0 ? Math.PI / 2 : -Math.PI / 2});
        }
      }
    } else if (sh.extra === 'rack') {
      // a magazine rack out front
      const covers = canvasTexture(512, 256, ctx => {
        ctx.fillStyle = '#3D4252';
        ctx.fillRect(0, 0, 512, 256);
        const cols = ['#E2475B', '#3E7BE0', '#F2C230', '#2BA58F', '#7A5CD6', '#F08A2E', '#F4F1EA', '#9CD3E8'];
        for (let row = 0; row < 2; row++)
          for (let k = 0; k < 6; k++) {
            ctx.fillStyle = cols[(row * 5 + k * 3) % cols.length];
            ctx.fillRect(10 + k * 84, 12 + row * 124, 74, 108);
            ctx.fillStyle = 'rgba(20,16,30,0.6)';
            ctx.fillRect(16 + k * 84, 22 + row * 124, 50, 10);
            ctx.fillRect(16 + k * 84, 90 + row * 124, 36, 6);
          }
      }).tex;
      const rack = panel(1.8, 0.9, toon('#ffffff', {map: covers, shade: 'soft', rim: 0}));
      rack.position.set(sh.x - 3.6, 0.55, z0 - 0.55);
      rack.rotation.set(-0.35, Math.PI, 0);
      set.add(rack);
      b.box(MAT.dark, 1.85, 0.06, 0.5, sh.x - 3.6, 0.08, z0 - 0.45);
    } else {
      // a drinks fridge, lit inside
      const bottles = canvasTexture(256, 384, ctx => {
        ctx.fillStyle = '#DDF2F8';
        ctx.fillRect(0, 0, 256, 384);
        const cols = ['#E2475B', '#3E7BE0', '#F2C230', '#2BA58F', '#F08A2E', '#7A5CD6'];
        for (let row = 0; row < 4; row++) {
          ctx.fillStyle = '#B9C0CC';
          ctx.fillRect(0, 88 + row * 94, 256, 6);
          for (let k = 0; k < 7; k++) {
            ctx.fillStyle = cols[(row + k) % cols.length];
            ctx.fillRect(14 + k * 34, 30 + row * 94, 22, 58);
            ctx.fillRect(20 + k * 34, 18 + row * 94, 10, 14);
          }
        }
      }).tex;
      b.box(MAT.white, 1.2, 1.7, 0.7, sh.x - 4.3, 0.85, z0 + 0.5);
      const door = panel(1.0, 1.45, lightbox(bottles, 0.6));
      door.position.set(sh.x - 4.3, 0.85, z0 + 0.14);
      door.rotation.y = Math.PI;
      set.add(door);
    }
  }

  // planters, benches and a departures totem along the north glass between the holdrooms
  const depTex = departures();
  for (const xc of [-33.5, -76.5, -119.5]) {
    const z = -A.pier.hw + 1.4;
    b.box(MAT.planter, 9, 0.45, 0.85, xc, 0.225, z);
    b.box(MAT.soil, 8.8, 0.04, 0.7, xc, 0.46, z);
    for (let i = 0; i < 14; i++) {
      const x = xc - 4.1 + i * 0.63 + (r() - 0.5) * 0.2;
      b.blob(MAT.leaf[i % 3], 0.32 + r() * 0.16, x, 0.68 + r() * 0.12, z + (r() - 0.5) * 0.25);
    }
    for (const k of [-1, 1]) {
      const tx = xc + k * 3.4;
      b.cyl(MAT.trunk, 0.05, 0.08, 1.7, tx, 0.85 + 0.4, z, 8);
      b.blob(MAT.leaf[1], 0.62, tx, 2.15, z, 0.9);
      b.blob(MAT.leaf[2], 0.44, tx + 0.3, 2.55, z + 0.1, 0.9);
      b.blob(MAT.leaf[0], 0.42, tx - 0.32, 1.85, z - 0.1, 0.9);
    }
    for (const k of [-1, 1]) {
      const bx = xc + k * 1.6;
      b.box(MAT.wood, 2.2, 0.08, 0.45, bx, 0.27, z + 1.5);
      for (const l of [-0.85, 0.85]) b.box(MAT.frame, 0.08, 0.23, 0.38, bx + l, 0.115, z + 1.5);
    }
    // the totem faces east (people walking from the hall, and the hook shot, see it)
    const tx = xc + 5.6;
    b.box(MAT.dark, 0.3, 2.3, 0.9, tx, 1.15, z + 1.4);
    const scr = panel(0.78, 1.36, new THREE.MeshBasicMaterial({map: depTex}));
    scr.position.set(tx + 0.155, 1.45, z + 1.4);
    scr.rotation.y = Math.PI / 2;
    set.add(scr);
  }

  // terrazzo inlay bands across the walkway under each roof rib, edged with darker pinstripes
  {
    const bandM = toon('#D3C2AA', {shade: 'soft', rim: 0, cache: false});
    const pinM = toon('#A58E73', {shade: 'soft', rim: 0, cache: false});
    for (const m of [bandM, pinM]) {
      m.polygonOffset = true;
      m.polygonOffsetFactor = -1;
      m.polygonOffsetUnits = -2;
    }
    const bands: THREE.BufferGeometry[] = [];
    const pins: THREE.BufferGeometry[] = [];
    const strip = (x: number, w: number, list: THREE.BufferGeometry[]) => {
      const g = new THREE.PlaneGeometry(w, 10.8);
      g.rotateX(-Math.PI / 2);
      g.translate(x, 0.024, 0);
      list.push(g);
    };
    for (let x = A.pier.x0 + 4.75; x < A.pier.x1; x += 9.5) {
      strip(x, 0.9, bands);
      for (const k of [-1, 1]) strip(x + k * 0.56, 0.08, pins);
    }
    for (const [list, mat] of [[bands, bandM], [pins, pinM]] as const) {
      const mesh = new THREE.Mesh(mergeGeometries(list, false)!, mat);
      mesh.userData.noOutline = true;
      mesh.userData.floor = true;
      mesh.receiveShadow = true;
      root.add(mesh);
    }
  }

  // ================================================================ hall
  const KINDS: PosterKind[] = ['coast', 'peaks', 'city', 'balloons'];
  const posterTex = KINDS.map(k => poster(k));
  const posterMat = posterTex.map(t => lightbox(t, 0.45));
  // columns with a light-box poster on each face (shafts above the boxes vanish in the cutaways)
  const shafts: THREE.Mesh[] = [];
  let pi = 0;
  for (const x of [7, 21.5, 35.5, 49.5, 63])
    for (const z of [3, 14]) {
      b.box(MAT.frame, 1.1, 2.6, 1.1, x, 1.3, z);
      b.box(MAT.white, 1.16, 0.1, 1.16, x, 2.65, z);
      for (let f = 0; f < 4; f++) {
        const a = (f * Math.PI) / 2;
        const p = panel(0.92, 2.3, posterMat[(pi + f) % 4]);
        p.position.set(x + Math.sin(a) * 0.556, 1.3, z + Math.cos(a) * 0.556);
        p.rotation.y = a;
        set.add(p);
      }
      pi++;
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, H.h - 2.7, 20), MAT.white);
      s.position.set(x, 2.7 + (H.h - 2.7) / 2, z);
      set.add(s);
      shafts.push(s);
    }
  // big posters on the east wall, facing into the hall
  for (const [z, k] of [[-14, 1], [-3, 3], [8, 0], [19, 2]] as const) {
    const p = panel(3.0, 5.25, posterMat[k]);
    p.position.set(H.x1 - 0.11, 3.9, z);
    p.rotation.y = -Math.PI / 2;
    set.add(p);
    b.box(MAT.frame, 0.1, 5.45, 3.2, H.x1 - 0.05, 3.9, z);
  }
  // trolleys: nested rows by the exits
  const trolley = (x: number, z: number, yaw: number) => {
    const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw);
    const T = (lx: number, ly: number, lz: number) => V(lx, ly, lz).applyQuaternion(q).add(V(x, 0, z));
    const add = (mat: THREE.Material, g: THREE.BufferGeometry, lx: number, ly: number, lz: number, rx = 0, rz = 0) => {
      const m = new THREE.Matrix4().compose(T(lx, ly, lz), q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz))), V(1, 1, 1));
      b.add(mat, g, m);
    };
    add(MAT.steel, new THREE.BoxGeometry(0.5, 0.035, 0.66), 0, 0.13, 0);
    add(MAT.steel, new THREE.BoxGeometry(0.46, 0.09, 0.02), 0, 0.18, 0.33);
    add(MAT.steel, new THREE.BoxGeometry(0.44, 0.4, 0.015), 0, 0.45, -0.36, -0.12);
    for (const sx of [-0.23, 0.23]) b.rod(MAT.steel, T(sx, 0.13, -0.32), T(sx, 0.8, -0.42), 0.017, 6);
    b.rod(MAT.accent, T(-0.29, 0.81, -0.43), T(0.29, 0.81, -0.43), 0.028, 8);
    for (const [wx, wz] of [[-0.2, -0.26], [0.2, -0.26], [-0.2, 0.26], [0.2, 0.26]]) add(MAT.dark, new THREE.CylinderGeometry(0.05, 0.05, 0.03, 10), wx, 0.05, wz, 0, Math.PI / 2);
  };
  for (const [x0, n] of [[41, 16], [8.6, 14]] as const)
    for (let i = 0; i < n; i++) trolley(x0 + i * 0.34, H.z1 - 1.3, -Math.PI / 2);
  // benches back to back in the south of the hall
  const pan = new THREE.BoxGeometry(0.5, 0.07, 0.44);
  const backG = new THREE.BoxGeometry(0.5, 0.5, 0.07);
  for (const x0 of [17.6, 24.6])
    for (const [z, s] of [[9.4, 1], [10.5, -1]] as const) {
      for (let i = 0; i < 8; i++) {
        const x = x0 + i * 0.52;
        b.add(MAT.seat, pan, M(x, 0.36, z));
        b.add(MAT.seat, backG, M(x, 0.62, z + s * 0.2, 0, s > 0 ? 0.18 : -0.18));
      }
      b.box(MAT.steel, 4.2, 0.06, 0.08, x0 + 1.82, 0.3, z);
      for (const lx of [x0 + 0.1, x0 + 3.6]) b.box(MAT.steel, 0.06, 0.34, 0.36, lx, 0.17, z);
    }

  // ================================================================ office
  const O = A.office;
  const of = ap.office;
  const OF = O.floor;
  const top = of.deskTop;
  // name plate on the desk front, facing the visitor's chair
  const np = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.075, 0.04), [MAT.woodDark, MAT.woodDark, MAT.woodDark, MAT.woodDark, toon('#ffffff', {map: plate('DUTY MANAGER', '#3A2E2A', '#F2C230', 512, 112, 58), shade: 'crisp', rim: 0.2}), MAT.woodDark]);
  np.position.set(of.deskX + 0.36, top + 0.04, of.deskZ + 0.36);
  np.rotation.x = -0.35;
  set.add(np);
  // desk lamp at the back-left corner: base, two arms, a shade with a warm bulb. Its own group,
  // so a close-up can leave it out of frame (S2 looks past it at the in-tray).
  const lamp = new THREE.Group();
  const lampM = toon('#2F6F78', {shade: 'crisp', rim: 0.7, highlight: 0.3});
  const rodMesh = (mat: THREE.Material, a: THREE.Vector3, c: THREE.Vector3, rad: number) => {
    const d = c.clone().sub(a);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, d.length(), 8), mat);
    m.position.copy(a).lerp(c, 0.5);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    return m;
  };
  const lb = V(of.deskX - 0.98, top, of.deskZ - 0.33);
  const lbase = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.025, 18), lampM);
  lbase.position.set(lb.x, lb.y + 0.012, lb.z);
  const j1 = lb.clone().add(V(0.06, 0.34, 0.02));
  const j2 = j1.clone().add(V(0.22, 0.04, 0.1));
  lamp.add(lbase, rodMesh(lampM, lb.clone().add(V(0, 0.02, 0)), j1, 0.012), rodMesh(lampM, j1, j2, 0.012));
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.12, 18, 1, true), toon('#2F6F78', {shade: 'crisp', rim: 0.7, side: THREE.DoubleSide}));
  shade.position.copy(j2).add(V(0.02, -0.05, 0.01));
  shade.rotation.z = -0.5;
  lamp.add(shade);
  outline(shadows(lamp), 2.0);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 8), glow('#FFE2A8', 1.6));
  bulb.position.copy(shade.position).add(V(0.02, -0.04, 0));
  bulb.userData.noOutline = true;
  lamp.add(bulb);
  root.add(lamp);
  // pen pot, keyboard, phone, a paper stack
  b.cyl(MAT.dark, 0.035, 0.032, 0.09, of.deskX + 0.98, top + 0.045, of.deskZ - 0.3, 12);
  for (const [dx, dz, c, t] of [[0, 0.01, 0, 0.15], [0.012, -0.008, 4, -0.18], [-0.01, -0.01, 2, 0.05]] as const)
    b.rod(GOODS[c], V(of.deskX + 0.98 + dx, top + 0.05, of.deskZ - 0.3 + dz), V(of.deskX + 0.98 + dx + t * 0.3, top + 0.17, of.deskZ - 0.3 + dz), 0.006, 6);
  b.box(toon('#3A3F4E', {shade: 'crisp', rim: 0.4}), 0.44, 0.018, 0.14, of.deskX + 0.12, top + 0.009, of.deskZ - 0.2, 0.05);
  b.box(MAT.dark, 0.17, 0.05, 0.2, of.deskX + 0.7, top + 0.025, of.deskZ + 0.22, -0.3);
  b.box(MAT.dark, 0.05, 0.03, 0.2, of.deskX + 0.65, top + 0.065, of.deskZ + 0.22, -0.3);
  for (let i = 0; i < 4; i++) b.box(MAT.white, 0.21, 0.006, 0.28, of.deskX + 0.95, top + 0.003 + i * 0.007, of.deskZ + 0.18, 0.1 + i * 0.06);
  // sticky notes peeking round the monitor's frame
  for (const [x, y, c] of [[0.37, 0.16, 2], [0.375, 0.06, 0], [-0.37, 0.18, 7]] as const) {
    const n = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.004), GOODS[c]);
    n.position.set(x, y, 0.03);
    n.rotation.z = (r() - 0.5) * 0.3;
    of.mon.add(n);
  }
  // a credenza under the window behind the manager: binders, a model airliner, a trophy, a plant
  const cz = O.z0 + 0.32;
  const cTop = OF + 0.5;
  b.box(MAT.woodDark, 6.0, 0.48, 0.44, of.deskX, OF + 0.24, cz);
  b.box(MAT.wood, 6.1, 0.03, 0.48, of.deskX, cTop + 0.005, cz);
  for (const k of [-2.25, -0.75, 0.75, 2.25]) b.box(MAT.wood, 1.35, 0.36, 0.01, of.deskX + k, OF + 0.25, cz + 0.225);
  [0, 1, 7, 4, 3, 0, 2].forEach((c, i) => b.box(GOODS[c], 0.07, 0.3, 0.24, of.deskX - 1.65 + i * 0.08, cTop + 0.15, cz, 0, 0, i === 6 ? 0.25 : 0));
  b.cyl(MAT.steel, 0.006, 0.006, 0.2, of.deskX + 0.95, cTop + 0.1, cz, 6);
  b.cyl(MAT.dark, 0.06, 0.07, 0.02, of.deskX + 0.95, cTop + 0.01, cz, 14);
  const mini = model(
    'plane-airliner',
    {
      body: toon('#F2EFE8', {shade: 'crisp', rim: 0.9}), belly: toon('#A9B3C4', {shade: 'crisp', rim: 0.8}), wing: toon('#C8CDD6', {shade: 'crisp', rim: 0.8}),
      tail: toon(accent, {shade: 'crisp', rim: 0.9}), logo: toon('#2F6F78', {shade: 'crisp'}), engine: toon('#E9E6DF', {shade: 'crisp', rim: 0.9}),
      intake: toon('#30333E', {shade: 'crisp'}), glass: toon('#1E2638', {shade: 'crisp'}), window: toon('#26304A', {shade: 'crisp'}),
      door: toon('#DCD8CF', {shade: 'crisp'}), gear: toon('#9AA0AA', {shade: 'crisp'}), tyre: toon('#22232A', {shade: 'soft'}),
    },
    {line: 1.6},
  );
  mini.scale.setScalar(0.013);
  mini.position.set(of.deskX + 0.95, cTop + 0.17, cz);
  mini.rotation.set(0.1, 2.3, 0);
  root.add(mini);
  b.cyl(toon('#F0B53C', {shade: 'crisp', rim: 1.0, highlight: 0.4}), 0.055, 0.03, 0.09, of.deskX - 0.55, cTop + 0.12, cz, 14);
  b.box(MAT.dark, 0.09, 0.06, 0.09, of.deskX - 0.55, cTop + 0.03, cz);
  b.cyl(toon('#C4704A', {shade: 'crisp'}), 0.09, 0.07, 0.15, of.deskX + 1.9, cTop + 0.075, cz, 14);
  b.blob(MAT.leaf[1], 0.15, of.deskX + 1.9, cTop + 0.25, cz);
  b.blob(MAT.leaf[2], 0.1, of.deskX + 1.97, cTop + 0.35, cz + 0.02);
  // roller blinds part-way down in the bays either side of the manager
  const blindM = toon('#EFE3CC', {shade: 'soft', rim: 0.3});
  for (const x of [3, 7]) {
    b.box(blindM, 1.9, 1.15, 0.015, x, O.ceil - 0.6, H.z0 + 0.12);
    b.box(MAT.frame, 1.92, 0.04, 0.04, x, O.ceil - 1.17, H.z0 + 0.12);
  }
  // a pin board beside the wall map (behind the manager in S11) and a clock above the map
  const pins = canvasTexture(384, 336, ctx => {
    ctx.fillStyle = '#C79A64';
    ctx.fillRect(0, 0, 384, 336);
    const rr = prng(9);
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = rr() > 0.5 ? '#B98A55' : '#D3A874';
      ctx.fillRect(rr() * 384, rr() * 336, 3, 3);
    }
    const notes: [number, number, number, number, string][] = [
      [20, 24, 110, 130, '#FFF4C2'], [148, 18, 96, 96, '#9CD3E8'], [262, 30, 100, 120, '#F4F1EA'],
      [30, 180, 120, 96, '#FFB8A8'], [170, 140, 150, 170, '#F4F1EA'], [292, 190, 74, 110, '#B8E8C8'],
    ];
    for (const [x, y, w, h, c] of notes) {
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate((rr() - 0.5) * 0.12);
      ctx.fillStyle = 'rgba(40,24,10,0.25)';
      ctx.fillRect(-w / 2 + 4, -h / 2 + 5, w, h);
      ctx.fillStyle = c;
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.fillStyle = 'rgba(31,43,69,0.55)';
      for (let l = 0; l < 4; l++) ctx.fillRect(-w / 2 + 10, -h / 2 + 22 + l * 18, w * (0.5 + rr() * 0.3), 4);
      ctx.fillStyle = '#E2475B';
      ctx.beginPath();
      ctx.arc(0, -h / 2 + 8, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }).tex;
  const pinMesh = panel(0.92, 0.8, toon('#ffffff', {map: pins, shade: 'soft', rim: 0}));
  pinMesh.position.set(O.x0 + 0.035, OF + 2.12, of.mapCentre.z - 1.18);
  pinMesh.rotation.y = Math.PI / 2;
  set.add(pinMesh);
  b.box(MAT.woodDark, 0.03, 0.86, 0.98, O.x0 + 0.015, OF + 2.12, of.mapCentre.z - 1.18);
  const clockFace = canvasTexture(256, 256, ctx => {
    ctx.fillStyle = '#FBF8F1';
    ctx.beginPath();
    ctx.arc(128, 128, 126, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E1A2B';
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      ctx.save();
      ctx.translate(128 + Math.sin(a) * 104, 128 - Math.cos(a) * 104);
      ctx.rotate(a);
      ctx.fillRect(-4, -12, 8, 24);
      ctx.restore();
    }
    // ten to six
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#1E1A2B';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.sin(Math.PI * 1.95) * 0, 128 + 62);
    ctx.stroke();
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.sin(-Math.PI / 3) * 92, 128 - Math.cos(-Math.PI / 3) * 92);
    ctx.stroke();
  }).tex;
  const wallClock = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 32), [MAT.dark, toon('#ffffff', {map: clockFace, shade: 'crisp', rim: 0.2}), MAT.dark]);
  wallClock.rotation.z = -Math.PI / 2;
  wallClock.rotation.y = 0;
  wallClock.position.set(O.x0 + 0.04, OF + 2.66, of.mapCentre.z);
  set.add(wallClock);

  // ================================================================ apron
  const RED = toon('#C84B3C', {shade: 'soft', rim: 0, side: THREE.DoubleSide});
  const line = (x0: number, z0: number, x1: number, z1: number, w = 0.25) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const g = new THREE.PlaneGeometry(len, w);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, RED);
    m.position.set((x0 + x1) / 2, 0.032, (z0 + z1) / 2);
    m.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    m.userData.noOutline = true;
    m.userData.floor = true;
    m.receiveShadow = true;
    root.add(m);
  };
  const kits: StandKit[] = [];
  const tugSkin = {
    paint: toon('#F2C230', {shade: 'crisp', rim: 0.8}), seat: toon('#2C3040', {shade: 'crisp'}), trim: toon('#3D4252', {shade: 'crisp'}),
    lamp: toon('#FFF4D6', {shade: 'crisp'}), tyre: toon('#22232A', {shade: 'soft'}), rim: toon('#B9C0CC', {shade: 'crisp'}),
  };
  const cartSkin = {bed: toon('#5B6577', {shade: 'crisp', rim: 0.6}), frame: toon('#3D4252', {shade: 'crisp'}), canopy: toon('#2E6FA8', {shade: 'crisp', rim: 0.7}), tyre: toon('#22232A', {shade: 'soft'})};
  const coneG = new THREE.ConeGeometry(0.22, 0.62, 14);
  const bandG = new THREE.CylinderGeometry(0.118, 0.142, 0.12, 14);
  const baseG = new THREE.BoxGeometry(0.42, 0.04, 0.42);
  const linkCarpet = toon('#3E5378', {shade: 'soft', rim: 0.2});
  const linkLight = glow('#FFF1D6', 1.4);
  const ADS: PosterKind[] = ['balloons', 'peaks', 'city', 'coast'];
  for (const g of ap.gates) {
    const s = g.side;
    const st = g.stand;
    // the link corridor behind the doorway (airport.ts: walls at x +-1.24, 0.05..2.25 m out)
    {
      const gx = g.door.x;
      const zc = g.door.z + s * 1.15;
      const cp = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.012, 2.15), linkCarpet);
      cp.position.set(gx, 0.026, zc);
      cp.userData.noOutline = true;
      cp.userData.floor = true;
      cp.receiveShadow = true;
      root.add(cp);
      const lt = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, 1.9), linkLight);
      lt.position.set(gx, 2.77, zc);
      lt.userData.noOutline = true;
      root.add(lt);
      [-1, 1].forEach((k, i) => {
        const tex = poster(ADS[(g.n - 1 + i * 2) % 4], 320, 400);
        const ad = panel(1.3, 1.62, lightbox(tex, 0.55));
        ad.position.set(gx + k * 1.135, 1.45, zc);
        ad.rotation.y = -k * Math.PI / 2;
        root.add(ad);
        b.box(MAT.frame, 0.04, 1.74, 1.42, gx + k * 1.16, 1.45, zc);
      });
    }
    // the equipment restraint box round the stand
    const zA = s * 18.0;
    const zB = s * 50.5;
    const xl = st.x - 16;
    const xr = Math.min(st.x + 16, -0.5);
    line(xl, zA, xr, zA);
    line(xl, zB, xr, zB);
    line(xl, zA, xl, zB);
    line(xr, zA, xr, zB);
    // the stand number, painted beside the lead-in line
    const num = canvasTexture(256, 256, ctx => {
      ctx.fillStyle = '#E9C64A';
      ctx.font = `800 220px "${FONTS.caption}"`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(g.n), 128, 140);
    }).tex;
    const dec = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 4.5), new THREE.MeshBasicMaterial({map: num, transparent: true, depthWrite: false, color: '#D9CFA8'}));
    dec.rotation.x = -Math.PI / 2;
    dec.rotation.z = s < 0 ? Math.PI : 0;
    dec.position.set(st.x - 4, 0.034, s * 56);
    dec.renderOrder = 2;
    dec.userData.noOutline = true;
    root.add(dec);
    // cones at both wingtips and the tail
    const cones = new THREE.Group();
    const dir = -s;
    for (const [dx, dz] of [[-15.2, -3.5], [15.2, -3.5], [0, -17.2]]) {
      const cg = new THREE.Group();
      const c = new THREE.Mesh(coneG, MAT.cone);
      c.position.y = 0.33;
      const band = new THREE.Mesh(bandG, MAT.coneBand);
      band.position.y = 0.36;
      band.userData.noOutline = true;
      const base = new THREE.Mesh(baseG, MAT.cone);
      base.position.y = 0.02;
      cg.add(c, band, base);
      cg.position.set(st.x + dx, 0, st.z + dir * dz);
      cones.add(cg);
    }
    outline(shadows(cones), 1.8);
    root.add(cones);
    // a tug and two carts parked on the stand's right side, near the pier
    const train = new THREE.Group();
    const tug = model('veh-tug', tugSkin, {line: 2.2});
    const carts = [model('veh-cart', cartSkin, {line: 2.2}), model('veh-cart', cartSkin, {line: 2.2})];
    const yaw = s < 0 ? -Math.PI / 2 : Math.PI / 2;
    const tz = s * 15.9;
    tug.position.set(st.x + s * 6.0, 0, tz);
    tug.rotation.y = yaw;
    carts.forEach((c, i) => {
      c.position.set(st.x + s * (8.8 + i * 3.0), 0, tz);
      c.rotation.y = yaw;
    });
    train.add(tug, ...carts);
    if (st.x + s * 14 < -0.5) root.add(train);
    kits.push({cones, train});
  }

  // ================================================================ landside
  const LX0 = 11;
  const asph = asphaltTexture();
  const pave = (x0: number, x1: number, z0: number, z1: number, y: number, tex: THREE.Texture, tile: number, color = '#ffffff') => {
    const s = slab(x0, x1, z0, z1, y, tex, tile, color);
    const m = s.material as THREE.Material;
    m.polygonOffset = true;
    m.polygonOffsetFactor = -1;
    m.polygonOffsetUnits = -2;
    root.add(s);
    return s;
  };
  // kerbside pavement, the road, the median, the car park
  pave(LX0, 420, H.z1 + 0.2, 29.5, 0.02, concreteTexture(), 3, '#F6F1E8');
  pave(LX0, 420, 29.5, 41.5, 0.018, asph, 4);
  pave(LX0, 420, 45.0, 47.0, 0.02, concreteTexture(), 3, '#F6F1E8');
  pave(24, 134, 47, 100, 0.018, asph, 4);
  world.grass?.mask(2, LX0, 24, 420, 47);
  world.grass?.mask(3, 22, 47, 136, 102);
  b.box(MAT.white, 420 - LX0, 0.16, 0.3, (LX0 + 420) / 2, 0.08, 29.5);
  b.box(MAT.white, 420 - LX0, 0.16, 0.3, (LX0 + 420) / 2, 0.08, 41.5);
  // lane dashes and the painted TAXI bay at the kerb
  const paintW = toon('#F4F1EA', {shade: 'soft', rim: 0});
  for (const z of [33.5, 37.5]) for (let x = LX0 + 2; x < 420; x += 6) b.box(paintW, 3, 0.01, 0.16, x + 1.5, 0.03, z);
  const taxiWord = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({map: plate('TAXI', 'rgba(0,0,0,0)', '#F4F1EA', 512, 128, 110), transparent: true, depthWrite: false, color: '#D8D4CC'}));
  taxiWord.rotation.x = -Math.PI / 2;
  taxiWord.position.set(46, 0.034, 31.5);
  taxiWord.renderOrder = 2;
  taxiWord.userData.noOutline = true;
  root.add(taxiWord);
  // the fence between the apron and the landside
  for (let z = 25; z <= 100; z += 3) b.cyl(MAT.frame, 0.04, 0.04, 2.0, LX0 - 1, 1.0, z, 6);
  b.box(MAT.frame, 0.05, 0.05, 76, LX0 - 1, 1.98, 62.5);
  const mesh = canvasTexture(64, 64, ctx => {
    ctx.strokeStyle = 'rgba(70,76,92,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(64, 64);
    ctx.moveTo(64, 0);
    ctx.lineTo(0, 64);
    ctx.stroke();
  }).tex;
  mesh.wrapS = mesh.wrapT = THREE.RepeatWrapping;
  mesh.repeat.set(76 / 0.6, 2 / 0.6);
  const fence = panel(76, 2, new THREE.MeshBasicMaterial({map: mesh, transparent: true, depthWrite: false, side: THREE.DoubleSide}));
  fence.rotation.y = Math.PI / 2;
  fence.position.set(LX0 - 1, 1.0, 62.5);
  root.add(fence);
  // car park bays: white lines, rows of parked cars (instanced: body and cabin in one mesh)
  // rows of bays (centre z, cars face +1 south / -1 north toward their aisle)
  const rowsZ: [number, number][] = [[51.4, 1], [62.8, -1], [67.2, 1], [78.6, -1], [83.0, 1], [94.4, -1]];
  for (const [z] of rowsZ) for (let x = 26; x <= 132; x += 2.3) b.box(paintW, 0.1, 0.01, 4.4, x, 0.026, z);
  const carGeo = (() => {
    const parts: THREE.BufferGeometry[] = [];
    const col = (g: THREE.BufferGeometry, c: THREE.Color) => {
      const n = g.toNonIndexed();
      n.deleteAttribute('uv');
      const cs: number[] = [];
      for (let i = 0; i < n.attributes.position.count; i++) cs.push(c.r, c.g, c.b);
      n.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
      return n;
    };
    const white = new THREE.Color('#ffffff');
    const glass = new THREE.Color('#2A3348');
    const tyre = new THREE.Color('#1F2127');
    parts.push(col(new THREE.BoxGeometry(1.5, 0.5, 3.4).translate(0, 0.45, 0), white));
    parts.push(col(new THREE.BoxGeometry(1.32, 0.46, 1.8).translate(0, 0.92, 0.15), glass));
    parts.push(col(new THREE.BoxGeometry(1.36, 0.06, 1.7).translate(0, 1.16, 0.15), white));
    for (const [x, z] of [[-0.72, -1.1], [0.72, -1.1], [-0.72, 1.1], [0.72, 1.1]]) parts.push(col(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 12).rotateZ(Math.PI / 2).translate(x, 0.3, z), tyre));
    return mergeGeometries(parts, false)!;
  })();
  const PAINTS = ['#E2475B', '#3E7BE0', '#F2C230', '#F4F1EA', '#2BA58F', '#7A5CD6', '#F08A2E', '#5B6577', '#22283A', '#9CD3E8', '#F4F1EA', '#B9C0CC'];
  const slots: {x: number; z: number; yaw: number}[] = [];
  for (const [z, f] of rowsZ)
    for (let x = 27.15; x <= 131; x += 2.3) if (r() < 0.72) slots.push({x, z: z + f * 0.15, yaw: (f > 0 ? Math.PI : 0) + (r() - 0.5) * 0.08});
  const parked = new THREE.InstancedMesh(carGeo, toon('#ffffff', {vertexColors: true, shade: 'crisp', rim: 0.6, cache: false}), slots.length);
  slots.forEach((p, i) => {
    parked.setMatrixAt(i, M(p.x, 0, p.z, p.yaw));
    parked.setColorAt(i, new THREE.Color(PAINTS[Math.floor(r() * PAINTS.length)]));
  });
  parked.castShadow = true;
  parked.receiveShadow = true;
  root.add(parked);
  // a parking garage beyond the car park and a hotel tower to the south-east
  const gw = 46;
  for (let f = 0; f < 4; f++) {
    b.box(MAT.white, gw, 0.5, 20, 46, f * 3.2 + 0.25, 114);
    b.box(toon('#E6DDCF', {shade: 'soft', rim: 0.2}), gw + 0.2, 0.9, 20.2, 46, f * 3.2 + 0.95, 114);
  }
  for (let x = 24; x <= 68; x += 7.3) b.box(MAT.white, 0.5, 12.8, 0.5, x, 6.4, 104.2);
  b.box(toon('#D9CFC0', {shade: 'soft', rim: 0.2}), 6, 15, 6, 72, 7.5, 108);
  const hotelF = facade(12, 14, '#EADBC6', '#3A4A66', 0.55, 7);
  const hotelM = toon('#ffffff', {map: hotelF.map, shade: 'soft', rim: 0.3, cache: false});
  hotelM.emissive = new THREE.Color('#ffffff');
  hotelM.emissiveMap = hotelF.glow;
  hotelM.emissiveIntensity = 0;
  const hotel = new THREE.Mesh(new THREE.BoxGeometry(22, 34, 14), [hotelM, hotelM, toon('#D9CFC0', {shade: 'soft'}), hotelM, hotelM, hotelM]);
  hotel.position.set(118, 17, 122);
  set.add(hotel);
  b.box(toon('#C8553D', {shade: 'crisp', rim: 0.5}), 22.6, 1.4, 14.6, 118, 34.7, 122);
  // trees on the median and round the car park; lamps on the median
  const nature = new THREE.Group();
  root.add(nature);
  let seed = 3;
  const plant = (x: number, z: number, h: number, kind: 'broad' | 'tall') => {
    const t = tree(AIRFIELD, h, seed++, kind);
    t.position.set(x, 0, z);
    nature.add(t);
  };
  for (let x = 16; x < 300; x += 11) plant(x, 43.25, 4.2 + ((seed * 37) % 10) / 6, 'broad');
  for (let z = 52; z < 100; z += 9) plant(138, z, 4.6 + ((seed * 37) % 10) / 6, seed % 3 ? 'broad' : 'tall');
  for (let x = 30; x < 132; x += 12) plant(x, 102.5, 4.4, 'broad');
  const lamps: THREE.Group[] = [];
  for (let x = 22; x < 300; x += 22) {
    const l = lampPost(6.2, true);
    l.position.set(x, 0, 43.25);
    l.rotation.y = Math.PI / 2;
    lamps.push(l);
    root.add(l);
  }
  const bulbs: THREE.Mesh[] = [];
  for (const l of lamps) l.traverse(o => (o as THREE.Mesh).isMesh && !o.userData.isOutline && (o as THREE.Mesh).material instanceof THREE.MeshBasicMaterial && bulbs.push(o as THREE.Mesh));
  const bulbOn = bulbs[0]?.material as THREE.Material;
  const bulbOff = toon('#F2EEE4', {shade: 'crisp'});
  // taxis waiting at the kerb outside the exit doors
  const roofSign = plate('TAXI', '#22283A', '#F2C230', 256, 96, 64);
  const taxis: Car[] = [];
  for (const x of [41, 46.6, 52.2]) {
    const c = car('sedan', '#F2C230', {line: 2});
    c.group.scale.setScalar(0.8);
    c.group.position.set(x, 0, 31.4);
    c.group.rotation.y = Math.PI / 2;
    const sg = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.24, 0.3), [MAT.dark, MAT.dark, MAT.dark, MAT.dark, toon('#ffffff', {map: roofSign, shade: 'crisp', rim: 0.2}), toon('#ffffff', {map: roofSign, shade: 'crisp', rim: 0.2})]);
    sg.position.set(0, c.size.y + 0.1, 0.2);
    sg.rotation.y = Math.PI / 2;
    c.group.add(sg);
    root.add(c.group);
    taxis.push(c);
  }
  // cars driving west along the kerb road (a loop: in at the east, out at the fence)
  const LOOP = 260;
  // phases chosen so a car crosses behind the crowd in S9 and behind the hero in S15, and every
  // wrap (x = LX0 + 2) happens while the road is off camera
  const traffic = ([[12, 'hatch', '#3E7BE0', 35.5], [64, 'suv', '#F4F1EA', 39.5], [109, 'sedan', '#E2475B', 35.5], [162, 'hatch', '#2BA58F', 39.5], [217, 'sedan', '#5B6577', 35.5]] as const).map(([x0, kind, paint, z]) => {
    const c = car(kind, paint, {line: 2});
    c.group.scale.setScalar(0.8);
    c.group.rotation.y = Math.PI / 2;
    root.add(c.group);
    return {c, x0, z};
  });
  const V_CAR = 6.5;

  // one outline and shadow pass over the static set
  b.build(set);
  outline(set, 2.0);
  shadows(set, true, true);
  set.traverse(o => {
    const mm = o as THREE.Mesh;
    if (mm.isMesh && (mm.userData.floor || mm.userData.noOutline)) mm.castShadow = false;
  });
  for (const s of shafts) ap.roof.push(s);

  const update = (t: number) => {
    for (const {c, x0, z} of traffic) {
      const d = (((x0 + V_CAR * t) % LOOP) + LOOP) % LOOP;
      const x = LX0 + 2 + LOOP - d;
      c.group.position.set(x, 0, z);
      c.group.visible = x < LX0 + 4 + LOOP - 6;
      c.roll(V_CAR * t);
    }
  };
  /** Street lamps, car lights and the hotel's windows on (dusk) or off. */
  const dusk = (on: boolean) => {
    for (const bl of bulbs) bl.material = on ? bulbOn : bulbOff;
    for (const {c} of traffic) c.setLights(on ? 1 : 0);
    for (const c of taxis) c.setLights(on ? 0.4 : 0);
    hotelM.emissiveIntensity = on ? 1.0 : 0;
  };
  dusk(false);
  return {root, kits, cafeSeats, lamp, update, dusk, traffic: traffic.map(x => x.c)};
}

export type Dressing = ReturnType<typeof dressAirport>;
