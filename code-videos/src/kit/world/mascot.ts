// LONG-FORM HOST. Shorts have no recurring host, but a story cast (kings, farmers, knights) is
// built on this same rig with its own costumes: see cast.ts.
// The mascot: round cream head with a printed anime face (tall glinting eyes, small brows,
// rosy cheeks), hoodie with a kangaroo pocket, noodle limbs, chunky shoes and the signature
// scarf whose tails stream in the wind. Cel-shaded with ink outlines.
// Height ~1.47 m. Faces +z at yaw 0. Every motion is a generator (tween-based, deterministic).
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {ThreadGenerator, TimingFunction, easeInOutCubic, easeOutBack, easeOutCubic, tween, useRandom, useTime} from '@motion-canvas/core';
import {Outfit, mix} from '../theme';
import {canvasTexture, outline, shadows, toon} from './toon';

export type Expression =
  | 'neutral' | 'happy' | 'smug' | 'shock' | 'worried' | 'angry' | 'sad' | 'determined' | 'sleepy' | 'wink' | 'annoyed';

export type PoseName =
  | 'rest' | 'wave' | 'point' | 'hips' | 'shrug' | 'think' | 'drive' | 'facepalm' | 'cheer' | 'sit' | 'present' | 'stop'
  | 'shield' | 'reach' | 'dip' | 'hold' | 'raise' | 'belly' | 'carry' | 'pointL';

type Angles = Record<string, [number, number, number]>;

const POSES: Record<PoseName, Angles> = {
  rest: {shL: [0.05, 0, 0.14], shR: [0.05, 0, -0.14], elL: [-0.18, 0, 0], elR: [-0.18, 0, 0], hipL: [0, 0, 0.03], hipR: [0, 0, -0.03], knL: [0, 0, 0], knR: [0, 0, 0]},
  wave: {shL: [0.05, 0, 0.14], shR: [0, 0, -2.45], elL: [-0.18, 0, 0], elR: [0, 0, -0.55], hipL: [0, 0, 0.03], hipR: [0, 0, -0.03], knL: [0, 0, 0], knR: [0, 0, 0]},
  point: {shL: [0.05, 0, 0.14], shR: [-1.5, 0, -0.12], elL: [-0.18, 0, 0], elR: [-0.05, 0, 0], hipL: [0, 0, 0.03], hipR: [0, 0, -0.03], knL: [0, 0, 0], knR: [0, 0, 0]},
  hips: {shL: [0.3, 0, 0.75], shR: [0.3, 0, -0.75], elL: [0, 0, -1.6], elR: [0, 0, 1.6], hipL: [0, 0, 0.08], hipR: [0, 0, -0.08], knL: [0, 0, 0], knR: [0, 0, 0]},
  shrug: {shL: [-0.2, 0, 0.95], shR: [-0.2, 0, -0.95], elL: [-0.3, 0, 1.25], elR: [-0.3, 0, -1.25], hipL: [0, 0, 0.03], hipR: [0, 0, -0.03], knL: [0, 0, 0], knR: [0, 0, 0]},
  think: {shL: [0.05, 0, 0.14], shR: [-1.15, 0, -0.35], elL: [-0.18, 0, 0], elR: [-2.0, 0, 0.2], hipL: [0, 0, 0.03], hipR: [0, 0, -0.03], knL: [0, 0, 0], knR: [0, 0, 0]},
  drive: {shL: [-1.05, 0, 0.12], shR: [-1.05, 0, -0.12], elL: [-0.55, 0, 0], elR: [-0.55, 0, 0], hipL: [-1.45, 0, 0.06], hipR: [-1.45, 0, -0.06], knL: [1.45, 0, 0], knR: [1.45, 0, 0]},
  facepalm: {shL: [0.05, 0, 0.14], shR: [-1.75, 0, -0.25], elL: [-0.18, 0, 0], elR: [-1.9, 0, 0.3], hipL: [0, 0, 0.03], hipR: [0, 0, -0.03], knL: [0, 0, 0], knR: [0, 0, 0]},
  cheer: {shL: [0, 0, 2.6], shR: [0, 0, -2.6], elL: [0, 0, 0.35], elR: [0, 0, -0.35], hipL: [0, 0, 0.1], hipR: [0, 0, -0.1], knL: [0, 0, 0], knR: [0, 0, 0]},
  sit: {shL: [-0.35, 0, 0.12], shR: [-0.35, 0, -0.12], elL: [-0.6, 0, 0], elR: [-0.6, 0, 0], hipL: [-1.5, 0, 0.06], hipR: [-1.5, 0, -0.06], knL: [1.5, 0, 0], knR: [1.5, 0, 0]},
  present: {shL: [0.05, 0, 0.14], shR: [-0.9, 0, -0.9], elL: [-0.18, 0, 0], elR: [-0.3, 0, 0], hipL: [0, 0, 0.03], hipR: [0, 0, -0.03], knL: [0, 0, 0], knR: [0, 0, 0]},
  stop: {shL: [0.05, 0, 0.14], shR: [-1.55, 0, -0.1], elL: [-0.18, 0, 0], elR: [-1.2, 0, 0], hipL: [0, 0, 0.03], hipR: [0, 0, -0.03], knL: [0, 0, 0], knR: [0, 0, 0]},
  // left arm out to the side and forward, pointing (a decree, "over there")
  pointL: {shL: [-1.35, 0, 0.62], shR: [0.05, 0, -0.14], elL: [-0.12, 0, 0], elR: [-0.18, 0, 0], hipL: [0, 0, 0.03], hipR: [0, 0, -0.03], knL: [0, 0, 0], knR: [0, 0, 0]},
  // forearms up in front of the face (flinching from heat or light)
  shield: {shL: [-1.35, 0, -0.3], shR: [-1.35, 0, 0.3], elL: [-1.55, 0, 0], elR: [-1.55, 0, 0], hipL: [0, 0, 0.03], hipR: [0, 0, -0.03], knL: [0.12, 0, 0], knR: [0.12, 0, 0]},
  // right arm straight out ahead, a little above the shoulder; left arm back for balance
  reach: {shL: [0.35, 0, 0.2], shR: [-1.68, 0, -0.06], elL: [-0.3, 0, 0], elR: [-0.04, 0, 0], hipL: [-0.08, 0, 0.03], hipR: [0.1, 0, -0.03], knL: [0.1, 0, 0], knR: [0, 0, 0]},
  // right hand down into something held low in front (a bucket in the left hand)
  dip: {shL: [-0.55, 0, -0.12], shR: [-0.62, 0, 0.12], elL: [-0.55, 0, 0], elR: [-0.2, 0, 0], hipL: [0, 0, 0.03], hipR: [0, 0, -0.03], knL: [0, 0, 0], knR: [0, 0, 0]},
  // both hands together in front of the chest (holding a crown, a cup)
  hold: {shL: [-0.95, 0, -0.22], shR: [-0.95, 0, 0.22], elL: [-0.85, 0, 0], elR: [-0.85, 0, 0], hipL: [0, 0, 0.03], hipR: [0, 0, -0.03], knL: [0, 0, 0], knR: [0, 0, 0]},
  // both hands up above the head (lifting something high)
  raise: {shL: [-2.75, 0, -0.12], shR: [-2.75, 0, 0.12], elL: [-0.25, 0, 0], elR: [-0.25, 0, 0], hipL: [0, 0, 0.03], hipR: [0, 0, -0.03], knL: [0, 0, 0], knR: [0, 0, 0]},
  // hands on the belly (laughing)
  belly: {shL: [-0.45, 0, 0.42], shR: [-0.45, 0, -0.42], elL: [-0.5, 0, -1.25], elR: [-0.5, 0, 1.25], hipL: [0, 0, 0.05], hipR: [0, 0, -0.05], knL: [0, 0, 0], knR: [0, 0, 0]},
  // the left arm a little out from the body, carrying something heavy by a handle
  carry: {shL: [0.02, 0, 0.3], shR: [0.05, 0, -0.14], elL: [-0.04, 0, 0], elR: [-0.18, 0, 0], hipL: [0, 0, 0.03], hipR: [0, 0, -0.03], knL: [0, 0, 0], knR: [0, 0, 0]},
};

/** Painter for the torso texture (512x256; u = 0.5 is the chest centre). */
export type Garment = (ctx: CanvasRenderingContext2D, outfit: Outfit) => void;

/** The host's hoodie: kangaroo pocket, drawstrings, ribbed hem. */
export const hoodie: Garment = (ctx, f) => {
  ctx.fillStyle = f.hoodie;
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = f.hoodieDark;
  ctx.fillRect(0, 222, 512, 34);
  ctx.beginPath();
  ctx.moveTo(196, 205);
  ctx.lineTo(316, 205);
  ctx.lineTo(300, 140);
  ctx.lineTo(212, 140);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = f.ink;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = '#F7F3EA';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (const x of [240, 272]) {
    ctx.beginPath();
    ctx.moveTo(x, 20);
    ctx.lineTo(x + (x < 256 ? -4 : 4), 70);
    ctx.stroke();
  }
};

const JOINTS = ['shL', 'shR', 'elL', 'elR', 'hipL', 'hipR', 'knL', 'knR'] as const;

/** A closed lathe profile ([radius, y] pairs), e.g. a hat brim with thickness. */
function lathe(p: [number, number][], segs = 40) {
  const pts = [...p, p[0]].map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(pts, segs);
}

export interface MascotOptions {
  outfit: Outfit;
  name?: string;
  /** Face texture width (2048 for the hero, 1024 for extras). */
  faceRes?: number;
  scale?: number;
  /** Optional headwear (hatColor2: band, plume or feather). */
  hatColor2?: string;
  hat?: 'none' | 'cap' | 'beanie' | 'headphones' | 'hardhat' | 'kettle' | 'straw' | 'bandana' | 'beret' | 'circlet';
  hatColor?: string;
  /** Outline thickness in px at 1080 wide. */
  line?: number;
  /** Hide the scarf (for extras who aren't the hero). */
  scarf?: boolean;
  /** Torso texture painter (default: the host's hoodie). */
  garment?: Garment;
  /** Costume pieces (hair, beards, robes, aprons...) added before the ink outlines: see cast.ts. */
  extras?: (m: Mascot) => void;
}

export class Mascot {
  public readonly root = new THREE.Group();
  public readonly body = new THREE.Group();
  public readonly hips = new THREE.Group();
  public readonly torso = new THREE.Group();
  public readonly neck = new THREE.Group();
  public readonly head = new THREE.Group();
  public readonly j: Record<(typeof JOINTS)[number], THREE.Group>;
  /** Headwear group (hide it to take the hat off). */
  public readonly hat = new THREE.Group();
  /** The hand meshes (attach held props to these). */
  public readonly hands = {} as {L: THREE.Mesh; R: THREE.Mesh};
  private readonly shoes: THREE.Mesh[] = [];
  private readonly face: ReturnType<typeof canvasTexture>;
  private readonly faceW: number;
  private readonly tails: {mesh: THREE.Mesh; len: number; phase: number}[] = [];
  public expression: Expression = 'neutral';
  public blink = 0;
  public talk = 0;
  public readonly look = new THREE.Vector2();
  /** World wind (x, z) for the scarf; set it every frame from the scene. */
  public readonly wind = new THREE.Vector2(0.6, 0.3);
  public speed = 0;

  public constructor(public readonly o: MascotOptions) {
    const f = o.outfit;
    const line = o.line ?? 3.2;
    const crisp = {shade: 'crisp' as const};

    // ---- legs (hips at y 0.46)
    this.hips.position.y = 0.46;
    const legMat = toon(f.pants, crisp);
    const shoeMat = toon(f.shoes, crisp);
    const soleMat = toon(mix(f.shoes, '#000000', 0.35), crisp);
    const mkLeg = (side: number) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.085, 0, 0);
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.18, 6, 14), legMat);
      thigh.position.y = -0.1;
      const knee = new THREE.Group();
      knee.position.y = -0.2;
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.17, 6, 14), legMat);
      shin.position.y = -0.1;
      const shoe = new THREE.Mesh(new RoundedBoxGeometry(0.135, 0.095, 0.23, 4, 0.045), shoeMat);
      shoe.position.set(0, -0.215, 0.035);
      const sole = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.03, 0.235, 2, 0.012), soleMat);
      sole.position.set(0, -0.045, 0);
      shoe.add(sole);
      this.shoes.push(shoe);
      knee.add(shin, shoe);
      hip.add(thigh, knee);
      this.hips.add(hip);
      return {hip, knee};
    };
    const legL = mkLeg(1);
    const legR = mkLeg(-1);

    // ---- torso: hoodie (lathe, front at u = 0.5) with a printed pocket + drawstrings
    const prof: THREE.Vector2[] = [];
    const P = [[0.0, 0.0], [0.17, 0.0], [0.205, 0.04], [0.215, 0.13], [0.205, 0.26], [0.185, 0.34], [0.15, 0.4], [0.09, 0.445], [0.0, 0.45]];
    for (const [r, y] of P) prof.push(new THREE.Vector2(r, y));
    const torsoGeo = new THREE.LatheGeometry(prof, 40, Math.PI, Math.PI * 2);
    torsoGeo.scale(1, 1, 0.86);
    const tt = canvasTexture(512, 256, ctx => (o.garment ?? hoodie)(ctx, f));
    const torsoMesh = new THREE.Mesh(torsoGeo, toon('#ffffff', {...crisp, map: tt.tex}));
    this.torso.add(torsoMesh);

    // ---- arms (shoulders at torso y 0.36)
    const sleeveMat = toon(f.hoodie, crisp);
    const handMat = toon(f.head, crisp);
    const mkArm = (side: number) => {
      const sh = new THREE.Group();
      sh.position.set(side * 0.185, 0.355, 0);
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.047, 0.13, 6, 12), sleeveMat);
      upper.position.y = -0.085;
      const el = new THREE.Group();
      el.position.y = -0.17;
      const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.043, 0.11, 6, 12), sleeveMat);
      fore.position.y = -0.07;
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.014, 8, 18), toon(f.hoodieDark, crisp));
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.14;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 18, 12), handMat);
      hand.scale.set(0.92, 1.05, 0.8);
      hand.position.y = -0.19;
      const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), handMat);
      thumb.position.set(side * -0.045, 0.012, 0.03);
      hand.add(thumb);
      this.hands[side > 0 ? 'L' : 'R'] = hand;
      el.add(fore, cuff, hand);
      sh.add(upper, el);
      this.torso.add(sh);
      return {sh, el};
    };
    const armL = mkArm(1);
    const armR = mkArm(-1);

    // ---- scarf: wrap + knot + two streaming tails (striped, inked edges)
    if (o.scarf !== false) {
      const scarfMat = toon(f.scarf, crisp);
      const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.058, 12, 30), scarfMat);
      wrap.rotation.x = Math.PI / 2;
      wrap.scale.set(1, 0.9, 1);
      wrap.position.y = 0.44;
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), scarfMat);
      knot.position.set(0.085, 0.405, 0.085);
      this.torso.add(wrap, knot);
      const st = canvasTexture(64, 256, ctx => {
        ctx.fillStyle = f.scarf;
        ctx.fillRect(0, 0, 64, 256);
        ctx.fillStyle = mix(f.scarf, '#ffffff', 0.75);
        ctx.fillRect(0, 196, 64, 12);
        ctx.fillRect(0, 216, 64, 8);
        ctx.fillStyle = f.ink;
        ctx.fillRect(0, 0, 5, 256);
        ctx.fillRect(59, 0, 5, 256);
        ctx.fillRect(0, 250, 64, 6);
        for (let x = 4; x < 64; x += 12) ctx.fillRect(x, 238, 4, 18);
      });
      const tailMat = toon('#ffffff', {...crisp, map: st.tex, side: THREE.DoubleSide, rim: 0.6});
      for (const [len, phase] of [[0.42, 0], [0.34, 1.7]] as const) {
        const g = new THREE.PlaneGeometry(0.1, len, 1, 12);
        const mesh = new THREE.Mesh(g, tailMat);
        mesh.userData.noOutline = true;
        mesh.frustumCulled = false;
        this.torso.add(mesh);
        this.tails.push({mesh, len, phase});
      }
    }

    // ---- head (sphere, face printed at u = 0.25 = +z)
    this.faceW = o.faceRes ?? 2048;
    this.face = canvasTexture(this.faceW, this.faceW / 2, () => {});
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.3, 56, 40), toon('#ffffff', {...crisp, map: this.face.tex, rim: 1.1}));
    headMesh.scale.set(1.04, 0.97, 1);
    headMesh.position.y = 0.27;
    this.head.add(headMesh);
    this.addHat(o.hat ?? 'none', o.hatColor ?? f.hoodieDark, o.hatColor2 ?? f.scarf);
    this.neck.position.y = 0.43;
    this.neck.add(this.head);
    this.torso.add(this.neck);

    this.hips.add(this.torso);
    this.body.add(this.hips);
    this.root.add(this.body);
    this.j = {shL: armL.sh, shR: armR.sh, elL: armL.el, elR: armR.el, hipL: legL.hip, hipR: legR.hip, knL: legL.knee, knR: legR.knee};
    o.extras?.(this);
    outline(this.root, line);
    shadows(this.root, true, true);
    this.root.scale.setScalar(o.scale ?? 1);
    this.setPose('rest');
    this.redraw();
  }

  private addHat(hat: string, color: string, color2: string) {
    const m = toon(color, {shade: 'crisp'});
    this.head.add(this.hat);
    const add = (mesh: THREE.Mesh) => {
      this.hat.add(mesh);
      return mesh;
    };
    if (hat === 'cap') {
      const dome = add(new THREE.Mesh(new THREE.SphereGeometry(0.31, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2.1), m));
      dome.position.y = 0.3;
      dome.scale.set(1.06, 0.8, 1.04);
      const brim = add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 28, 1, false, -Math.PI / 2, Math.PI), m));
      brim.position.set(0, 0.33, 0.24);
      brim.scale.set(1.1, 1, 1.25);
      brim.rotation.x = 0.15;
    } else if (hat === 'beanie') {
      const dome = add(new THREE.Mesh(new THREE.SphereGeometry(0.315, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m));
      dome.position.y = 0.31;
      dome.scale.set(1.05, 0.85, 1.03);
      const cuff = add(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.045, 10, 36), toon(mix(color, '#000000', 0.15), {shade: 'crisp'})));
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = 0.33;
    } else if (hat === 'headphones') {
      const band = add(new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.025, 8, 32, Math.PI), m));
      band.position.y = 0.27;
      for (const s of [-1, 1]) {
        const cup = add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.07, 20), m));
        cup.rotation.z = Math.PI / 2;
        cup.position.set(s * 0.32, 0.25, 0);
      }
    } else if (hat === 'hardhat') {
      const dome = add(new THREE.Mesh(new THREE.SphereGeometry(0.32, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m));
      dome.position.y = 0.32;
      dome.scale.set(1.05, 0.82, 1.05);
      const rim = add(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.025, 32), m));
      rim.position.y = 0.33;
    } else if (hat === 'kettle') {
      // a knight's kettle helmet: steel dome, sloping brim, a comb and a plume (face stays visible)
      const steel = toon(color, {shade: 'crisp', highlight: 0.35, rim: 1.1});
      const dome = add(new THREE.Mesh(new THREE.SphereGeometry(0.322, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), steel));
      dome.position.y = 0.33;
      dome.scale.set(1.07, 0.92, 1.07);
      const brim = add(new THREE.Mesh(lathe([[0.3, 0.03], [0.47, -0.045], [0.475, -0.07], [0.3, 0.0]]), toon(color, {shade: 'crisp', highlight: 0.35, rim: 1.1, side: THREE.DoubleSide})));
      brim.position.y = 0.36;
      const comb = add(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.018, 8, 28, Math.PI), steel));
      comb.rotation.y = Math.PI / 2;
      comb.position.y = 0.33;
      const plumeMat = toon(color2, {shade: 'crisp', rim: 0.9});
      for (const [i, len] of [[0, 0.26], [1, 0.22], [2, 0.18]] as const) {
        const f = add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 10), plumeMat));
        f.scale.set(0.55, 0.5, len / 0.06 / 2);
        f.position.set((i - 1) * 0.045, 0.62 - i * 0.02, -0.1 - len * 0.35);
        f.rotation.x = -0.55 - i * 0.12;
      }
    } else if (hat === 'straw') {
      // a farmer's wide straw hat with a coloured band
      const straw = toon(color, {shade: 'crisp', rim: 0.9});
      const crown = add(new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.275, 0.17, 32), straw));
      crown.position.y = 0.5;
      const top = add(new THREE.Mesh(new THREE.SphereGeometry(0.215, 32, 8, 0, Math.PI * 2, 0, Math.PI / 2), straw));
      top.scale.y = 0.25;
      top.position.y = 0.585;
      const brim = add(new THREE.Mesh(lathe([[0.26, 0.01], [0.37, -0.01], [0.445, -0.045], [0.45, -0.062], [0.37, -0.03], [0.26, -0.012]]), toon(color, {shade: 'crisp', rim: 0.9, side: THREE.DoubleSide})));
      brim.position.y = 0.43;
      const band = add(new THREE.Mesh(new THREE.TorusGeometry(0.262, 0.022, 8, 32), toon(color2, {shade: 'crisp'})));
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.45;
    } else if (hat === 'bandana') {
      const cap = add(new THREE.Mesh(new THREE.SphereGeometry(0.312, 32, 14, 0, Math.PI * 2, 0, Math.PI * 0.46), m));
      cap.position.y = 0.29;
      cap.scale.set(1.06, 0.98, 1.05);
      const knot = add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), m));
      knot.position.set(0, 0.36, -0.3);
      for (const s of [-1, 1]) {
        const tail = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.12, 4, 10), m));
        tail.position.set(s * 0.04, 0.27, -0.32);
        tail.rotation.set(-0.35, 0, s * 0.35);
      }
    } else if (hat === 'beret') {
      const b = add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 16), m));
      b.scale.set(1.12, 0.32, 1.08);
      b.position.set(0.04, 0.53, -0.02);
      b.rotation.z = -0.18;
      const feather = add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 10), toon(color2, {shade: 'crisp', rim: 0.9})));
      feather.scale.set(0.35, 3.2, 0.14);
      feather.position.set(-0.2, 0.68, -0.05);
      feather.rotation.set(-0.25, 0, 0.55);
    } else if (hat === 'circlet') {
      const gold = toon(color, {shade: 'crisp', highlight: 0.4, rim: 1});
      const c = add(new THREE.Mesh(new THREE.TorusGeometry(0.288, 0.013, 8, 40), gold));
      c.rotation.x = Math.PI / 2 - 0.12;
      c.position.y = 0.39;
      const gem = add(new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 10), toon(color2, {shade: 'crisp', highlight: 0.5})));
      gem.position.set(0, 0.43, 0.275);
    }
  }

  // ------------------------------------------------------------------ face
  public redraw() {
    const W = this.faceW;
    const k = W / 1024; // drawing is authored at 1024 wide
    const f = this.o.outfit;
    this.face.redraw(ctx => {
      ctx.fillStyle = f.head;
      ctx.fillRect(0, 0, W, W / 2);
      ctx.save();
      ctx.scale(k, k);
      this.drawFace(ctx);
      ctx.restore();
    });
  }

  private drawFace(ctx: CanvasRenderingContext2D) {
    const ink = this.o.outfit.ink;
    const cx = 256 + this.look.x * 22;
    const cy = 272 + this.look.y * 12;
    const e = this.expression;
    const gap = 60;
    const ew = 15;
    const eh = 23;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (e !== 'angry' && e !== 'sad') {
      ctx.fillStyle = this.o.outfit.cheek;
      ctx.globalAlpha = e === 'happy' || e === 'wink' ? 0.75 : 0.5;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(cx + s * 92, cy + 40, 22, 11, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    const blink = e === 'sleepy' ? Math.max(this.blink, 0.55) : this.blink;
    for (const s of [-1, 1]) {
      const x = cx + s * gap;
      ctx.fillStyle = ink;
      ctx.strokeStyle = ink;
      const closed = blink > 0.85 || (e === 'wink' && s === -1);
      if (closed) {
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(x - ew, cy + 2);
        ctx.quadraticCurveTo(x, cy + 11, x + ew, cy + 2);
        ctx.stroke();
      } else if (e === 'happy') {
        ctx.lineWidth = 7.5;
        ctx.beginPath();
        ctx.moveTo(x - ew - 1, cy + 6);
        ctx.quadraticCurveTo(x, cy - 16, x + ew + 1, cy + 6);
        ctx.stroke();
      } else {
        const sh = e === 'shock' ? 1.2 : 1;
        const h = eh * sh * (1 - blink * 0.92);
        const w = ew * (e === 'shock' ? 1.05 : 1);
        ctx.beginPath();
        ctx.ellipse(x, cy, w, Math.max(2.5, h), 0, 0, Math.PI * 2);
        ctx.fill();
        if (h > 9) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(x - w * 0.32, cy - h * 0.42, w * 0.42, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(x + w * 0.38, cy + h * 0.38, w * 0.18, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = ink;
        }
        if (e === 'annoyed' || e === 'sleepy' || e === 'smug') {
          // flat upper lid
          ctx.fillStyle = this.o.outfit.head;
          const lid = e === 'smug' ? 0.45 : 0.55;
          const ly = cy - h + h * 2 * lid;
          ctx.fillRect(x - w * 1.5, cy - h - 4, w * 3, ly - (cy - h - 4));
          ctx.fillStyle = ink;
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(x - w * 1.35, ly);
          ctx.lineTo(x + w * 1.35, ly);
          ctx.stroke();
        }
      }
      // brows: tilt > 0 = inner end low (angry); < 0 = inner end high (worried)
      const tilt: Record<Expression, number> = {
        neutral: 0, happy: -0.08, smug: 0.12, shock: -0.12, worried: -0.38, angry: 0.45,
        sad: -0.32, determined: 0.3, sleepy: 0, wink: -0.05, annoyed: 0.2,
      };
      const lift = e === 'shock' ? -16 : e === 'worried' || e === 'sad' ? -6 : 0;
      const t = tilt[e];
      const bx = 15 * Math.cos(t);
      const by = 15 * Math.sin(t);
      const y0 = cy - eh - 22 + lift;
      ctx.lineWidth = 8;
      ctx.strokeStyle = ink;
      ctx.beginPath();
      ctx.moveTo(x - s * bx, y0 + by);
      ctx.lineTo(x + s * bx, y0 - by);
      ctx.stroke();
    }
    const my = cy + 48;
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6.5;
    const open = this.talk;
    if (open > 0.08 || e === 'shock') {
      const o = e === 'shock' ? Math.max(open, 0.85) : open;
      ctx.beginPath();
      ctx.ellipse(cx, my, 10 + o * 4, 4 + o * 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E86A78';
      ctx.beginPath();
      ctx.ellipse(cx, my + 3 + o * 6, 6 + o * 2, 2 + o * 4, 0, 0, Math.PI);
      ctx.fill();
      return;
    }
    ctx.beginPath();
    switch (e) {
      case 'happy':
      case 'wink':
        ctx.moveTo(cx - 16, my - 4);
        ctx.quadraticCurveTo(cx, my + 16, cx + 16, my - 4);
        ctx.closePath();
        ctx.fill();
        break;
      case 'smug':
        ctx.moveTo(cx - 12, my + 2);
        ctx.quadraticCurveTo(cx + 4, my + 7, cx + 15, my - 5);
        ctx.stroke();
        break;
      case 'worried':
      case 'sad':
        ctx.moveTo(cx - 12, my + 5);
        ctx.quadraticCurveTo(cx, my - 6, cx + 12, my + 5);
        ctx.stroke();
        break;
      case 'angry':
      case 'determined':
      case 'annoyed':
        ctx.moveTo(cx - 12, my + 1);
        ctx.lineTo(cx + 12, my + 1);
        ctx.stroke();
        break;
      default:
        ctx.moveTo(cx - 9, my);
        ctx.quadraticCurveTo(cx, my + 7, cx + 9, my);
        ctx.stroke();
    }
  }

  public express(e: Expression) {
    this.expression = e;
    this.redraw();
  }

  // ------------------------------------------------------------------ pose
  private current(): Angles {
    const out: Angles = {};
    for (const k of JOINTS) {
      const r = this.j[k].rotation;
      out[k] = [r.x, r.y, r.z];
    }
    return out;
  }

  private applyAngles(a: Angles) {
    for (const k of JOINTS) {
      const v = a[k];
      if (v) this.j[k].rotation.set(v[0], v[1], v[2]);
    }
    // keep feet roughly level
    const [l, r] = this.shoes;
    l.rotation.x = -(this.j.hipL.rotation.x + this.j.knL.rotation.x) * 0.9;
    r.rotation.x = -(this.j.hipR.rotation.x + this.j.knR.rotation.x) * 0.9;
  }

  public setPose(p: PoseName) {
    this.applyAngles(POSES[p]);
    this.hips.position.y = p === 'sit' || p === 'drive' ? 0.3 : 0.46;
  }

  /** Tween to a pose. `arms: true` moves only the arms (seated characters keep their legs). */
  public *pose(p: PoseName, duration = 0.35, ease: TimingFunction = easeOutBack, o: {arms?: boolean} = {}): ThreadGenerator {
    const from = this.current();
    const to = POSES[p];
    const y0 = this.hips.position.y;
    const y1 = o.arms ? y0 : p === 'sit' || p === 'drive' ? 0.3 : 0.46;
    const joints = o.arms ? JOINTS.filter(k => k.startsWith('sh') || k.startsWith('el')) : JOINTS;
    yield* tween(duration, v => {
      const t = ease(v);
      const out: Angles = {};
      for (const k of joints) out[k] = [0, 1, 2].map(i => from[k][i] + (to[k][i] - from[k][i]) * t) as [number, number, number];
      this.applyAngles(out);
      this.hips.position.y = y0 + (y1 - y0) * easeInOutCubic(v);
    });
  }

  // ------------------------------------------------------------------ motion
  public at(x: number, z: number, yaw = 0, y = 0) {
    this.root.position.set(x, y, z);
    this.root.rotation.y = yaw;
    return this;
  }

  /** Walk (or run) to (x, z) facing the way, with a real gait cycle. */
  public *walkTo(x: number, z: number, duration = 1.4, run = false, o: {backward?: boolean; end?: PoseName | null} = {}): ThreadGenerator {
    const from = this.root.position.clone();
    const dist = Math.hypot(x - from.x, z - from.z);
    const yaw = o.backward ? this.root.rotation.y : Math.atan2(x - from.x, z - from.z);
    const yaw0 = this.root.rotation.y;
    let dy = yaw - yaw0;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    const stride = run ? 1.1 : 0.62;
    const amp = run ? 0.95 : 0.55;
    const base = this.current();
    yield* tween(duration, v => {
      const t = easeInOutCubic(v);
      this.root.position.set(from.x + (x - from.x) * t, from.y, from.z + (z - from.z) * t);
      this.root.rotation.y = yaw0 + dy * Math.min(1, v * 5);
      const ph = ((dist * t) / stride) * Math.PI * 2 * (o.backward ? -1 : 1);
      const fade = Math.min(1, v * 6, (1 - v) * 6);
      const s = Math.sin(ph) * amp * fade;
      this.j.hipL.rotation.x = s;
      this.j.hipR.rotation.x = -s;
      this.j.knL.rotation.x = Math.max(0, -Math.sin(ph)) * amp * 1.3 * fade;
      this.j.knR.rotation.x = Math.max(0, Math.sin(ph)) * amp * 1.3 * fade;
      this.j.shL.rotation.x = base.shL[0] - s * 0.8;
      this.j.shR.rotation.x = base.shR[0] + s * 0.8;
      this.j.elL.rotation.x = -0.35 * fade - 0.18;
      this.j.elR.rotation.x = -0.35 * fade - 0.18;
      this.body.position.y = Math.abs(Math.cos(ph)) * (run ? 0.06 : 0.03) * fade;
      this.torso.rotation.x = (run ? 0.28 : 0.06) * fade * (o.backward ? -0.6 : 1);
      this.torso.rotation.y = s * 0.12;
      this.applyAngles({});
    });
    this.body.position.y = 0;
    this.torso.rotation.set(0, 0, 0);
    if (o.end !== null) yield* this.pose(o.end ?? 'rest', 0.2, easeOutCubic);
  }

  /**
   * Two-bone IK: put a hand (its centre) on a world point, clamped to the arm's reach (0.36 m).
   * Solves in the torso frame, so leans and turns are included; `weight` < 1 blends from the
   * current pose. Call after poses are set for the frame (e.g. from onFrame).
   */
  public reachTo(side: 'L' | 'R', target: THREE.Vector3Like, weight = 1) {
    const sh = this.j[side === 'L' ? 'shL' : 'shR'];
    const el = this.j[side === 'L' ? 'elL' : 'elR'];
    this.root.updateMatrixWorld(true);
    const local = sh.parent!.worldToLocal(new THREE.Vector3(target.x, target.y, target.z)).sub(sh.position);
    const L1 = 0.17;
    const L2 = 0.19;
    const d = THREE.MathUtils.clamp(local.length(), Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3);
    const phi = Math.acos(THREE.MathUtils.clamp((d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1));
    // the hand in the shoulder frame with that elbow bend (the elbow bends forward, toward +z)
    const h0 = new THREE.Vector3(0, -L1 - L2 * Math.cos(phi), L2 * Math.sin(phi)).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(h0, local.normalize());
    if (weight >= 1) {
      sh.quaternion.copy(q);
      el.rotation.set(-phi, 0, 0);
    } else {
      sh.quaternion.slerp(q, Math.max(0, weight));
      el.rotation.set(el.rotation.x + (-phi - el.rotation.x) * weight, el.rotation.y * (1 - weight), el.rotation.z * (1 - weight));
    }
  }

  /** Lean the upper body (radians, + forward): a bow, a peer, a recoil (negative). */
  public *lean(pitch: number, duration = 0.4, ease: TimingFunction = easeInOutCubic): ThreadGenerator {
    const p0 = this.torso.rotation.x;
    yield* tween(duration, v => (this.torso.rotation.x = p0 + (pitch - p0) * ease(v)));
  }

  /** Laugh for `duration` s: eyes squeezed shut, mouth open in bursts, shoulders bobbing. */
  public *laugh(duration: number, energy = 1): ThreadGenerator {
    this.express('happy');
    const rnd = useRandom();
    const ph = rnd.nextFloat() * 6;
    const rate = 7 + rnd.nextFloat() * 3;
    const n0 = this.neck.rotation.x;
    const b0 = this.body.position.y;
    yield* tween(duration, v => {
      const t = v * duration;
      const fade = Math.min(1, v * 8, (1 - v) * 5);
      const k = Math.abs(Math.sin(t * rate + ph));
      this.talk = (0.45 + 0.55 * k) * fade;
      this.body.position.y = b0 + k * 0.025 * energy * fade;
      this.neck.rotation.x = n0 - (0.18 + 0.06 * k) * energy * fade;
      this.redraw();
    });
    this.talk = 0;
    this.neck.rotation.x = n0;
    this.body.position.y = b0;
    this.redraw();
  }

  /** Jump with anticipation squash, stretch in the air and landing squash. */
  public *hop(height = 0.45, duration = 0.55): ThreadGenerator {
    const b = this.body;
    yield* tween(duration * 0.2, v => b.scale.set(1 + 0.08 * v, 1 - 0.12 * v, 1 + 0.08 * v));
    yield* tween(duration * 0.55, v => {
      b.position.y = Math.sin(v * Math.PI) * height;
      const st = Math.max(0, 1 - v * 2);
      b.scale.set(1 - 0.05 * st, 1 + 0.1 * st, 1 - 0.05 * st);
    });
    yield* tween(duration * 0.25, v => {
      const k = Math.sin(v * Math.PI) * (1 - v);
      b.position.y = 0;
      b.scale.set(1 + 0.12 * k, 1 - 0.15 * k, 1 + 0.12 * k);
    });
    b.scale.set(1, 1, 1);
  }

  public *turn(yaw: number, duration = 0.35): ThreadGenerator {
    const from = this.root.rotation.y;
    let d = yaw - from;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    yield* tween(duration, v => (this.root.rotation.y = from + d * easeInOutCubic(v)));
  }

  /** Turn the head (yaw/pitch/tilt in radians). */
  public *headTo(yaw: number, pitch = 0, tilt = 0, duration = 0.3): ThreadGenerator {
    const r0 = this.head.rotation.clone();
    yield* tween(duration, v => {
      const t = easeInOutCubic(v);
      this.head.rotation.set(r0.x + (pitch - r0.x) * t, r0.y + (yaw - r0.y) * t, r0.z + (tilt - r0.z) * t);
    });
  }

  /** Eyes look (-1..1); the head follows a little. */
  public *glance(x: number, y = 0, duration = 0.2): ThreadGenerator {
    const fx = this.look.x;
    const fy = this.look.y;
    const h0 = this.head.rotation.y;
    yield* tween(duration, v => {
      const t = easeInOutCubic(v);
      this.look.set(fx + (x - fx) * t, fy + (y - fy) * t);
      this.head.rotation.y = h0 + (x * 0.35 - h0) * t;
      this.redraw();
    });
  }

  public *blinkOnce(duration = 0.15): ThreadGenerator {
    yield* tween(duration, v => {
      this.blink = Math.sin(v * Math.PI);
      this.redraw();
    });
    this.blink = 0;
    this.redraw();
  }

  /** Mouth flaps for `duration` seconds. */
  public *say(duration: number): ThreadGenerator {
    const rnd = useRandom();
    let t = 0;
    while (t < duration) {
      const d = 0.08 + rnd.nextFloat() * 0.06;
      const to = 0.35 + rnd.nextFloat() * 0.65;
      yield* tween(d, v => {
        this.talk = Math.sin(v * Math.PI) * to;
        this.redraw();
      });
      t += d;
    }
    this.talk = 0;
    this.redraw();
  }

  public *react(e: Expression, height = 0.3): ThreadGenerator {
    this.express(e);
    yield* this.hop(height, 0.45);
  }

  public *wave(duration = 1.1): ThreadGenerator {
    yield* this.pose('wave', 0.25);
    const z0 = this.j.elR.rotation.z;
    yield* tween(duration, v => (this.j.elR.rotation.z = z0 + Math.sin(v * Math.PI * 6) * 0.45));
    yield* this.pose('rest', 0.3);
  }

  /** Breathing, small head sway and blinks. Spawn once: spawn(m.idle()). */
  public *idle(): ThreadGenerator {
    const rnd = useRandom();
    const ph = rnd.nextFloat() * 6;
    while (true) {
      const until = useTime() + 2 + rnd.nextFloat() * 2.5;
      while (useTime() < until) {
        const t = useTime() + ph;
        this.torso.scale.set(1 + Math.sin(t * 2.2) * 0.008, 1 + Math.sin(t * 2.2 + 1) * 0.012, 1);
        this.neck.rotation.z = Math.sin(t * 0.9) * 0.03;
        yield;
      }
      yield* this.blinkOnce();
    }
  }

  /** Scarf tails stream with the wind and the mascot's own speed (call every frame). */
  public update(time: number) {
    if (!this.tails.length) return;
    this.root.updateMatrixWorld();
    const inv = new THREE.Quaternion().copy(this.torso.getWorldQuaternion(new THREE.Quaternion())).invert();
    const w = new THREE.Vector3(this.wind.x, 0, this.wind.y);
    const strength = Math.min(1.4, w.length() + this.speed * 0.25);
    const wl = w.normalize().applyQuaternion(inv);
    for (const tail of this.tails) {
      const pos = tail.mesh.geometry.attributes.position as THREE.BufferAttribute;
      const segs = pos.count / 2 - 1;
      const anchor = new THREE.Vector3(0.1, 0.4, 0.09);
      for (let i = 0; i <= segs; i++) {
        const s = i / segs;
        const flutter = Math.sin(time * 7 + tail.phase - s * 5) * 0.06 * s * strength;
        const lift = s * s * strength * 0.25;
        const dir = new THREE.Vector3(wl.x * strength * 0.8, -1 + lift * 2, wl.z * strength * 0.8 + 0.15).normalize();
        const p = anchor.clone().addScaledVector(dir, s * tail.len);
        p.y += flutter * 0.6;
        const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 0, 1)).normalize();
        if (side.lengthSq() < 0.01) side.set(1, 0, 0);
        const twist = Math.sin(time * 4 + tail.phase + s * 3) * 0.4 * s;
        side.applyAxisAngle(dir, twist);
        for (const [k, e] of [[0, -0.05], [1, 0.05]] as const) {
          const q = p.clone().addScaledVector(side, e).add(new THREE.Vector3(0, 0, flutter));
          pos.setXYZ(i * 2 + k, q.x, q.y, q.z);
        }
      }
      pos.needsUpdate = true;
      tail.mesh.geometry.computeVertexNormals();
    }
  }

  /** World position just above the head (for callouts, tags, bubbles). */
  public headTop(): THREE.Vector3 {
    this.root.updateMatrixWorld();
    return this.head.localToWorld(new THREE.Vector3(0, 0.62, 0));
  }

  /** World position of the face centre (for focus and close-ups). */
  public faceCenter(): THREE.Vector3 {
    this.root.updateMatrixWorld();
    return this.head.localToWorld(new THREE.Vector3(0, 0.25, 0.25));
  }
}
