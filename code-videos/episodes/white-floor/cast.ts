// The cast of white-floor on the kit mascot rig:
//   - British cyclists (navy/white/crimson racing stripe + Sculta aero helmet)
//   - 2012 Tour de France leader (iconic yellow jersey + gold-striped helmet)
//   - Rival peloton riders (distinct cycling kits: coral, teal, sky, emerald, violet)
//   - Team mechanic (navy team polo, work apron, gloves)
//   - Coach Dave Brailsford (smart navy director jacket, round glasses, lanyard)
//   - European bike artisan (cream shirt, tan leather workshop apron, neat moustache)
//   - Handwashing surgeon (teal surgical scrubs, cap)
//   - Spectators (autumn jackets for finish line, velodrome, Champs-Elysees)
//
// Motion helpers are pure functions of story time s (deterministic, scrubbable, loopable).
import * as THREE from 'three';
import {Outfit, mix} from '@kit/theme';
import {SKIN, blazer, dress, hair, jumper, tee} from '@kit/world/cast';
import {Garment, Mascot, MascotOptions} from '@kit/world/mascot';
import {canvasTexture, outline, shadows, toon} from '@kit/world/toon';
import {RoadBike, aeroHelmet, bikeRoad} from './models';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const HEAD_Y = 0.27;
const fill = (ctx: CanvasRenderingContext2D, c: string) => {
  ctx.fillStyle = c;
  ctx.fillRect(0, 0, 512, 256);
};

// ------------------------------------------------------------------ garments (512 x 256, chest x = 256)
/** Pro cycling jersey: chest racing bands, front zip, generic race bib number on back/chest. */
function cyclingJersey(band1: string, band2: string, num: string): Garment {
  return (ctx, f) => {
    fill(ctx, f.hoodie);
    // horizontal chest racing bands
    ctx.fillStyle = band1;
    ctx.fillRect(0, 86, 512, 34);
    ctx.fillStyle = band2;
    ctx.fillRect(0, 120, 512, 18);
    // zip collar
    ctx.fillStyle = mix(f.hoodie, '#000000', 0.28);
    ctx.fillRect(253, 0, 6, 155);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(236, 0, 40, 18);
    // crisp generic race number patch on lower chest/side
    ctx.fillStyle = '#FAF8F3';
    ctx.fillRect(224, 154, 64, 48);
    ctx.strokeStyle = '#1E1A2B';
    ctx.lineWidth = 3;
    ctx.strokeRect(224, 154, 64, 48);
    ctx.fillStyle = '#1E1A2B';
    ctx.font = '800 32px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(num, 256, 180);
  };
}

/** Mechanic team polo with dark utility apron + gold chest stripe. */
const mechanicKit: Garment = (ctx, f) => {
  fill(ctx, f.hoodie);
  ctx.fillStyle = '#FFD23F';
  ctx.fillRect(0, 74, 512, 16);
  // utility apron bib
  ctx.fillStyle = '#252936';
  ctx.fillRect(194, 108, 124, 148);
  ctx.strokeStyle = '#171922';
  ctx.lineWidth = 4;
  ctx.strokeRect(194, 108, 124, 148);
  // front tool pocket with wrench tops
  ctx.fillStyle = '#363C4E';
  ctx.fillRect(216, 150, 80, 52);
  ctx.fillStyle = '#D5DAE3';
  ctx.fillRect(226, 134, 10, 20);
  ctx.fillRect(246, 130, 12, 24);
  ctx.fillStyle = '#FFD23F';
  ctx.fillRect(272, 136, 10, 18);
};

/** Artisan bike maker: cream shirt under warm tan leather apron. */
const artisanApron: Garment = (ctx, f) => {
  fill(ctx, f.hoodie);
  ctx.fillStyle = '#A86D3D';
  ctx.beginPath();
  ctx.moveTo(202, 48);
  ctx.lineTo(310, 48);
  ctx.lineTo(324, 256);
  ctx.lineTo(188, 256);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6E4422';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.lineWidth = 8;
  for (const [x0, x1] of [[212, 154], [300, 358]]) {
    ctx.beginPath();
    ctx.moveTo(x0, 52);
    ctx.lineTo(x1, 0);
    ctx.stroke();
  }
  ctx.fillStyle = '#8B562E';
  ctx.fillRect(224, 132, 64, 46);
};

/** Surgical scrubs: V-neck teal top with breast pocket and cross badge. */
const surgicalScrubs: Garment = (ctx, f) => {
  fill(ctx, f.hoodie);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(222, 0);
  ctx.lineTo(290, 0);
  ctx.lineTo(256, 62);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = mix(f.hoodie, '#000000', 0.25);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(220, 0);
  ctx.lineTo(256, 66);
  ctx.lineTo(292, 0);
  ctx.stroke();
  // pocket + red cross badge
  ctx.fillStyle = mix(f.hoodie, '#000000', 0.14);
  ctx.fillRect(284, 86, 46, 52);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(293, 96, 28, 28);
  ctx.fillStyle = '#E2475B';
  ctx.fillRect(304, 100, 6, 20);
  ctx.fillRect(297, 107, 20, 6);
};

// ------------------------------------------------------------------ 3D costume extras
function fullShort(m: Mascot, color: string) {
  hair(m, color, 'short');
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.318, 40, 14, 0, Math.PI * 2, 0, Math.PI * 0.29),
    toon(color, {shade: 'crisp', rim: 1, side: THREE.DoubleSide}),
  );
  cap.position.y = HEAD_Y;
  cap.scale.set(1.04, 0.97, 1);
  m.head.add(cap);
}

/** Round wire-rimmed glasses (for Coach Dave Brailsford). */
function glasses(m: Mascot, color = '#24242C') {
  const mat = toon(color, {shade: 'crisp', rim: 0.5});
  const lensMat = toon('#DCEAF7', {shade: 'crisp', transparent: true, opacity: 0.28, streaks: 0.45});
  const g = new THREE.Group();
  g.position.set(0, HEAD_Y + 0.015, 0.295);
  for (const s of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.008, 8, 24), mat);
    rim.position.set(s * 0.088, 0, 0);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.064, 20), lensMat);
    lens.position.set(s * 0.088, 0, -0.002);
    lens.userData.noOutline = true;
    g.add(rim, lens);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.01, 0.01), mat);
  bridge.position.set(0, 0.005, 0);
  g.add(bridge);
  m.head.add(g);
}

/** Tidy handlebar moustache for the European bike maker. */
function moustache(m: Mascot, color: string) {
  const mat = toon(color, {shade: 'crisp', rim: 0.6});
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.055, 6, 10), mat);
    p.position.set(s * 0.045, HEAD_Y - 0.065, 0.285);
    p.rotation.z = s * 1.25;
    m.head.add(p);
  }
}

/** Team lanyard & pass. */
function lanyard(m: Mascot, color: string) {
  const cord = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.01, 6, 28, Math.PI), toon(color, {shade: 'crisp'}));
  cord.rotation.set(Math.PI / 2 + 1.2, 0, Math.PI);
  cord.position.set(0, 0.36, 0.05);
  const {tex} = canvasTexture(64, 96, ctx => {
    ctx.fillStyle = '#F7F4EE';
    ctx.fillRect(0, 0, 64, 96);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 64, 24);
    ctx.fillStyle = '#FFD23F';
    ctx.fillRect(14, 34, 36, 26);
    ctx.fillStyle = '#2C3040';
    ctx.fillRect(10, 72, 44, 7);
  });
  const card = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.11, 0.01), toon('#ffffff', {map: tex, shade: 'crisp'}));
  card.position.set(0, 0.2, 0.205);
  card.rotation.x = -0.12;
  m.torso.add(cord, card);
}

/** Work gloves: dark palms. */
function gloves(m: Mascot, color = '#2A2D38') {
  const mat = toon(color, {shade: 'crisp', rim: 0.5});
  for (const h of [m.hands.L, m.hands.R]) {
    h.material = mat;
    for (const c of h.children) if ((c as THREE.Mesh).isMesh && !c.userData.isOutline) (c as THREE.Mesh).material = mat;
  }
}

/** Surgical scrub cap. */
function scrubCap(m: Mascot, color: string) {
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.322, 36, 16, 0, Math.PI * 2, 0, Math.PI * 0.44),
    toon(color, {shade: 'crisp', rim: 0.8, side: THREE.DoubleSide}),
  );
  cap.position.y = HEAD_Y + 0.015;
  m.head.add(cap);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.312, 0.016, 8, 36), toon(mix(color, '#ffffff', 0.22), {shade: 'crisp'}));
  band.rotation.x = Math.PI / 2;
  band.position.y = HEAD_Y + 0.065;
  m.head.add(band);
}

// ------------------------------------------------------------------ cast constructors
const base = (o: Partial<MascotOptions> & {outfit: Outfit}): MascotOptions => ({scarf: false, faceRes: 1024, line: 3.0, ...o});

export interface CyclistRig {
  group: THREE.Group;
  m: Mascot;
  bike: RoadBike;
  helmet: THREE.Group;
  /** Place rider + bike at (x, z) facing yaw (0 = travel along -Z), pedalling at distance d. */
  ride(
    x: number,
    z: number,
    yaw: number,
    d: number,
    o?: {y?: number; bank?: number; cheer?: number; pedalRate?: number},
  ): void;
}

/**
 * A complete cyclist + Sculta road bike rig.
 * Travel direction in local space is -Z (same as bike-road).
 */
export function cyclistRig(o: {
  skin?: string;
  jersey: string;
  band1: string;
  band2: string;
  num: string;
  frame: string;
  helmetColor: string;
  helmetStripe?: string;
  hairColor?: string;
  hero?: boolean;
}): CyclistRig {
  const m = new Mascot(
    base({
      outfit: dress(o.skin ?? SKIN[1], o.jersey, '#1F222C', '#F4F1EA', o.band1),
      garment: cyclingJersey(o.band1, o.band2, o.num),
      faceRes: o.hero ? 2048 : 1024,
      line: o.hero ? 3.0 : 2.6,
      extras: mm => {
        hair(mm, o.hairColor ?? '#3A2620', 'short');
        gloves(mm, '#222530');
      },
    }),
  );
  const helmet = aeroHelmet(o.helmetColor, o.helmetStripe ?? '#FFD23F', o.hero ? 2.4 : 2.0);
  helmet.position.set(0, HEAD_Y, 0);
  // helmet already has its own ink outline from model(), so add after Mascot constructor
  m.head.add(helmet);

  const bike = bikeRoad(o.frame, {line: o.hero ? 2.3 : 2.0});
  const group = new THREE.Group();
  group.add(bike.group, m.root);

  // local hoods targets in rider rig space (bike faces -Z, hoods at x +-0.20, y 0.78, z -0.50)
  const lHood = V(0.20, 0.79, -0.50);
  const rHood = V(-0.20, 0.79, -0.50);
  const tmpL = new THREE.Vector3();
  const tmpR = new THREE.Vector3();

  return {
    group,
    m,
    bike,
    helmet,
    ride(x, z, yaw, d, opts = {}) {
      const y = opts.y ?? 0;
      const bank = opts.bank ?? 0;
      const cheer = opts.cheer ?? 0;
      const pedalRate = opts.pedalRate ?? 3.4;
      group.visible = true;
      group.position.set(x, y, z);
      group.rotation.set(0, yaw, bank);
      bike.roll(d);

      // seat the rider squarely on the saddle (facing -Z = yaw PI inside rig)
      m.root.visible = true;
      m.root.position.set(0, 0.36, 0.14);
      m.root.rotation.set(0, Math.PI, 0);
      m.body.position.set(0, 0, 0);
      m.setPose(cheer > 0.4 ? 'cheer' : 'rest');

      // forward aero tuck blends smoothly upright when cheering across the finish line
      const lean = 0.46 * (1 - cheer) - 0.08 * cheer;
      m.torso.rotation.set(lean, 0, Math.sin(d * pedalRate) * 0.04 * (1 - cheer));
      m.head.rotation.set(-lean * 0.78, 0, 0);

      // rhythmic pedalling legs
      const ph = d * pedalRate;
      const ped = (side: 'L' | 'R', p: number) => {
        const s = Math.sin(p);
        const c = Math.cos(p);
        const hip = side === 'L' ? m.j.hipL : m.j.hipR;
        const kn = side === 'L' ? m.j.knL : m.j.knR;
        hip.rotation.set(-0.95 - 0.38 * s, 0, side === 'L' ? 0.12 : -0.12);
        kn.rotation.set(0.95 + 0.45 * (0.5 + 0.5 * c), 0, 0);
      };
      ped('L', ph);
      ped('R', ph + Math.PI);

      // hands grip the drop bar hoods unless raising arms in victory!
      if (cheer < 0.35) {
        group.updateMatrixWorld(true);
        tmpL.copy(lHood).applyMatrix4(group.matrixWorld);
        tmpR.copy(rHood).applyMatrix4(group.matrixWorld);
        m.reachTo('L', tmpL, 1 - cheer * 2.5);
        m.reachTo('R', tmpR, 1 - cheer * 2.5);
      } else {
        // victory arms up high!
        const k = Math.min(1, (cheer - 0.35) / 0.4);
        m.j.shL.rotation.set(0, 0, 2.55 * k);
        m.j.shR.rotation.set(0, 0, -2.55 * k);
        m.j.elL.rotation.set(0, 0, 0.3 * k);
        m.j.elR.rotation.set(0, 0, -0.3 * k);
      }
    },
  };
}

/** British cycling hero kit (deep navy, crisp white & crimson bands, gold accents). */
export function gbCyclist(num = '07', skin = SKIN[1], hairColor = '#3A2620', hero = true) {
  return cyclistRig({
    skin,
    jersey: '#1E2C4D',
    band1: '#F7F5EE',
    band2: '#D93B4E',
    num,
    frame: '#1E2C4D',
    helmetColor: '#1E2C4D',
    helmetStripe: '#D93B4E',
    hairColor,
    hero,
  });
}

/** 2012 Tour de France leader in the iconic yellow jersey! */
export function yellowLeader() {
  return cyclistRig({
    skin: SKIN[1],
    jersey: '#FFD23F',
    band1: '#1E2434',
    band2: '#FFFFFF',
    num: '01',
    frame: '#222634',
    helmetColor: '#FFD23F',
    helmetStripe: '#1E2434',
    hairColor: '#4A3424',
    hero: true,
  });
}

const RIVAL_KITS = [
  {jersey: '#D94B43', band1: '#FFFFFF', band2: '#232836', frame: '#D94B43', helmet: '#D94B43'},
  {jersey: '#2E86B8', band1: '#F2C230', band2: '#FFFFFF', frame: '#2E86B8', helmet: '#2E86B8'},
  {jersey: '#3B9668', band1: '#FFFFFF', band2: '#1E2E26', frame: '#3B9668', helmet: '#3B9668'},
  {jersey: '#E8833A', band1: '#1E2434', band2: '#FFFFFF', frame: '#E8833A', helmet: '#E8833A'},
  {jersey: '#7A56B8', band1: '#FFFFFF', band2: '#F2C230', frame: '#7A56B8', helmet: '#7A56B8'},
];

export function rivalCyclist(i: number) {
  const k = RIVAL_KITS[i % RIVAL_KITS.length];
  return cyclistRig({
    skin: SKIN[(i * 2 + 1) % SKIN.length],
    jersey: k.jersey,
    band1: k.band1,
    band2: k.band2,
    num: String(12 + i * 7),
    frame: k.frame,
    helmetColor: k.helmet,
    helmetStripe: '#FFFFFF',
    hairColor: '#241C18',
    hero: false,
  });
}

/** Team mechanic (navy polo, utility apron, work gloves). */
export function mechanic() {
  return new Mascot(
    base({
      outfit: dress(SKIN[2], '#1E2C4D', '#2A2E3A', '#22242C', '#FFD23F'),
      garment: mechanicKit,
      faceRes: 2048,
      line: 3.1,
      extras: mm => {
        fullShort(mm, '#36261E');
        gloves(mm);
      },
    }),
  );
}

/** Coach Dave Brailsford (smart navy director blazer, round glasses, gold lanyard). */
export function coach() {
  return new Mascot(
    base({
      outfit: dress(SKIN[1], '#24314F', '#2B3040', '#24242C', '#FFD23F'),
      garment: blazer,
      faceRes: 2048,
      line: 3.2,
      extras: mm => {
        fullShort(mm, '#6C645E');
        glasses(mm);
        lanyard(mm, '#1E2C4D');
      },
    }),
  );
}

/** European top bike maker (cream shirt, tan leather apron, tidy moustache). */
export function bikeMaker() {
  return new Mascot(
    base({
      outfit: dress(SKIN[2], '#F4EFE4', '#383B48', '#4A3222', '#A86D3D'),
      garment: artisanApron,
      faceRes: 2048,
      line: 3.1,
      extras: mm => {
        fullShort(mm, '#B5B2AC');
        moustache(mm, '#B5B2AC');
      },
    }),
  );
}

/** Handwashing instructor / surgeon (teal scrubs, scrub cap). */
export function surgeon() {
  return new Mascot(
    base({
      outfit: dress(SKIN[3], '#2B8E94', '#267A80', '#F4F1EA', '#FFFFFF'),
      garment: surgicalScrubs,
      faceRes: 2048,
      line: 3.1,
      extras: mm => {
        scrubCap(mm, '#2B8E94');
      },
    }),
  );
}

/** Team rider off the bike (for S7 gel, S8 hotel pillow, S9 handwashing). */
export function riderOffBike(i = 0) {
  const num = ['07', '04', '09'][i % 3];
  return new Mascot(
    base({
      outfit: dress(SKIN[(i + 1) % SKIN.length], '#1E2C4D', '#242732', '#F4F1EA', '#D93B4E'),
      garment: cyclingJersey('#F7F5EE', '#D93B4E', num),
      faceRes: 2048,
      line: 3.0,
      extras: mm => {
        fullShort(mm, ['#3A2620', '#8C6238', '#221C1A'][i % 3]);
      },
    }),
  );
}

const SPEC_TOPS = ['#C8553D', '#3B7A8C', '#D9A036', '#6A8F4E', '#8E4B78', '#4B6FA8', '#D96C4A', '#3D4C6E'];
/** Roadside / velodrome spectators in autumn casual jackets. */
export function spectator(i: number) {
  const top = SPEC_TOPS[i % SPEC_TOPS.length];
  const g = i % 3 === 0 ? jumper : i % 3 === 1 ? tee : blazer;
  return new Mascot(
    base({
      outfit: dress(SKIN[(i * 3) % SKIN.length], top, '#2F364A', '#3A322C', '#F4EFE4'),
      garment: g,
      hat: i % 4 === 0 ? 'beanie' : i % 5 === 0 ? 'cap' : 'none',
      hatColor: SPEC_TOPS[(i + 3) % SPEC_TOPS.length],
      faceRes: 512,
      line: 2.4,
      extras: mm => {
        fullShort(mm, ['#2B1E18', '#6B4A2C', '#B8B4AE', '#1E1A1A'][i % 4]);
      },
    }),
  );
}

// ------------------------------------------------------------------ deterministic gait & props
/** Walk cycle from distance d (m), pure function of time. */
export function gait(m: Mascot, d: number, amp = 1, o: {armL?: boolean; armR?: boolean} = {}) {
  const ph = (d / 0.72) * Math.PI * 2;
  const s = Math.sin(ph) * amp;
  const c = Math.cos(ph) * amp;
  m.j.hipL.rotation.set(s * 0.52, 0, 0.03);
  m.j.hipR.rotation.set(-s * 0.52, 0, -0.03);
  m.j.knL.rotation.set(Math.max(0, -c) * 0.55, 0, 0);
  m.j.knR.rotation.set(Math.max(0, c) * 0.55, 0, 0);
  if (o.armL !== false) {
    m.j.shL.rotation.set(-s * 0.42, 0, 0.14);
    m.j.elL.rotation.set(-0.22 - Math.max(0, s) * 0.25, 0, 0);
  }
  if (o.armR !== false) {
    m.j.shR.rotation.set(s * 0.42, 0, -0.14);
    m.j.elR.rotation.set(-0.22 - Math.max(0, -s) * 0.25, 0, 0);
  }
  m.body.position.y = Math.abs(Math.sin(ph)) * 0.025 * amp;
}

/** Paint roller prop (long wooden handle, steel bent rod, bright white foam roller). */
export function paintRoller() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 1.05, 10), toon('#C99A63', {shade: 'crisp', rim: 0.6}));
  pole.position.set(0, 0.52, 0);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 8), toon('#C0C6D0', {shade: 'crisp'}));
  rod.position.set(0, -0.06, 0.06);
  rod.rotation.x = 0.7;
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.34, 16), toon('#FAF9F5', {shade: 'soft', rim: 0.8}));
  drum.rotation.z = Math.PI / 2;
  drum.position.set(0, -0.12, 0.11);
  const capMat = toon('#2E3A54', {shade: 'crisp'});
  for (const s of [-1, 1]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.018, 14), capMat);
    cap.rotation.z = Math.PI / 2;
    cap.position.set(s * 0.175, -0.12, 0.11);
    g.add(cap);
  }
  g.add(pole, rod, drum);
  outline(g, 2.2);
  shadows(g, true, true);
  return {group: g, drum};
}

/** Long floor push-broom for sweeping the dust speck off the white floor (S10). */
export function floorBroom() {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.15, 10), toon('#C99A63', {shade: 'crisp', rim: 0.6}));
  handle.position.y = 0.58;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.055, 0.065), toon('#2A395A', {shade: 'crisp', rim: 0.6}));
  head.position.y = 0.07;
  const bristles = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.075, 0.075), toon('#E5CA8A', {shade: 'soft', rim: 0.4}));
  bristles.position.y = 0.01;
  g.add(handle, head, bristles);
  outline(g, 2.2);
  shadows(g, true, true);
  return g;
}

/** Coach's clipboard with crisp paper notes. */
export function clipboard() {
  const g = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.016), toon('#7D5333', {shade: 'crisp', rim: 0.6}));
  const {tex} = canvasTexture(128, 160, ctx => {
    ctx.fillStyle = '#FAF8F3';
    ctx.fillRect(0, 0, 128, 160);
    ctx.fillStyle = '#1E2C4D';
    ctx.font = '800 26px sans-serif';
    ctx.fillText('+1% PLAN', 12, 34);
    ctx.fillStyle = '#7A8396';
    for (let y = 52; y < 145; y += 20) ctx.fillRect(14, y, 96, 6);
  });
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.27), toon('#ffffff', {map: tex, shade: 'soft'}));
  paper.position.z = 0.01;
  paper.userData.noOutline = true;
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.024), toon('#C6CBD4', {shade: 'crisp'}));
  clip.position.set(0, 0.145, 0.008);
  g.add(board, paper, clip);
  outline(g, 2.0);
  return g;
}
