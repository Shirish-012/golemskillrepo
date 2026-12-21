// The carriage (slow-train): a saloon that rides the line, so the real world streams past its
// windows (wheat, masts, hedges, the tunnel's lamps). Bays of four around tables, low-backed
// Sculta seats sized for the cast, luggage racks, a light strip, LED displays at both ends, and
// the story's props: the router, phones, a laptop, wine. Local frame: floor at y 0, +z is the
// direction of travel, +x the right-hand (sun-side) wall. The hero sits at the right window of
// bay 0, facing forward.
import * as THREE from 'three';
import {rider} from '@kit/world/cast';
import {World} from '@kit/world/env';
import {Mascot} from '@kit/world/mascot';
import {model} from '@kit/world/models';
import {canvasTexture, outline, shadows, toon} from '@kit/world/toon';
import {FONTS} from '@kit/theme';
import {LAMP, LAMP_X, LAMP_Y, LINE} from './line';

export const CAB = {
  half: 1.62,
  len: 16,
  sill: 0.58,
  head: 1.42,
  winW: 1.6,
  pitch: 2.05,
  wallTop: 1.8,
  ceil: 2.14,
  /** Floor height above the rail top. */
  floor: 1.02,
  /** Seat pair centres: left, right. */
  pairX: [-0.94, 0.98] as const,
  table: 0.52,
};
const C = CAB;
const BAYS = [-3, -2, -1, 0, 1, 2, 3].map(k => k * C.pitch);

export type ScreenMode = 'off' | 'nosignal' | 'bars' | 'chat' | 'video';

export interface Seat {
  x: number;
  z: number;
  yaw: number;
}

/** A seat in a bay: side L/R, bay index (-3..3), facing forward (+z) or back, window or aisle. */
export function seat(side: 'L' | 'R', bay: number, forward = true, window = true): Seat {
  const px = C.pairX[side === 'L' ? 0 : 1];
  const out = side === 'L' ? -1 : 1;
  const x = px + (window ? out : -out) * 0.31;
  const zc = bay * C.pitch;
  return forward ? {x, z: zc - 0.62 - 0.04, yaw: 0} : {x, z: zc + 0.62 + 0.04, yaw: Math.PI};
}

// ------------------------------------------------------------------ canvases
function drawPhone(ctx: CanvasRenderingContext2D, mode: ScreenMode, t: number, accent: string) {
  const W = 144;
  const H = 288;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (mode === 'off') {
    ctx.fillStyle = '#0B0D12';
    ctx.fillRect(0, 0, W, H);
    return;
  }
  const dark = mode === 'nosignal';
  g.addColorStop(0, dark ? '#1A2233' : '#2A3D66');
  g.addColorStop(1, dark ? '#0E1320' : '#4C3D73');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // status bar: signal bars (left), wifi (right), clock
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 15px ${FONTS.caption}`;
  ctx.textAlign = 'center';
  ctx.fillText('14:32', W / 2, 20);
  for (let i = 0; i < 4; i++) {
    const h = 4 + i * 3;
    ctx.globalAlpha = dark ? 0.28 : 1;
    ctx.fillRect(12 + i * 6, 20 - h, 4, h);
  }
  ctx.globalAlpha = 1;
  if (dark) {
    ctx.strokeStyle = '#FF5A6A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(12, 8);
    ctx.lineTo(34, 22);
    ctx.moveTo(34, 8);
    ctx.lineTo(12, 22);
    ctx.stroke();
    // a crossed-out signal glyph and the words
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(W / 2, 118, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FF5A6A';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(W / 2, 118, 30, 0, Math.PI * 2);
    ctx.moveTo(W / 2 - 21, 97);
    ctx.lineTo(W / 2 + 21, 139);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 21px ${FONTS.caption}`;
    ctx.fillText('NO', W / 2, 190);
    ctx.fillText('SERVICE', W / 2, 214);
    // a spinner that never finishes
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    const a = t * 5;
    ctx.arc(W / 2, 252, 10, a, a + 4.2);
    ctx.stroke();
    return;
  }
  // wifi fan (top right)
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(W - 22, 22, 4 + i * 5, -Math.PI * 0.75, -Math.PI * 0.25);
    ctx.stroke();
  }
  if (mode === 'video') {
    drawFilm(ctx, 8, 40, W - 16, 120, t);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(8, 172, (W - 16) * ((t * 0.05) % 1), 5);
    return;
  }
  // chat: bubbles that arrive over time
  const n = mode === 'chat' ? Math.min(6, Math.floor(t * 1.6) + 1) : 0;
  const lines = [
    [0, 'on the train!'],
    [1, 'wifi works?'],
    [0, 'flying by'],
    [1, 'send the deck'],
    [0, 'sent'],
    [1, 'legend'],
  ] as const;
  let y = 52;
  ctx.font = `700 14px ${FONTS.caption}`;
  ctx.textAlign = 'left';
  for (let i = 0; i < n; i++) {
    const [me, text] = lines[i];
    const w = ctx.measureText(text).width + 18;
    const x = me ? 10 : W - 10 - w;
    ctx.fillStyle = me ? 'rgba(255,255,255,0.92)' : accent;
    ctx.beginPath();
    ctx.roundRect(x, y, w, 26, 11);
    ctx.fill();
    ctx.fillStyle = me ? '#1E1A2B' : '#10261A';
    ctx.fillText(text, x + 9, y + 18);
    y += 36;
  }
}

/** A tiny looping cartoon: hills, a sun, a bouncing round friend (laptop and phone videos). */
function drawFilm(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, t: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#5FB4F0');
  sky.addColorStop(1, '#FFD9A0');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#FFF1B8';
  ctx.beginPath();
  ctx.arc(x + w * 0.78, y + h * 0.3, h * 0.13, 0, Math.PI * 2);
  ctx.fill();
  for (const [k, col, amp] of [[0.6, '#7FC46A', 0.08], [0.75, '#4E9A55', 0.06]] as const) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      ctx.lineTo(x + u * w, y + h * (k - amp * Math.sin(u * 9 + t * (k > 0.7 ? 1.6 : 0.8))));
    }
    ctx.lineTo(x + w, y + h);
    ctx.fill();
  }
  const bx = x + w * (0.3 + 0.2 * Math.sin(t * 1.3));
  const by = y + h * 0.62 - Math.abs(Math.sin(t * 4.2)) * h * 0.25;
  ctx.fillStyle = '#FFF4DE';
  ctx.beginPath();
  ctx.arc(bx, by, h * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1E1A2B';
  ctx.beginPath();
  ctx.arc(bx - h * 0.035, by - h * 0.01, h * 0.015, 0, Math.PI * 2);
  ctx.arc(bx + h * 0.035, by - h * 0.01, h * 0.015, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDisplay(ctx: CanvasRenderingContext2D, top: string, bottom: string) {
  ctx.fillStyle = '#0A0B10';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#FFB547';
  ctx.shadowColor = '#FF9A1F';
  ctx.shadowBlur = 10;
  ctx.font = `800 52px ${FONTS.caption}`;
  ctx.textAlign = 'center';
  ctx.fillText(top, 256, 58);
  ctx.font = `700 36px ${FONTS.caption}`;
  ctx.fillText(bottom, 256, 108);
  ctx.shadowBlur = 0;
  // dot-matrix grille
  ctx.fillStyle = 'rgba(10,11,16,0.55)';
  for (let x = 0; x < 512; x += 4) ctx.fillRect(x, 0, 1, 128);
  for (let y = 0; y < 128; y += 4) ctx.fillRect(0, y, 512, 1);
}

// ------------------------------------------------------------------ the saloon
export interface Screen {
  mesh: THREE.Mesh;
  mode: ScreenMode;
  t0: number;
  draw: (t: number) => void;
  set(mode: ScreenMode, t?: number): void;
}

export interface Cabin {
  group: THREE.Group;
  riders: Mascot[];
  hero: Mascot;
  router: THREE.Group;
  phone: THREE.Group;
  laptop: THREE.Group;
  bottle: THREE.Group;
  glasses: THREE.Group[];
  /** Every phone: held up to its owner's face ('hand', lift 0 lap .. 1 face), or lying on the table. */
  phones: {g: THREE.Group; screen: Screen; owner: Mascot; hold: 'hand' | 'table' | 'none'; lift: number}[];
  /** What the hero's hands do this frame: hold the phone, type, raise a glass, or rest. */
  heroTask: 'phone' | 'laptop' | 'glass' | 'rest';
  /** 0 glass on the table .. 1 raised in a toast. */
  toast: number;
  heroScreen: Screen;
  laptopScreen: Screen;
  /** Light the saloon: 0 = daylight only, 1 = lamps on (tunnel, dusk). */
  setLamps(v: number): void;
  /** Router LED: 0 off, 1 on (blinks). */
  led: number;
  display(top: string, bottom: string): void;
  /**
   * Ride: the saloon's centre is at world z0 at time t0 and runs at v m/s in direction `dir`
   * (+1: toward +z on the right-hand track; -1: toward -z on the left-hand track, turned round).
   */
  drive(z0: number, v: number, t0: number, dir?: 1 | -1): void;
  dir: 1 | -1;
  z(t: number): number;
  /** Cabin-local point to world at time t. */
  w(p: THREE.Vector3Like, t?: number): THREE.Vector3;
  update(t: number): void;
}

export function buildCabin(world: World, accent: string): Cabin {
  const group = new THREE.Group();
  const shell = new THREE.Group();
  const wall = toon('#EDE4D6', {shade: 'soft', rim: 0.25});
  const panel = toon('#958D80', {shade: 'soft', rim: 0.1});
  const dark = toon('#4A5060', {shade: 'crisp', rim: 0.4});
  const carpet = toon('#3E4C63', {shade: 'soft', rim: 0});
  const aisle = toon('#56657E', {shade: 'soft', rim: 0});
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z);
    shell.add(b);
    return b;
  };
  // floor, aisle runner
  box(C.half * 2 + 0.2, 0.1, C.len, carpet, 0, -0.05, 0).userData.noOutline = true;
  box(0.62, 0.01, C.len - 0.2, aisle, 0.02, 0.005, 0).userData.noOutline = true;
  // side walls with window openings
  const winZ = BAYS;
  for (const s of [-1, 1]) {
    const x = s * (C.half + 0.04);
    box(0.08, C.sill, C.len, wall, x, C.sill / 2, 0);
    box(0.08, C.wallTop - C.head, C.len, wall, x, (C.head + C.wallTop) / 2, 0);
    const edges = [-C.len / 2, ...winZ.flatMap(z => [z - C.winW / 2, z + C.winW / 2]), C.len / 2];
    for (let i = 0; i < edges.length; i += 2) {
      const z0 = edges[i];
      const z1 = edges[i + 1];
      box(0.08, C.head - C.sill, z1 - z0, wall, x, (C.sill + C.head) / 2, (z0 + z1) / 2);
    }
    // window frames and sills
    const frame = new THREE.Shape();
    const rr = (sh: THREE.Shape | THREE.Path, w: number, h: number, r: number) => {
      sh.moveTo(-w / 2 + r, -h / 2);
      sh.lineTo(w / 2 - r, -h / 2);
      sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
      sh.lineTo(w / 2, h / 2 - r);
      sh.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
      sh.lineTo(-w / 2 + r, h / 2);
      sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
      sh.lineTo(-w / 2, -h / 2 + r);
      sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    };
    rr(frame, C.winW + 0.16, C.head - C.sill + 0.16, 0.16);
    const hole = new THREE.Path();
    rr(hole, C.winW, C.head - C.sill, 0.11);
    frame.holes.push(hole);
    const fg = new THREE.ExtrudeGeometry(frame, {depth: 0.05, bevelEnabled: false, curveSegments: 6});
    for (const z of winZ) {
      const f = new THREE.Mesh(fg, dark);
      f.rotation.y = s * Math.PI / 2;
      f.position.set(s * (C.half - 0.01), (C.sill + C.head) / 2, z);
      shell.add(f);
      box(0.16, 0.035, C.winW + 0.1, dark, s * (C.half - 0.07), C.sill + 0.0175, z);
    }
    // coves, luggage racks with a rail and brackets
    const cove = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, C.len, 16, 1, true, s > 0 ? 0 : Math.PI * 1.5, Math.PI / 2), toon('#F6F1E8', {shade: 'soft', rim: 0.2, side: THREE.BackSide}));
    cove.rotation.x = Math.PI / 2;
    cove.position.set(s * (C.half - 0.38), C.wallTop, 0);
    cove.userData.noOutline = true;
    shell.add(cove);
    box(0.44, 0.03, C.len - 0.5, toon('#C9CDD6', {shade: 'crisp', rim: 0.6, highlight: 0.2}), s * (C.half - 0.24), 1.86, 0);
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, C.len - 0.5, 8), toon('#B9BEC8', {shade: 'crisp', rim: 1, highlight: 0.5}));
    lip.rotation.x = Math.PI / 2;
    lip.position.set(s * (C.half - 0.47), 1.88, 0);
    shell.add(lip);
    for (const z of winZ) box(0.42, 0.04, 0.04, dark, s * (C.half - 0.23), 1.83, z + C.pitch / 2);
  }
  // ceiling with a light strip
  box(C.half * 2 - 0.7, 0.06, C.len, panel, 0, C.ceil + 0.03, 0).userData.noOutline = true;
  const stripMat = new THREE.MeshBasicMaterial({color: new THREE.Color('#FFF1D6'), toneMapped: false});
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, C.len - 0.8), stripMat);
  strip.position.set(0, C.ceil - 0.01, 0);
  strip.userData.noOutline = true;
  shell.add(strip);
  // bulkheads with a glass door and an LED display above it
  const disp = canvasTexture(512, 128, ctx => drawDisplay(ctx, 'PARIS', '2H 15MIN'));
  const dispMat = new THREE.MeshBasicMaterial({map: disp.tex, toneMapped: false});
  for (const s of [-1, 1]) {
    const z = s * (C.len / 2 + 0.04);
    box(C.half - 0.42, C.ceil, 0.08, wall, -(C.half + 0.42) / 2, C.ceil / 2, z);
    box(C.half - 0.42, C.ceil, 0.08, wall, (C.half + 0.42) / 2, C.ceil / 2, z);
    box(0.84, C.ceil - 1.62, 0.08, wall, 0, (C.ceil + 1.62) / 2, z);
    const door = box(0.8, 1.6, 0.04, toon('#2E4152', {shade: 'crisp', rim: 0.5, highlight: 0.3, streaks: 0.5}), 0, 0.8, z);
    door.userData.noOutline = false;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.195), dispMat);
    sign.position.set(0, 1.86, z - s * 0.06);
    sign.rotation.y = s > 0 ? Math.PI : 0;
    sign.userData.noOutline = true;
    shell.add(sign);
    box(0.84, 0.24, 0.03, dark, 0, 1.86, z - s * 0.035).userData.noOutline = true;
  }
  shadows(shell, true, true);
  outline(shell, 2.2);
  group.add(shell);

  // seats and tables
  const seatSkin = {
    fabric: toon('#1F6F78', {shade: 'soft', rim: 0.5}),
    cover: toon('#F2EAD8', {shade: 'soft', rim: 0.4}),
    frame: toon('#3A3F4D', {shade: 'crisp', rim: 0.4}),
    metal: toon('#B9BEC8', {shade: 'crisp', rim: 0.8, highlight: 0.4}),
  };
  const tableSkin = {laminate: toon('#D9B78E', {shade: 'crisp', rim: 0.5, highlight: 0.18}), frame: seatSkin.frame};
  for (const zc of BAYS) {
    for (const [i, px] of C.pairX.entries()) {
      const fwd = model('prop-seat', seatSkin, {line: 2.2});
      fwd.position.set(px, 0, zc - 0.62);
      group.add(fwd);
      const back = model('prop-seat', seatSkin, {line: 2.2});
      back.position.set(px, 0, zc + 0.62);
      back.rotation.y = Math.PI;
      group.add(back);
      const tb = model('prop-table', tableSkin, {line: 2.2});
      tb.position.set(px, 0, zc);
      tb.rotation.y = i === 1 ? Math.PI : 0;
      group.add(tb);
    }
  }

  // riders: the hero at the right window of bay 0; the carriage filled around them
  const spots: Seat[] = [
    seat('R', 0, true, true),
    seat('L', 0, true, true),
    seat('R', -1, true, true),
    seat('L', -1, true, false),
    seat('L', 1, true, false),
    seat('L', 2, true, true),
    seat('R', 2, true, true),
    seat('L', -2, true, false),
  ];
  const riders: Mascot[] = [];
  for (const [k, sp] of spots.entries()) {
    const m = rider(k, {faceRes: k === 0 ? 2048 : 1024});
    m.at(sp.x, sp.z, sp.yaw);
    m.setPose('sit');
    group.add(m.root);
    riders.push(m);
  }
  const hero = riders[0];

  // props: phones (every rider but two), the router, the hero's laptop, wine
  const phoneSkin = () => ({case: toon('#2A2E3A', {shade: 'crisp', rim: 0.6, highlight: 0.3}), glass: toon('#0B0D12', {shade: 'crisp', rim: 0.3})});
  const mkScreen = (w: number, h: number, cw: number, chh: number, draw: (ctx: CanvasRenderingContext2D, mode: ScreenMode, t: number) => void): Screen => {
    const c = canvasTexture(cw, chh, ctx => draw(ctx, 'off', 0));
    const mat = new THREE.MeshBasicMaterial({map: c.tex, toneMapped: false, color: new THREE.Color(0.86, 0.86, 0.86)});
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.userData.noOutline = true;
    const scr: Screen = {
      mesh,
      mode: 'off',
      t0: 0,
      draw: t => {
        draw(c.ctx, scr.mode, Math.max(0, t - scr.t0));
        c.tex.needsUpdate = true;
      },
      set(mode, t = 0) {
        scr.mode = mode;
        scr.t0 = t;
        scr.draw(t);
      },
    };
    return scr;
  };
  const makePhone = () => {
    const g = new THREE.Group();
    const body = model('prop-phone', phoneSkin(), {line: 1.6});
    body.rotation.x = Math.PI / 2; // screen toward the group's +z, top up
    g.add(body);
    const scr = mkScreen(0.07, 0.14, 144, 288, (ctx, mode, t) => drawPhone(ctx, mode, t, accent));
    scr.mesh.position.set(0, 0, 0.0125);
    g.add(scr.mesh);
    return {g, screen: scr};
  };
  const phones: Cabin['phones'] = [];
  riders.forEach((m, i) => {
    if (i === 6) return;
    const p = makePhone();
    group.add(p.g);
    p.screen.set('nosignal');
    phones.push({g: p.g, screen: p.screen, owner: m, hold: 'hand', lift: 0.5 + ((i * 37) % 10) / 40});
  });
  const heroPhone = phones[0];

  const ledMat = toon('#2E5E44', {shade: 'crisp', rim: 0.3, emissive: '#5CFF9A', emissiveIntensity: 0});
  const router = model('prop-router', {shell: toon('#F4F3EF', {shade: 'crisp', rim: 0.7, highlight: 0.3}), dark: toon('#30333D', {shade: 'crisp', rim: 0.5}), led: ledMat}, {line: 2.0, bare: ['led']});
  const routerG = new THREE.Group();
  routerG.add(router);
  router.rotation.y = -Math.PI / 2; // LEDs toward the aisle (-x)
  routerG.position.set(C.pairX[1] + 0.14, C.table, 0.12);
  group.add(routerG);

  const laptopG = new THREE.Group();
  const laptop = model('prop-laptop', {case: toon('#C9CDD6', {shade: 'crisp', rim: 0.8, highlight: 0.3}), keys: toon('#2A2C33', {shade: 'crisp', rim: 0.3}), glass: toon('#0B0D12', {shade: 'crisp', rim: 0.3})}, {line: 1.8});
  laptopG.add(laptop);
  const laptopScreen = mkScreen(0.272, 0.182, 256, 172, (ctx, mode, t) => {
    if (mode === 'off') {
      ctx.fillStyle = '#0B0D12';
      ctx.fillRect(0, 0, 256, 172);
      return;
    }
    drawFilm(ctx, 0, 0, 256, 172, t);
  });
  // the lid's inner face (see models/cabin.mjs LAPTOP: hinge at the back, open 108 deg)
  laptopScreen.mesh.position.set(0, 0.114 + 0.003, -0.137 + 0.001);
  laptopScreen.mesh.rotation.x = -0.314;
  laptopG.add(laptopScreen.mesh);
  laptopG.rotation.y = Math.PI;
  laptopG.position.set(C.pairX[1] + 0.22, C.table, -0.1);
  laptopG.visible = false;
  group.add(laptopG);

  const bottle = new THREE.Group();
  bottle.add(model('prop-bottle', {bottle: toon('#24503A', {shade: 'crisp', rim: 1.0, highlight: 0.45}), label: toon('#F4EAD2', {shade: 'soft', rim: 0.4}), foil: toon('#8E1F3A', {shade: 'crisp', rim: 0.8, highlight: 0.3})}, {line: 1.8}));
  bottle.position.set(C.pairX[1] + 0.36, C.table, 0.16);
  bottle.scale.setScalar(0.0001);
  group.add(bottle);
  const glassSkin = {clear: toon('#E4F1FA', {shade: 'crisp', rim: 1.2, highlight: 0.6, transparent: true, opacity: 0.55}), wine: toon('#8E1438', {shade: 'crisp', rim: 0.7, highlight: 0.4})};
  const glasses: THREE.Group[] = [];
  for (const sp of spots) {
    const g = new THREE.Group();
    g.add(model('prop-wineglass', glassSkin, {line: 1.6}));
    const fwd = sp.yaw === 0 ? 1 : -1;
    g.position.set(sp.x + (sp.x > 0 ? -0.06 : 0.06), C.table, sp.z + fwd * 0.42);
    g.scale.setScalar(0.0001);
    group.add(g);
    glasses.push(g);
  }

  // light: three warm ceiling lamps for the tunnel, a cool screen glow on the hero's face, and
  // the tunnel's passing wall lamps (one moving light snapped to the nearest lamp)
  const lamps = [-5, 0, 5].map(z => {
    const l = new THREE.PointLight('#FFE0B5', 0, 8, 1.0);
    l.position.set(0, 1.3, z);
    group.add(l);
    return l;
  });
  const glow = new THREE.PointLight('#BFE3FF', 0, 1.4, 1.5);
  group.add(glow);
  const passing = new THREE.PointLight('#FFD39A', 0, 9, 1.4);
  world.root.add(passing);

  let drive = {z0: 0, v: 0, t0: 0};
  let dir: 1 | -1 = 1;
  let now = 0;
  const zAt = (t: number) => drive.z0 + dir * drive.v * (t - drive.t0);
  const y0 = LINE.rail + C.floor;
  const x0 = () => LINE.tracks[dir === 1 ? 1 : 0];
  const place = (t: number) => {
    group.position.set(x0(), y0, zAt(t));
    group.rotation.y = dir === 1 ? 0 : Math.PI;
    group.updateMatrixWorld(true);
  };
  world.root.add(group);
  let lampsOn = 0;

  // ---------------------------------------------------------------- hands and held props
  const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const tableTop = C.table + 0.001;
  const heroGlass = () => glasses[0];
  const glassHome = glasses[0].position.clone();
  function hands(t: number) {
    group.updateMatrixWorld(true);
    for (const p of phones) {
      const m = p.owner;
      if (p.hold === 'none') {
        p.g.visible = false;
        continue;
      }
      p.g.visible = true;
      if (p.hold === 'table') continue;
      if (m === hero && cab.heroTask !== 'phone') continue;
      // in front of the chest, raised toward the face by `lift`, screen turned to the eyes
      const u = p.lift + Math.sin(t * 1.3 + m.root.position.z) * 0.01;
      const at = m.root.localToWorld(V3(0.02, 0.5 + 0.12 * u, 0.25 + 0.03 * u));
      const eye = m.root.localToWorld(V3(0, 0.98, 0.18));
      p.g.position.copy(group.worldToLocal(at.clone()));
      p.g.lookAt(group.localToWorld(group.worldToLocal(eye.clone())));
      p.g.updateMatrixWorld(true);
      m.reachTo('L', p.g.localToWorld(V3(-0.048, -0.03, -0.012)));
      m.reachTo('R', p.g.localToWorld(V3(0.048, -0.03, -0.012)));
    }
    if (cab.heroTask === 'laptop') {
      laptopG.updateMatrixWorld(true);
      const k = Math.sin(t * 13) * 0.012;
      hero.reachTo('L', laptopG.localToWorld(V3(-0.07, 0.03 + Math.max(0, k), 0.05)));
      hero.reachTo('R', laptopG.localToWorld(V3(0.07, 0.03 + Math.max(0, -k), 0.06)));
    } else if (cab.heroTask === 'glass') {
      const g = heroGlass();
      const lift = cab.toast;
      const raised = hero.root.localToWorld(V3(0.12, 0.86, 0.3));
      const home = group.localToWorld(glassHome.clone());
      g.position.copy(group.worldToLocal(home.lerp(raised, lift)));
      g.updateMatrixWorld(true);
      hero.reachTo('R', g.localToWorld(V3(0, 0.075, 0)));
    }
    void tableTop;
  }

  const cab: Cabin = {
    group,
    riders,
    hero,
    router: routerG,
    phone: heroPhone.g,
    laptop: laptopG,
    bottle,
    glasses,
    phones,
    heroScreen: heroPhone.screen,
    laptopScreen,
    led: 0,
    heroTask: 'phone',
    toast: 0,
    setLamps(v) {
      lampsOn = v;
      for (const l of lamps) l.intensity = v * 0.6;
      stripMat.color.set('#FFF1D6').multiplyScalar(0.5 + v * 0.45);
    },
    display(top, bottom) {
      drawDisplay(disp.ctx, top, bottom);
      disp.tex.needsUpdate = true;
    },
    drive(z0, v, t0, d) {
      drive = {z0, v, t0};
      if (d) dir = cab.dir = d;
      place(now);
    },
    dir: 1,
    z: zAt,
    w(p, t) {
      return new THREE.Vector3(x0() + dir * p.x, y0 + p.y, zAt(t ?? now) + dir * p.z);
    },
    update(t) {
      now = t;
      place(t);
      hands(t);
      // the train's sway: a slow roll and a little bounce on every rider
      riders.forEach((m, i) => {
        m.body.rotation.z = Math.sin(t * 1.7 + i) * 0.012;
        m.body.position.y = Math.abs(Math.sin(t * 9 + i * 0.7)) * 0.004;
      });
      // LED: steady with a data flicker when on
      ledMat.emissiveIntensity = cab.led * (2.2 + 0.8 * Math.sin(t * 31) * Math.sin(t * 7.3));
      for (const p of phones) if (p.screen.mode === 'nosignal' || p.screen.mode === 'chat' || p.screen.mode === 'video') p.screen.draw(t);
      if (laptopScreen.mode !== 'off') laptopScreen.draw(t);
      // the hero's screen glow follows whichever screen is lit
      const lit = laptopG.visible && laptopScreen.mode !== 'off' ? laptopScreen.mesh : heroPhone.screen.mode !== 'off' ? heroPhone.screen.mesh : null;
      if (lit) {
        const p = lit.getWorldPosition(new THREE.Vector3());
        glow.position.copy(group.worldToLocal(p).add(new THREE.Vector3(0, 0.05, -0.08)));
        glow.intensity = heroPhone.screen.mode === 'nosignal' && !laptopG.visible ? 0.2 : 0.45;
      } else glow.intensity = 0;
      // inside the bore: the nearest wall lamp on the right sweeps light through the windows
      const zc = group.position.z;
      const inBore = zc < LINE.portalZ - 4;
      if (inBore && lampsOn > 0) {
        const k = Math.round((LINE.portalZ - 12 - zc) / LAMP);
        const lz = LINE.portalZ - 12 - k * LAMP;
        passing.position.set(dir * (LAMP_X - 0.25), LAMP_Y, lz);
        passing.intensity = 7 * lampsOn;
      } else passing.intensity = 0;
    },
  };
  cab.setLamps(0);
  place(0);
  return cab;
}
