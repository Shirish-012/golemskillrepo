// The people of long-walk, on the kit mascot rig: travellers (the hero with her yellow suitcase,
// a crowd in everyday clothes with backpacks, totes and cabin rollers), baggage handlers in
// hi-vis vests with ear defenders, and the duty manager (blazer, tie, lanyard).
//
// Motion here is a pure function of time, so crowds can be scrubbed, looped and re-rendered:
//   gait(m, d, amp)        the walk cycle for distance walked d (m)
//   along(path, d)         a point and heading at distance d along a floor polyline
//   fidget(m, t, kind, ph) standing impatiently: shift, watch, tap, cross, hips, phone
import * as THREE from 'three';
import {Outfit, mix} from '@kit/theme';
import {SKIN, blazer, dress, hair, jumper, skirt, tee} from '@kit/world/cast';
import {Garment, Mascot, MascotOptions} from '@kit/world/mascot';
import {model} from '@kit/world/models';
import {canvasTexture, outline, shadows, toon} from '@kit/world/toon';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const HEAD_Y = 0.27;
const fill = (ctx: CanvasRenderingContext2D, c: string) => {
  ctx.fillStyle = c;
  ctx.fillRect(0, 0, 512, 256);
};

// ------------------------------------------------------------------ garments (512 x 256, chest at x 256)
/** Hi-vis vest over a work shirt: orange panels, a zip line, silver reflective bands. */
const hiVis: Garment = (ctx, f) => {
  fill(ctx, f.hoodie);
  ctx.fillStyle = '#F2782B';
  // the vest wraps the body below the shoulders; the shirt shows at the neck and armholes
  ctx.beginPath();
  ctx.moveTo(0, 40);
  ctx.lineTo(200, 30);
  ctx.lineTo(240, 0);
  ctx.lineTo(272, 0);
  ctx.lineTo(312, 30);
  ctx.lineTo(512, 40);
  ctx.lineTo(512, 256);
  ctx.lineTo(0, 256);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#D9DEE6';
  for (const y of [150, 200]) ctx.fillRect(0, y, 512, 16);
  for (const x of [206, 292]) ctx.fillRect(x, 8, 14, 142);
  ctx.fillStyle = mix('#F2782B', '#000000', 0.25);
  ctx.fillRect(254, 0, 4, 256);
};

/** A trench coat: lapels, buttons, a belt (the coat tails are a short skirt). */
const trench: Garment = (ctx, f) => {
  fill(ctx, f.hoodie);
  ctx.fillStyle = '#F5EFE4';
  ctx.beginPath();
  ctx.moveTo(220, 0);
  ctx.lineTo(292, 0);
  ctx.lineTo(256, 92);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = mix(f.hoodie, '#000000', 0.32);
  ctx.lineWidth = 5;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(256 + s * 52, 0);
    ctx.lineTo(256 + s * 8, 100);
    ctx.lineTo(256 + s * 8, 256);
    ctx.stroke();
  }
  ctx.fillStyle = mix(f.hoodie, '#000000', 0.25);
  ctx.fillRect(0, 168, 512, 18);
  ctx.fillStyle = f.scarf;
  ctx.fillRect(244, 164, 24, 26);
  ctx.fillStyle = mix(f.hoodie, '#000000', 0.4);
  for (const y of [118, 214]) {
    for (const x of [236, 276]) {
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
};

/** A zip-up hoodie (open over a tee). */
const zipHoodie: Garment = (ctx, f) => {
  fill(ctx, f.hoodie);
  ctx.fillStyle = f.scarf;
  ctx.fillRect(236, 0, 40, 256);
  ctx.fillStyle = mix(f.hoodie, '#000000', 0.25);
  ctx.fillRect(232, 0, 6, 256);
  ctx.fillRect(274, 0, 6, 256);
  ctx.fillRect(0, 226, 512, 30);
  ctx.beginPath();
  ctx.moveTo(150, 205);
  ctx.lineTo(226, 205);
  ctx.lineTo(226, 150);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(362, 205);
  ctx.lineTo(286, 205);
  ctx.lineTo(286, 150);
  ctx.closePath();
  ctx.fill();
};

/** A polo shirt: collar and a three-button placket. */
const polo: Garment = (ctx, f) => {
  fill(ctx, f.hoodie);
  ctx.fillStyle = mix(f.hoodie, '#ffffff', 0.25);
  ctx.beginPath();
  ctx.moveTo(200, 0);
  ctx.lineTo(312, 0);
  ctx.lineTo(290, 26);
  ctx.lineTo(256, 14);
  ctx.lineTo(222, 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = mix(f.hoodie, '#000000', 0.2);
  ctx.fillRect(250, 10, 12, 70);
  ctx.fillStyle = f.scarf;
  ctx.beginPath();
  ctx.arc(306, 70, 12, 0, Math.PI * 2);
  ctx.fill();
};

// ------------------------------------------------------------------ costume pieces (3D)
/** A full head of short hair: the kit's 'short' ring plus a crown cap (its 'short' is balding). */
function fullShort(m: Mascot, color: string) {
  hair(m, color, 'short');
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.318, 40, 14, 0, Math.PI * 2, 0, Math.PI * 0.29), toon(color, {shade: 'crisp', rim: 1, side: THREE.DoubleSide}));
  cap.position.y = HEAD_Y;
  cap.scale.set(1.04, 0.97, 1);
  m.head.add(cap);
}

/** Hair in a ponytail: the bob cap plus a tail that swings (returns the tail pivot). */
function ponytail(m: Mascot, color: string) {
  hair(m, color, 'bob');
  const mat = toon(color, {shade: 'crisp', rim: 1});
  const pivot = new THREE.Group();
  pivot.position.set(0, HEAD_Y + 0.2, -0.27);
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.24, 6, 14), mat);
  tail.scale.set(1, 1, 0.8);
  tail.position.set(0, -0.17, -0.05);
  tail.rotation.x = 0.35;
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 16), toon('#E2475B', {shade: 'crisp'}));
  tie.rotation.x = Math.PI / 2 + 0.35;
  tie.position.set(0, -0.02, -0.01);
  pivot.add(tail, tie);
  m.head.add(pivot);
  return pivot;
}

/** A backpack on the back of the torso, straps over the shoulders. */
function backpack(m: Mascot, color: string) {
  const mat = toon(color, {shade: 'crisp', rim: 0.8});
  const dark = toon(mix(color, '#000000', 0.3), {shade: 'crisp'});
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.14, 6, 14), mat);
  body.scale.set(1.15, 1, 0.62);
  body.position.set(0, 0.2, -0.22);
  const pocket = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.04, 6, 12), dark);
  pocket.scale.set(1.2, 1, 0.5);
  pocket.position.set(0, 0.12, -0.3);
  g.add(body, pocket);
  for (const s of [-1, 1]) {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.016, 6, 20, Math.PI * 1.1), dark);
    strap.rotation.set(0, Math.PI / 2, 0);
    strap.position.set(s * 0.1, 0.26, -0.02);
    g.add(strap);
  }
  m.torso.add(g);
}

/** A shoulder bag on the right hip with a strap across the chest. */
function shoulderBag(m: Mascot, color: string) {
  const mat = toon(color, {shade: 'crisp', rim: 0.8});
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.08), mat);
  bag.position.set(-0.22, 0.02, 0.02);
  bag.rotation.z = 0.1;
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.012, 6, 30), toon(mix(color, '#000000', 0.3), {shade: 'crisp'}));
  strap.rotation.set(0, 0, 0.75);
  strap.scale.set(1, 1, 0.75);
  strap.position.set(-0.02, 0.21, 0.02);
  m.torso.add(bag, strap);
}

/** An airport lanyard and ID card. */
function lanyard(m: Mascot, color: string) {
  const cord = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.01, 6, 30, Math.PI), toon(color, {shade: 'crisp'}));
  cord.rotation.set(Math.PI / 2 + 1.2, 0, Math.PI);
  cord.position.set(0, 0.36, 0.05);
  const {tex} = canvasTexture(64, 96, ctx => {
    ctx.fillStyle = '#F7F4EE';
    ctx.fillRect(0, 0, 64, 96);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 64, 22);
    ctx.fillStyle = '#9AA6B8';
    ctx.fillRect(12, 32, 40, 34);
    ctx.fillStyle = '#2C3040';
    ctx.fillRect(10, 74, 44, 6);
  });
  const card = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.11, 0.01), toon('#ffffff', {map: tex, shade: 'crisp'}));
  card.position.set(0, 0.2, 0.205);
  card.rotation.x = -0.12;
  m.torso.add(cord, card);
}

/** Work gloves: dark hands. */
function gloves(m: Mascot, color = '#3A3D48') {
  const mat = toon(color, {shade: 'crisp', rim: 0.6});
  for (const h of [m.hands.L, m.hands.R]) {
    h.material = mat;
    for (const c of h.children) if ((c as THREE.Mesh).isMesh && !c.userData.isOutline) (c as THREE.Mesh).material = mat;
  }
}

// ------------------------------------------------------------------ people
const base = (o: Partial<MascotOptions> & {outfit: Outfit}): MascotOptions => ({scarf: false, faceRes: 1024, line: 3, ...o});

export const HERO_COAT = '#2F8C97';

/** The hero: teal trench coat, ponytail, a cream tote; her checked case is the yellow one. */
export function hero() {
  let tail: THREE.Group | null = null;
  const m = new Mascot(
    base({
      outfit: dress(SKIN[2], HERO_COAT, '#2E3550', '#F4F1EA', '#F2C230'),
      garment: trench,
      faceRes: 2048,
      line: 3.2,
      extras: mm => {
        tail = ponytail(mm, '#3A2620');
        skirt(mm, HERO_COAT, mix(HERO_COAT, '#000000', 0.25), 0.3);
        shoulderBag(mm, '#EFE6D6');
      },
    }),
  );
  return {m, tail: tail as unknown as THREE.Group};
}

/** The duty manager: navy blazer, teal tie, lanyard, short grey hair. */
export function manager() {
  return new Mascot(
    base({
      outfit: dress(SKIN[3], '#2B3656', '#2B3142', '#2A2A30', '#2A9D8F'),
      garment: blazer,
      faceRes: 2048,
      line: 3.2,
      extras: mm => {
        fullShort(mm, '#B9B6B0');
        lanyard(mm, '#2A9D8F');
      },
    }),
  );
}

const HANDLERS = [SKIN[4], SKIN[1], SKIN[5], SKIN[3], SKIN[2]];
/** Baggage handlers: hi-vis vest over navy, ear defenders, gloves. */
export function handler(i: number) {
  const m = new Mascot(
    base({
      outfit: dress(HANDLERS[i % HANDLERS.length], '#2B3650', '#2B3142', '#26262C', '#F2782B'),
      garment: hiVis,
      hat: 'headphones',
      hatColor: '#F2C230',
      extras: mm => {
        fullShort(mm, ['#1F1A1A', '#3A2A20', '#1F1A1A', '#5A3A26', '#2E2420'][i % 5]);
        gloves(mm);
      },
    }),
  );
  return m;
}

type Kit = 'backpack' | 'bag' | 'roller' | 'none';
const TRAVELLERS: {skin: string; top: string; legs: string; trim: string; garment: Garment; hat: MascotOptions['hat']; hatColor?: string; hair: string; style: 'short' | 'bob' | 'bun' | 'fringe'; lady?: boolean; kit: Kit; kitColor: string}[] = [
  {skin: SKIN[0], top: '#C8553D', legs: '#3E5C8A', trim: '#F2E3C6', garment: jumper, hat: 'none', hair: '#C9893E', style: 'bob', lady: true, kit: 'roller', kitColor: '#3F6E8C'},
  {skin: SKIN[4], top: '#2F3F6B', legs: '#30364A', trim: '#D6455A', garment: blazer, hat: 'none', hair: '#1F1A1A', style: 'short', kit: 'roller', kitColor: '#2C3040'},
  {skin: SKIN[2], top: '#6A8F4E', legs: '#4A4F5E', trim: '#F2C230', garment: zipHoodie, hat: 'cap', hatColor: '#C8553D', hair: '#2E2420', style: 'short', kit: 'backpack', kitColor: '#3A4A66'},
  {skin: SKIN[5], top: '#9C7BD0', legs: '#3A3F4D', trim: '#F7F4EE', garment: tee, hat: 'none', hair: '#1F1A1A', style: 'bun', lady: true, kit: 'bag', kitColor: '#C98E66'},
  {skin: SKIN[1], top: '#E0B13A', legs: '#3E5C8A', trim: '#2BA58F', garment: polo, hat: 'none', hair: '#5A3A26', style: 'short', kit: 'none', kitColor: '#000'},
  {skin: SKIN[3], top: '#3E8F86', legs: '#2E3550', trim: '#F2E3C6', garment: jumper, hat: 'beanie', hatColor: '#E2475B', hair: '#2E2420', style: 'short', kit: 'backpack', kitColor: '#C8553D'},
  {skin: SKIN[0], top: '#8E3B6E', legs: '#3A3F4D', trim: '#F7F4EE', garment: blazer, hat: 'none', hair: '#D9D6D0', style: 'bob', lady: true, kit: 'roller', kitColor: '#8E3B6E'},
  {skin: SKIN[4], top: '#F08A2E', legs: '#3E5C8A', trim: '#FFF4DC', garment: tee, hat: 'cap', hatColor: '#2E86D1', hair: '#1F1A1A', style: 'short', kit: 'backpack', kitColor: '#2B2F45'},
  {skin: SKIN[2], top: '#4A6FA5', legs: '#C9B79A', trim: '#F2E3C6', garment: polo, hat: 'none', hair: '#8A6A4A', style: 'fringe', kit: 'none', kitColor: '#000'},
  {skin: SKIN[3], top: '#D96C8E', legs: '#2E3550', trim: '#F7F4EE', garment: zipHoodie, hat: 'none', hair: '#2E2420', style: 'bob', lady: true, kit: 'bag', kitColor: '#3A3D48'},
  {skin: SKIN[5], top: '#5A8F4E', legs: '#3A3F4D', trim: '#F2C230', garment: jumper, hat: 'beret', hatColor: '#2B2F45', hair: '#1F1A1A', style: 'short', kit: 'roller', kitColor: '#5B6577'},
  {skin: SKIN[1], top: '#7A5CD6', legs: '#4A4F5E', trim: '#F2E3C6', garment: tee, hat: 'none', hair: '#3A2A20', style: 'bun', lady: true, kit: 'backpack', kitColor: '#E0B13A'},
  {skin: SKIN[0], top: '#B85042', legs: '#2E3550', trim: '#F7F4EE', garment: polo, hat: 'none', hair: '#C9893E', style: 'short', kit: 'bag', kitColor: '#2C3040'},
  {skin: SKIN[4], top: '#2E6FA8', legs: '#3A3F4D', trim: '#F2C230', garment: zipHoodie, hat: 'beanie', hatColor: '#F2C230', hair: '#1F1A1A', style: 'short', kit: 'none', kitColor: '#000'},
];
export const TRAVELLER_COUNT = TRAVELLERS.length;

export interface Traveller {
  m: Mascot;
  /** A cabin roller pulled by the right hand (or null), and its grip height. */
  roller: THREE.Object3D | null;
  kit: Kit;
}

/** Crowd member i (wraps). Rollers are Sculta `bag-roller` models in the traveller's colour. */
export function traveller(i: number): Traveller {
  const n = TRAVELLERS[i % TRAVELLERS.length];
  const m = new Mascot(
    base({
      outfit: dress(n.skin, n.top, n.legs, '#3A2E2A', n.trim),
      garment: n.garment,
      hat: n.hat,
      hatColor: n.hatColor,
      extras: mm => {
        if (n.hat !== 'none') hair(mm, n.hair, 'short');
        else if (n.style === 'short') fullShort(mm, n.hair);
        else hair(mm, n.hair, n.style);
        if (n.lady && n.garment !== blazer) skirt(mm, mix(n.top, '#000000', 0.15), mix(n.top, '#000000', 0.3), 0.26);
        if (n.kit === 'backpack') backpack(mm, n.kitColor);
        if (n.kit === 'bag') shoulderBag(mm, n.kitColor);
      },
    }),
  );
  let roller: THREE.Object3D | null = null;
  if (n.kit === 'roller') roller = bag('roller', n.kitColor);
  return {m, roller, kit: n.kit};
}

// ------------------------------------------------------------------ bags (Sculta models, skinned)
export type BagKind = 'case' | 'roller' | 'duffel' | 'softcase';
/** A skinned bag model (origin at its base, facing +z). */
export function bag(kind: BagKind, color: string, line = 2.0) {
  const dark = mix(color, '#000000', 0.45);
  const skin: Record<string, THREE.Material> = {
    shell: toon(color, {shade: 'crisp', rim: 0.9, highlight: 0.25}),
    fabric: toon(color, {shade: 'crisp', rim: 0.8}),
    trim: toon(dark, {shade: 'crisp'}),
    handle: toon('#2A2B33', {shade: 'crisp', rim: 0.6}),
    wheel: toon('#1F2027', {shade: 'crisp'}),
    strap: toon(dark, {shade: 'crisp'}),
  };
  return model(`bag-${kind}`, skin, {line});
}

// ------------------------------------------------------------------ motion (pure functions of time)
/** The walk cycle at distance d (m): legs, arm swing, bob and twist (amp 0..1 blends from rest). */
export function gait(m: Mascot, d: number, amp = 1, o: {armL?: boolean; armR?: boolean; stride?: number} = {}) {
  const stride = o.stride ?? 0.74;
  const ph = (d / stride) * Math.PI * 2;
  const s = Math.sin(ph) * 0.55 * amp;
  m.j.hipL.rotation.set(s, 0, 0.03);
  m.j.hipR.rotation.set(-s, 0, -0.03);
  m.j.knL.rotation.set(Math.max(0, -Math.sin(ph)) * 0.72 * amp, 0, 0);
  m.j.knR.rotation.set(Math.max(0, Math.sin(ph)) * 0.72 * amp, 0, 0);
  if (o.armL !== false) {
    m.j.shL.rotation.set(0.05 - s * 0.8, 0, 0.14);
    m.j.elL.rotation.set(-0.18 - 0.35 * amp, 0, 0);
  }
  if (o.armR !== false) {
    m.j.shR.rotation.set(0.05 + s * 0.8, 0, -0.14);
    m.j.elR.rotation.set(-0.18 - 0.35 * amp, 0, 0);
  }
  m.body.position.set(0, Math.abs(Math.cos(ph)) * 0.03 * amp, 0);
  m.torso.rotation.set(0.06 * amp, s * 0.12, 0);
  levelFeet(m);
}

/** Point and heading (unit tangent) at distance d along a polyline on the floor. */
export function along(path: THREE.Vector3[], d: number) {
  let rest = Math.max(0, d);
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    const l = a.distanceTo(b);
    if (rest <= l || i === path.length - 2) {
      const u = l > 0 ? Math.min(1, rest / l) : 0;
      return {p: a.clone().lerp(b, u), dir: b.clone().sub(a).normalize(), done: rest > l};
    }
    rest -= l;
  }
  return {p: path[path.length - 1].clone(), dir: V(0, 0, 1), done: true};
}

/** Length of a polyline. */
export function pathLength(path: THREE.Vector3[]) {
  let l = 0;
  for (let i = 0; i < path.length - 1; i++) l += path[i].distanceTo(path[i + 1]);
  return l;
}

/** Round the corners of a polyline (arc-like fillets of radius r), for natural walking turns. */
export function smoothPath(path: THREE.Vector3[], r = 1.5, steps = 6) {
  if (path.length < 3) return path.map(p => p.clone());
  const out: THREE.Vector3[] = [path[0].clone()];
  for (let i = 1; i < path.length - 1; i++) {
    const a = path[i - 1];
    const b = path[i];
    const c = path[i + 1];
    const k = Math.min(r, a.distanceTo(b) / 2, b.distanceTo(c) / 2);
    const p0 = b.clone().add(a.clone().sub(b).normalize().multiplyScalar(k));
    const p1 = b.clone().add(c.clone().sub(b).normalize().multiplyScalar(k));
    for (let j = 0; j <= steps; j++) {
      const u = j / steps;
      // quadratic Bezier p0 -> b -> p1
      out.push(p0.clone().multiplyScalar((1 - u) ** 2).add(b.clone().multiplyScalar(2 * u * (1 - u))).add(p1.clone().multiplyScalar(u * u)));
    }
  }
  out.push(path[path.length - 1].clone());
  return out;
}

export type Fidget = 'shift' | 'watch' | 'tap' | 'cross' | 'hips' | 'phone' | 'still';
/** Standing and waiting impatiently, as a pure function of t (ph de-syncs people). */
export function fidget(m: Mascot, t: number, kind: Fidget, ph = 0) {
  const T = t + ph;
  // the base stance with a slow weight shift
  const sway = Math.sin(T * 0.9) * 0.035;
  m.j.hipL.rotation.set(0, 0, 0.03 + sway);
  m.j.hipR.rotation.set(0, 0, -0.03 + sway);
  m.j.knL.rotation.set(Math.max(0, sway) * 1.5, 0, 0);
  m.j.knR.rotation.set(Math.max(0, -sway) * 1.5, 0, 0);
  m.body.position.set(sway * 0.4, 0, 0);
  m.torso.rotation.set(0, 0, -sway * 0.4);
  m.j.shL.rotation.set(0.05, 0, 0.14);
  m.j.shR.rotation.set(0.05, 0, -0.14);
  m.j.elL.rotation.set(-0.18, 0, 0);
  m.j.elR.rotation.set(-0.18, 0, 0);
  if (kind === 'cross') {
    m.j.shL.rotation.set(-0.55, 0, -0.32);
    m.j.shR.rotation.set(-0.62, 0, 0.32);
    m.j.elL.rotation.set(-1.85, 0, 0);
    m.j.elR.rotation.set(-1.75, 0, 0);
  } else if (kind === 'hips') {
    m.j.shL.rotation.set(0.3, 0, 0.75);
    m.j.shR.rotation.set(0.3, 0, -0.75);
    m.j.elL.rotation.set(0, 0, -1.6);
    m.j.elR.rotation.set(0, 0, 1.6);
  } else if (kind === 'watch') {
    // every ~3.5 s: lift the left wrist, look down at it, drop it again
    const c = ((T % 3.6) + 3.6) % 3.6;
    const w = c < 1.6 ? Math.sin(Math.min(1, c / 0.35) * Math.PI / 2) * (c > 1.25 ? Math.max(0, 1 - (c - 1.25) / 0.35) : 1) : 0;
    m.j.shL.rotation.set(0.05 - 1.05 * w, 0, 0.14 - 0.5 * w);
    m.j.elL.rotation.set(-0.18 - 1.5 * w, 0, 0);
    m.head.rotation.set(0.35 * w, 0.25 * w, 0);
  } else if (kind === 'tap') {
    const tap = Math.max(0, Math.sin(T * 9)) * 0.22;
    m.j.knR.rotation.x = 0.15 + tap;
    m.j.hipR.rotation.x = -0.08 - tap * 0.4;
    m.j.shL.rotation.set(-0.55, 0, -0.32);
    m.j.shR.rotation.set(-0.62, 0, 0.32);
    m.j.elL.rotation.set(-1.85, 0, 0);
    m.j.elR.rotation.set(-1.75, 0, 0);
  } else if (kind === 'phone') {
    m.j.shR.rotation.set(-0.85, 0, 0.18);
    m.j.elR.rotation.set(-1.3, 0, 0);
    m.head.rotation.set(0.32, 0, 0);
  }
  levelFeet(m);
}

/** Keep the shoes level after posing joints directly (the shoe is the knee's child below -0.2). */
export function levelFeet(m: Mascot) {
  for (const [hip, kn] of [[m.j.hipL, m.j.knL], [m.j.hipR, m.j.knR]] as const) {
    const shoe = kn.children.find(c => (c as THREE.Mesh).isMesh && c.position.y < -0.2) as THREE.Mesh | undefined;
    if (shoe) shoe.rotation.x = -(hip.rotation.x + kn.rotation.x) * 0.9;
  }
}

const _h = new THREE.Vector3();
/**
 * Pull a cabin roller by the right hand: hold the arm a little back, then stand the roller's wheels
 * behind the hand and tilt it so its grip (0.755 m up the handle) meets the hand. Call after gait().
 */
export function pullRoller(m: Mascot, roller: THREE.Object3D, yaw: number) {
  m.j.shR.rotation.set(0.32, 0, -0.2);
  m.j.elR.rotation.set(-0.12, 0, 0);
  m.root.updateMatrixWorld(true);
  m.hands.R.getWorldPosition(_h);
  const L = 0.755;
  const th = Math.acos(THREE.MathUtils.clamp((_h.y - 0.02) / L, 0.25, 0.97));
  const f = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  roller.visible = true;
  roller.position.set(_h.x - f.x * L * Math.sin(th), 0, _h.z - f.z * L * Math.sin(th));
  roller.rotation.set(0, 0, 0);
  roller.rotateY(yaw);
  roller.rotateX(th);
}

/** A stopwatch (lathe case, crown button, printed dial with a sweep hand). */
export function stopwatch(accent: string) {
  const g = new THREE.Group();
  const caseMat = toon('#C9CED8', {shade: 'crisp', highlight: 0.4, rim: 1});
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 40), caseMat);
  body.rotation.x = Math.PI / 2;
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.01, 10, 40), caseMat);
  bezel.position.z = 0.015;
  const {tex} = canvasTexture(256, 256, ctx => {
    ctx.fillStyle = '#FBF8F1';
    ctx.beginPath();
    ctx.arc(128, 128, 126, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E1A2B';
    for (let k = 0; k < 60; k++) {
      const a = (k / 60) * Math.PI * 2;
      const big = k % 5 === 0;
      ctx.save();
      ctx.translate(128 + Math.sin(a) * 108, 128 - Math.cos(a) * 108);
      ctx.rotate(a);
      ctx.fillRect(big ? -3 : -1.5, big ? -12 : -5, big ? 6 : 3, big ? 24 : 10);
      ctx.restore();
    }
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(128, 170, 22, 0, Math.PI * 2);
    ctx.fill();
  });
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.066, 40), toon('#ffffff', {map: tex, shade: 'crisp', rim: 0.2}));
  dial.position.z = 0.0155;
  dial.userData.noOutline = true;
  const hand = new THREE.Object3D();
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.06, 0.003), toon('#D9433A', {shade: 'crisp'}));
  needle.position.y = 0.022;
  needle.userData.noOutline = true;
  hand.add(needle);
  hand.position.z = 0.019;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 16), caseMat);
  crown.position.y = 0.09;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.006, 8, 16), caseMat);
  ring.position.y = 0.112;
  const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.02, 12), toon(accent, {shade: 'crisp'}));
  btn.position.set(0.058, 0.066, 0);
  btn.rotation.z = -0.8;
  g.add(body, bezel, dial, hand, crown, ring, btn);
  outline(g, 2.2);
  shadows(g, true, false);
  return {group: g, hand, crown};
}
