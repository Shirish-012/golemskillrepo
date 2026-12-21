// Six distinct GOLDEN HOUR regions for giant-nail, spaced 120 m apart along +X so each set is
// self-contained and only the active region is rendered:
//   courtyard (X = 0)     Sunlit red-brick factory courtyard, open steel gates with lit interior,
//                         smokestack + cel smoke, parked ministry sedan, moving background truck,
//                         timber wheeled dolly carrying the gleaming 5.2 m Sculta giant nail.
//   office    (X = 120)   Overcast grey Ministry of Production office, tall mullioned windows with
//                         trees outside, parquet floor, walnut desk, banker's lamp, quota forms,
//                         Sculta rubber hand stamp, filing cabinets, and lit hallway.
//   factory   (X = 240)   Industrial stamping & forging hall: two Sculta nail presses raining wire
//                         needles into crates, manager's chalkboard, glowing brick furnace with
//                         sparks, overhead yellow crane, and Sculta dial floor scale.
//   shop      (X = 360)   Warm sunlit carpentry workshop: honey-pine planks, wood shavings, oak
//                         workbench with pine boards, tool pegboard, garden window, storage alcove.
//   plinth    (X = 480)   Sunlit travertine architectural comparison stage (COUNT vs WEIGHT) and
//                         engraved GOODHART'S LAW 1975 limestone-and-brass monument.
//   meadow    (X = 600)   Lush backlit golden -> dusk green meadow: abandoned rusting 5.2 m giant
//                         nail, footpath, split-rail fence, cottages, distant factory, dusk lamps.
import * as THREE from 'three';
import {Biome} from '@kit/theme';
import {World} from '@kit/world/env';
import {car} from '@kit/world/models';
import {bush, fence, house, lampPost, place, rbox, rock, tree} from '@kit/world/props';
import {canvasTexture, glow, outline, prng, shadows, toon} from '@kit/world/toon';
import {FloorScaleRig, floorScale, giantNail, handStamp, nailPress} from './models';

/** Cohesive painterly GOLDEN HOUR biome (modeled on long-walk's AIRFIELD: warm olive-gold grass,
 * muted slate-lavender roads, soft blue-slate hazy hills — no neon lime!). */
export const FACTORY_BIOME: Biome = {
  name: 'factory-meadow',
  ground: '#7C8E52',
  ground2: '#6B7D46',
  grass: ['#445E30', '#7B964B', '#D0D97C'],
  grassHeight: [0.30, 0.62],
  foliage: ['#3B5838', '#5C7D4A', '#98B46E'],
  trunk: '#5E4434',
  rock: '#948F86',
  hills: '#6D7F94',
  road: '#7D808C',
  roadLine: '#F2EBDD',
  flowers: ['#F5EED8', '#ECCB6A', '#EFA084'],
};

export const REGIONS = {
  courtyard: 0,
  office: 120,
  factory: 240,
  shop: 360,
  plinth: 480,
  meadow: 600,
} as const;
export type RegionName = keyof typeof REGIONS;

const INDOOR = new Set<RegionName>(['office', 'factory', 'shop']);

export interface NailSets {
  /** Switch active region synchronously on every cut (visibility, grass masks, ground y). */
  only(name: RegionName): void;
  /** Deterministic per-frame world update (smoke, falling needles, sparks, traffic, dusk lamps). */
  update(s: number, lights: number): void;
  // Courtyard animated hero
  courtyardDolly: THREE.Group;
  setDollyZ(z: number): void;
  // Office interactive props
  officeStamp: THREE.Group;
  officeWeight: THREE.Group;
  officeBentNail: THREE.Group;
  officeChair: THREE.Group;
  officeDeskLight: THREE.PointLight;
  setOfficePaper(mode: 'blank' | 'stamped' | 'weight'): void;
  // Factory interactive props
  factoryScale: FloorScaleRig;
  factoryCrane: THREE.Group;
  factoryGiantNail: THREE.Group;
  factoryChains: THREE.Group;
  setPressActive(on: boolean): void;
  setForgeGlow(v: number): void;
  // Shop workbench reference
  shopBoardPos: THREE.Vector3;
  // Plinth comparison balance beam
  setPlinthTilt(u: number): void;
}

// ------------------------------------------------------------------ texture helpers
function paintedSign(
  w: number,
  h: number,
  bg: string,
  border: string,
  title: string,
  sub?: string,
  fg = '#FAF6EC',
  subColor = '#FF8A3D',
) {
  const {tex} = canvasTexture(512, Math.max(128, Math.round(512 * (h / w))), ctx => {
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = border;
    ctx.lineWidth = Math.max(6, Math.round(H * 0.045));
    ctx.strokeRect(10, 10, W - 20, H - 20);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fs1 = Math.round(H * (sub ? 0.36 : 0.48));
    ctx.font = `900 ${fs1}px "Barlow Condensed", sans-serif`;
    ctx.fillText(title, W / 2, sub ? H * 0.36 : H * 0.52);
    if (sub) {
      ctx.fillStyle = subColor;
      ctx.font = `800 ${Math.round(H * 0.25)}px "Barlow Condensed", sans-serif`;
      ctx.fillText(sub, W / 2, H * 0.72);
    }
  });
  const mesh = rbox(w, h, 0.08, toon('#ffffff', {map: tex, shade: 'crisp', rim: 0.35}), 0.02);
  return outline(shadows(mesh), 2.0);
}

function brickTexture(seed = 11, base = '#965140', mortar = '#723A2E') {
  const r = prng(seed);
  const {tex} = canvasTexture(512, 512, ctx => {
    ctx.fillStyle = mortar;
    ctx.fillRect(0, 0, 512, 512);
    const rows = 14;
    const cols = 7;
    const bh = 512 / rows;
    const bw = 512 / cols;
    const palette = [base, '#8B4A3B', '#A15A48', '#844638', '#9A5442'];
    for (let row = 0; row < rows; row++) {
      const shift = (row % 2) * (bw * 0.5);
      for (let col = -1; col <= cols; col++) {
        ctx.fillStyle = palette[Math.floor(r() * palette.length)];
        ctx.fillRect(col * bw + shift + 2.5, row * bh + 2.5, bw - 5, bh - 5);
      }
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function concreteTileTexture(seed = 23, base = '#C6C2B8', hazard = false) {
  const r = prng(seed);
  const {tex} = canvasTexture(512, 512, ctx => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = r() > 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.07)';
      ctx.fillRect(r() * 512, r() * 512, 2 + r() * 6, 2 + r() * 6);
    }
    ctx.strokeStyle = 'rgba(40,36,48,0.22)';
    ctx.lineWidth = 4;
    for (let i = 0; i <= 4; i++) {
      const p = i * 128;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 512);
      ctx.moveTo(0, p);
      ctx.lineTo(512, p);
      ctx.stroke();
    }
    if (hazard) {
      ctx.fillStyle = 'rgba(240,185,55,0.25)';
      ctx.fillRect(0, 246, 512, 20);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function parquetTexture(seed = 31) {
  const r = prng(seed);
  const {tex} = canvasTexture(512, 512, ctx => {
    ctx.fillStyle = '#7D6A5A';
    ctx.fillRect(0, 0, 512, 512);
    const cols = ['#847161', '#786556', '#8C7968', '#726052'];
    const pw = 64;
    const ph = 24;
    for (let y = 0; y < 512; y += ph) {
      const off = ((y / ph) % 2) * 32;
      for (let x = -32; x < 512; x += pw) {
        ctx.fillStyle = cols[Math.floor(r() * cols.length)];
        ctx.fillRect(x + off + 1, y + 1, pw - 2, ph - 2);
      }
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function plankTexture(seed = 47) {
  const r = prng(seed);
  const {tex} = canvasTexture(512, 512, ctx => {
    const cols = ['#9E7852', '#926D49', '#A6805A', '#8A6643'];
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = cols[Math.floor(r() * cols.length)];
      ctx.fillRect(0, i * 64, 512, 62);
      ctx.fillStyle = 'rgba(48,28,16,0.22)';
      ctx.fillRect(0, i * 64 + 62, 512, 2);
      const j = Math.floor(r() * 440) + 36;
      ctx.fillRect(j, i * 64, 2, 64);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function woodenCrate(w = 0.85, h = 0.65, d = 0.85, label?: string) {
  const g = new THREE.Group();
  const baseMat = toon('#C4955E', {shade: 'crisp', rim: 0.6});
  const slatMat = toon('#A87B46', {shade: 'crisp', rim: 0.5});
  const body = rbox(w, h, d, baseMat, 0.02);
  body.position.y = h / 2;
  g.add(body);
  // Corner framing rails
  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, h + 0.01, d + 0.03), slatMat);
    post.position.set(sx * (w / 2 - 0.04), h / 2, 0);
    g.add(post);
  }
  for (const sy of [0.06, h - 0.06]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, 0.08, d + 0.03), slatMat);
    rail.position.y = sy;
    g.add(rail);
  }
  if (label) {
    const {tex} = canvasTexture(256, 128, ctx => {
      ctx.fillStyle = '#C4955E';
      ctx.fillRect(0, 0, 256, 128);
      ctx.strokeStyle = '#3B2818';
      ctx.lineWidth = 6;
      ctx.strokeRect(12, 12, 232, 104);
      ctx.fillStyle = '#2B1D12';
      ctx.font = '900 48px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 128, 66);
    });
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 0.72, h * 0.48),
      toon('#ffffff', {map: tex, shade: 'soft'}),
    );
    plate.position.set(0, h / 2, d / 2 + 0.018);
    plate.userData.noOutline = true;
    g.add(plate);
  }
  return outline(shadows(g), 2.0);
}

function wireSpool(r = 0.52, h = 0.62) {
  const g = new THREE.Group();
  const wood = toon('#9E7347', {shade: 'crisp', rim: 0.6});
  const wire = toon('#8D96A4', {shade: 'crisp', rim: 0.85, highlight: 0.35});
  for (const y of [0.04, h - 0.04]) {
    const fl = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.08, 22), wood);
    fl.position.y = y;
    g.add(fl);
  }
  const core = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.76, r * 0.76, h - 0.14, 22), wire);
  core.position.y = h / 2;
  g.add(core);
  return outline(shadows(g), 2.0);
}

function mullionWindow(w: number, h: number, cols = 3, rows = 3, frameColor = '#3A414E', tint = '#DCEAF5', emissive = 0.12) {
  const g = new THREE.Group();
  const fMat = toon(frameColor, {shade: 'crisp', rim: 0.5});
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(w - 0.12, h - 0.12),
    toon(tint, {shade: 'soft', transparent: true, opacity: 0.42, emissive: tint, emissiveIntensity: emissive}),
  );
  glass.userData.noOutline = true;
  g.add(glass);
  // Outer frame
  const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, 0.12), fMat);
  top.position.y = h / 2;
  const bot = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.12, 0.18), fMat);
  bot.position.y = -h / 2;
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.1, h, 0.12), fMat);
  left.position.x = -w / 2;
  const right = left.clone();
  right.position.x = w / 2;
  g.add(top, bot, left, right);
  for (let c = 1; c < cols; c++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.045, h - 0.08, 0.08), fMat);
    m.position.x = -w / 2 + (w * c) / cols;
    g.add(m);
  }
  for (let r = 1; r < rows; r++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, 0.045, 0.08), fMat);
    m.position.y = -h / 2 + (h * r) / rows;
    g.add(m);
  }
  return outline(g, 1.8);
}

// ------------------------------------------------------------------ main builder
export function buildSets(world: World, accent: string): NailSets {
  const b = world.style.biome;
  const groups: Record<RegionName, THREE.Group> = {
    courtyard: new THREE.Group(),
    office: new THREE.Group(),
    factory: new THREE.Group(),
    shop: new THREE.Group(),
    plinth: new THREE.Group(),
    meadow: new THREE.Group(),
  };
  for (const [name, x] of Object.entries(REGIONS) as [RegionName, number][]) {
    groups[name].position.x = x;
    groups[name].visible = false;
    world.root.add(groups[name]);
  }

  // Track dynamic items updated per frame
  const smokePuffs: {mesh: THREE.Mesh; x0: number; y0: number; z0: number; phase: number; scale: number}[] = [];
  const duskLamps: THREE.MeshToonMaterial[] = [];

  // =========================================================================
  // 1. COURTYARD (X = 0) — S1 Hook & S14 Loop
  // =========================================================================
  const cg = groups.courtyard;
  const cTex = concreteTileTexture(17, '#A09DA4');
  cTex.repeat.set(7, 6);
  // Courtyard raised concrete apron (y = -0.02 .. +0.08 -> top surface strictly at y = 0.08)
  const yardSlab = new THREE.Mesh(
    new THREE.BoxGeometry(26, 0.1, 22),
    toon('#ffffff', {map: cTex, shade: 'soft', rim: 0}),
  );
  yardSlab.position.set(0, 0.03, -1);
  yardSlab.receiveShadow = true;
  yardSlab.userData.noOutline = true;
  cg.add(yardSlab);

  // Yellow painted loading lane leading out of the factory gates
  const laneMat = toon('#E8AE38', {shade: 'soft', rim: 0});
  for (const sx of [-2.45, 2.45]) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 12.5), laneMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(sx, 0.084, 0.2);
    stripe.userData.noOutline = true;
    cg.add(stripe);
  }

  // Red-brick factory building facade at z = -6.8 (painterly warm sienna brick, soft darker mortar!)
  const fBrickTex = brickTexture(101, '#985240', '#70382C');
  fBrickTex.repeat.set(4, 2.5);
  const fBrick = toon('#ffffff', {map: fBrickTex, shade: 'crisp', rim: 0.4});
  const trimStone = toon('#E6DEC8', {shade: 'crisp', rim: 0.5});
  const darkRoof = toon('#4B525E', {shade: 'crisp', rim: 0.55});

  const facBuild = new THREE.Group();
  // Left wing & right wing flanking the 6.8 m wide gate opening
  for (const sx of [-1, 1]) {
    const wing = rbox(6.6, 7.6, 8.2, fBrick, 0.06);
    wing.position.set(sx * 6.7, 3.8, -10.8);
    facBuild.add(wing);
    // Stone base plinth & top cornice
    const plinth = rbox(6.75, 0.72, 8.35, trimStone, 0.04);
    plinth.position.set(sx * 6.7, 0.36, -10.8);
    const corn = rbox(6.85, 0.38, 8.45, trimStone, 0.04);
    corn.position.set(sx * 6.7, 7.6, -10.8);
    facBuild.add(plinth, corn);
    // Tall industrial mullioned windows on front facade
    const win = mullionWindow(3.2, 2.8, 3, 3, '#303744', '#FFE5B4', 0.32);
    win.position.set(sx * 6.7, 4.1, -6.66);
    facBuild.add(win);
  }
  // Upper lintel span above the open gates (y = 4.3 .. 7.8)
  const lintel = rbox(7.2, 3.3, 8.2, fBrick, 0.05);
  lintel.position.set(0, 5.95, -10.8);
  const topCorn = rbox(7.4, 0.38, 8.45, trimStone, 0.04);
  topCorn.position.set(0, 7.6, -10.8);
  const sawRoof = rbox(20.6, 1.35, 8.6, darkRoof, 0.08);
  sawRoof.position.set(0, 8.35, -10.8);
  facBuild.add(lintel, topCorn, sawRoof);

  // Lit factory interior corridor behind the open gates (z = -6.8 .. -14.6) — NEVER a solid wall!
  const hallBack = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 4.8),
    toon('#5A4C46', {shade: 'soft', emissive: '#FFBE76', emissiveIntensity: 0.42}),
  );
  hallBack.position.set(0, 2.4, -14.2);
  hallBack.userData.noOutline = true;
  const hallFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(7.4, 8.0),
    toon('#8E867B', {shade: 'soft', emissive: '#FFB86B', emissiveIntensity: 0.16}),
  );
  hallFloor.rotation.x = -Math.PI / 2;
  hallFloor.position.set(0, 0.082, -10.5);
  hallFloor.userData.noOutline = true;
  // Two glowing industrial interior lamps visible deep inside the open gates
  for (const lz of [-8.8, -11.6]) {
    const lShade = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.25, 16), toon('#38464A', {shade: 'crisp'}));
    lShade.position.set(0, 3.9, lz);
    const lBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), glow('#FFE2A8', 2.4));
    lBulb.position.set(0, 3.74, lz);
    lBulb.userData.noOutline = true;
    facBuild.add(lShade, lBulb);
  }
  facBuild.add(hallBack, hallFloor);

  // Bold readable factory fascia sign over the open steel gates
  const facSign = paintedSign(6.8, 1.45, '#252C38', '#FF8A3D', 'STATE NAIL WORKS', 'PLANT NO. 4', '#FAF5E8', '#FF8A3D');
  facSign.position.set(0, 5.75, -6.58);
  facBuild.add(facSign);

  // Double heavy steel factory gates swung wide open (+-65 deg) + hazard bollards
  const gateMat = toon('#4B5868', {shade: 'crisp', rim: 0.7});
  const bollardMat = toon('#F2B830', {shade: 'crisp', rim: 0.7});
  for (const sx of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(sx * 3.35, 0.08, -6.65);
    hinge.rotation.y = sx * -1.08; // swung outward into courtyard
    const leaf = rbox(3.2, 4.15, 0.14, gateMat, 0.03);
    leaf.position.set(-sx * 1.6, 2.08, 0);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.18, 0.24, 0.16), toon('#FF8A3D', {shade: 'crisp'}));
    stripe.position.set(-sx * 1.6, 1.1, 0);
    hinge.add(leaf, stripe);
    facBuild.add(hinge);

    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.95, 12), bollardMat);
    bol.position.set(sx * 3.65, 0.55, -6.1);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.18, 12), toon('#22242C', {shade: 'crisp'}));
    cap.position.set(sx * 3.65, 0.84, -6.1);
    facBuild.add(bol, cap);
  }
  outline(shadows(facBuild), 2.3);
  cg.add(facBuild);

  // Tall red-brick smokestack on left behind factory + cel smoke puffs!
  const stackGrp = new THREE.Group();
  const stackBody = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 1.05, 15.5, 20), fBrick);
  stackBody.position.set(-8.6, 7.75, -10.5);
  const stackBand = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.55, 20), trimStone);
  stackBand.position.set(-8.6, 13.8, -10.5);
  const stackRim = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.62, 0.48, 20), toon('#383C46', {shade: 'crisp'}));
  stackRim.position.set(-8.6, 15.4, -10.5);
  stackGrp.add(stackBody, stackBand, stackRim);
  outline(shadows(stackGrp), 2.3);
  cg.add(stackGrp);

  const smokeMat = toon('#F6F3EE', {shade: 'soft', rim: 0.85, transparent: true, opacity: 0.92});
  for (let i = 0; i < 8; i++) {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.72, 2), smokeMat);
    puff.userData.noOutline = true;
    cg.add(puff);
    smokePuffs.push({mesh: puff, x0: -8.6, y0: 15.9, z0: -10.5, phase: i / 8, scale: 0.72 + (i % 3) * 0.22});
  }

  // Rolling heavy timber-and-steel wheeled dolly carrying the gleaming 5.2 m Sculta giant nail!
  const courtyardDolly = new THREE.Group();
  const dollyDeck = rbox(3.8, 0.16, 1.25, toon('#8A5B32', {shade: 'crisp', rim: 0.65}), 0.03);
  dollyDeck.position.set(0, 0.36, 0);
  const dollyRail = rbox(3.9, 0.08, 1.32, toon('#3A4350', {shade: 'crisp', rim: 0.7}), 0.02);
  dollyRail.position.set(0, 0.27, 0);
  courtyardDolly.add(dollyDeck, dollyRail);

  // Two curved wooden cradles under the giant nail shank (shank bottom = 0.45 when nail.y = 0.14)
  for (const cx of [-1.2, 1.1]) {
    const block = rbox(0.32, 0.16, 0.92, toon('#6F4724', {shade: 'crisp', rim: 0.55}), 0.03);
    block.position.set(cx, 0.47, 0);
    for (const sz of [-0.36, 0.36]) {
      const chock = rbox(0.3, 0.22, 0.18, toon('#6F4724', {shade: 'crisp'}), 0.02);
      chock.position.set(cx, 0.56, sz);
      courtyardDolly.add(chock);
    }
    courtyardDolly.add(block);
  }
  // Rear steel push bar for workers pushing from behind (-Z side, pushing toward +Z)
  const pushBar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.4, 12), toon('#3A4350', {shade: 'crisp'}));
  pushBar.rotation.z = Math.PI / 2;
  pushBar.position.set(0, 0.74, -0.78);
  for (const sx of [-1.5, 0, 1.5]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.44, 10), toon('#3A4350', {shade: 'crisp'}));
    strut.position.set(sx, 0.56, -0.70);
    strut.rotation.x = -0.36;
    courtyardDolly.add(strut);
  }
  courtyardDolly.add(pushBar);

  // Four iron wheels (r = 0.17 m, axle at y = 0.17 above courtyard top y = 0.08)
  const dollyWheels: THREE.Group[] = [];
  for (const sx of [-1.45, 1.45]) {
    for (const sz of [-0.46, 0.46]) {
      const wg = new THREE.Group();
      wg.position.set(sx, 0.17, sz);
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.11, 20), toon('#2A303C', {shade: 'crisp', rim: 0.7}));
      wheel.rotation.z = Math.PI / 2;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 14), toon('#DFA947', {shade: 'crisp'}));
      hub.rotation.z = Math.PI / 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.28, 0.04), toon('#707A8C', {shade: 'crisp'}));
      wg.add(wheel, hub, spoke);
      dollyWheels.push(wg);
      courtyardDolly.add(wg);
    }
  }
  outline(shadows(courtyardDolly), 2.1);

  // Hero 5.2 m Sculta giant nail mounted cleanly on the dolly (head clears yard by 6 cm!)
  const heroYardNail = giantNail({rusty: false, line: 2.6, shadow: false});
  heroYardNail.position.set(0.0, 0.14, 0.0);
  courtyardDolly.add(heroYardNail);
  courtyardDolly.position.set(0, 0.08, -1.6);
  cg.add(courtyardDolly);

  // Lived-in courtyard dressing: real tall tree on left for instant "size of a tree!" scale cue,
  // parked officials' dark sedan on right, shipping crates, wire coils, fence, lamps & moving background car!
  // Brick-and-stone tree planter box around left comparison tree so it never sprouts straight from concrete!
  const planter = new THREE.Group();
  const pRim = rbox(1.75, 0.34, 1.75, trimStone, 0.04);
  pRim.position.set(-5.4, 0.25, -2.4);
  const pSoil = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 1.42), toon('#5C4430', {shade: 'soft'}));
  pSoil.position.set(-5.4, 0.40, -2.4);
  planter.add(pRim, pSoil);
  cg.add(outline(shadows(planter), 2.0));
  cg.add(place(tree(b, 7.2, 14, 'broad'), -5.4, -2.4, 0, 0.36));
  cg.add(place(tree(b, 6.4, 21, 'tall'), -9.8, 3.2));
  cg.add(place(tree(b, 7.2, 29, 'broad'), 9.8, -3.5));
  cg.add(place(tree(b, 6.2, 33, 'broad'), 11.4, 2.8));
  cg.add(place(bush(b, 1.1, 41), -6.4, 1.2));
  cg.add(place(bush(b, 1.0, 44), 8.2, 1.5));

  // Ministry sedan parked on the right edge of the courtyard
  const yardSedan = car('sedan', '#384659', {line: 2.3});
  place(yardSedan.group, 6.4, -2.4, -0.45, 0.08);
  cg.add(yardSedan.group);

  // Wooden nail crates & wire rod coils around courtyard perimeter
  cg.add(place(woodenCrate(0.95, 0.72, 0.95, 'NAILS'), -5.4, -4.6, 0.12, 0.08));
  cg.add(place(woodenCrate(0.95, 0.72, 0.95, 'NAILS'), -4.3, -4.7, -0.08, 0.08));
  cg.add(place(woodenCrate(0.82, 0.62, 0.82), -4.9, -4.65, 0.25, 0.80));
  cg.add(place(wireSpool(0.48, 0.56), 4.6, -4.9, 0, 0.08));
  cg.add(place(wireSpool(0.48, 0.56), 5.65, -4.7, 0.3, 0.08));
  cg.add(place(woodenCrate(0.9, 0.68, 0.9, 'QUOTA'), 4.9, 1.8, -0.22, 0.08));
  // Foreground courtyard dressing: crate on left edge + orange safety cones + painted NO. 4 lane stencil
  cg.add(place(woodenCrate(0.88, 0.64, 0.88, 'NAILS'), -4.4, 2.2, 0.32, 0.08));
  const coneMat = toon('#FF6E2E', {shade: 'crisp', rim: 0.8});
  const coneBand = toon('#FAF7F0', {shade: 'crisp'});
  for (const [cx, cz] of [[-2.65, 2.45], [-2.65, 4.6], [2.65, 4.1]] as [number, number][]) {
    const cone = new THREE.Group();
    const cb = rbox(0.34, 0.05, 0.34, toon('#2A2E38', {shade: 'crisp'}), 0.01);
    cb.position.y = 0.025;
    const cc = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.48, 14), coneMat);
    cc.position.y = 0.28;
    const cs = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.095, 0.11, 14), coneBand);
    cs.position.y = 0.29;
    cone.add(cb, cc, cs);
    cg.add(place(outline(shadows(cone), 1.8), cx, cz, 0, 0.08));
  }

  // Wooden courtyard fence & yard lamps
  cg.add(place(fence(9.5, '#D8CCB4', 1.9), -12.6, -0.5, Math.PI / 2, 0.08));
  cg.add(place(fence(9.5, '#D8CCB4', 1.9), 12.6, -0.5, Math.PI / 2, 0.08));
  cg.add(place(lampPost(5.2, false, '#383F4E'), -5.8, -5.8, -0.3, 0.08));
  cg.add(place(lampPost(5.2, false, '#383F4E'), 5.8, -5.8, Math.PI + 0.3, 0.08));

  // Passing background vehicle on the factory side road (x = +14.8, moving smoothly along Z)
  const yardTraffic = car('suv', '#C4553F', {line: 2.1});
  cg.add(yardTraffic.group);

  // =========================================================================
  // 2. MINISTRY OFFICE (X = 120, INDOOR) — S2, S3, S4, S7
  // =========================================================================
  const og = groups.office;
  const oFloorTex = parquetTexture(31);
  oFloorTex.repeat.set(5, 4);
  const oFloor = new THREE.Mesh(
    new THREE.BoxGeometry(11.6, 0.12, 9.6),
    toon('#ffffff', {map: oFloorTex, shade: 'soft', rim: 0}),
  );
  oFloor.position.set(0, -0.04, -0.2); // top surface strictly at y = +0.02
  oFloor.receiveShadow = true;
  oFloor.userData.noOutline = true;
  og.add(oFloor);

  // Warm creamy-sand plaster walls (like long-walk's acclaimed office!) + deep walnut wainscoting
  const oWallMat = toon('#D6CBB8', {shade: 'soft', rim: 0.15});
  const oWainscot = toon('#563C2B', {shade: 'crisp', rim: 0.3});
  const oCeil = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 10),
    toon('#DCD2C2', {shade: 'soft', emissive: '#C9BEA8', emissiveIntensity: 0.34}),
  );
  oCeil.rotation.x = Math.PI / 2;
  oCeil.position.set(0, 4.4, -0.2);
  oCeil.userData.noOutline = true;
  og.add(oCeil);

  // Back wall (z = -3.4) with window opening on left (x = -3.6 .. -1.4)
  const oBackRight = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.4, 0.24), oWallMat);
  oBackRight.position.set(2.2, 2.2, -3.5);
  const oBackLeft = new THREE.Mesh(new THREE.BoxGeometry(2.2, 4.4, 0.24), oWallMat);
  oBackLeft.position.set(-4.7, 2.2, -3.5);
  const oBackUnder = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 0.24), oWallMat);
  oBackUnder.position.set(-2.5, 0.55, -3.5);
  const oBackOver = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.8, 0.24), oWallMat);
  oBackOver.position.set(-2.5, 4.0, -3.5);
  // Left wall (x = -5.6) + Right wall (x = +5.6) with doorway into lit hallway
  const oLeftWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.4, 9.6), oWallMat);
  oLeftWall.position.set(-5.7, 2.2, -0.2);
  const oRightFront = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.4, 5.4), oWallMat);
  oRightFront.position.set(5.7, 2.2, 1.9);
  const oRightOver = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.8, 2.6), oWallMat);
  oRightOver.position.set(5.7, 3.5, -2.1);
  // Lit hallway behind the office doorway (x = +5.7 .. +8.4)
  const oHallBack = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 4.4),
    toon('#C6BEB0', {shade: 'soft', emissive: '#E6D6B8', emissiveIntensity: 0.38}),
  );
  oHallBack.rotation.y = -Math.PI / 2;
  oHallBack.position.set(8.2, 2.2, -2.0);
  const oHallFloor = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 4.2), toon('#9E8161', {shade: 'soft'}));
  oHallFloor.rotation.x = -Math.PI / 2;
  oHallFloor.position.set(7.0, 0.02, -2.0);
  for (const m of [oBackRight, oBackLeft, oBackUnder, oBackOver, oLeftWall, oRightFront, oRightOver, oHallBack, oHallFloor]) {
    m.receiveShadow = true;
    m.userData.noOutline = true;
    og.add(m);
  }
  // Walnut dado rail / wainscoting on back & front (+Z reverse-shot) walls
  const dadoBack = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.05, 0.08), oWainscot);
  dadoBack.position.set(0, 0.54, -3.35);
  dadoBack.userData.noOutline = true;
  og.add(dadoBack);

  // Enclosed front (+Z) office wall for S4 reverse shot (door, bookshelf & framed poster — no void!)
  const oFrontWall = new THREE.Mesh(new THREE.BoxGeometry(11.6, 4.4, 0.24), oWallMat);
  oFrontWall.position.set(0, 2.2, 4.55);
  oFrontWall.receiveShadow = true;
  oFrontWall.userData.noOutline = true;
  const dadoFront = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.05, 0.08), oWainscot);
  dadoFront.position.set(0, 0.54, 4.40);
  dadoFront.userData.noOutline = true;
  og.add(oFrontWall, dadoFront);
  const fDecor = new THREE.Group();
  // Tall wooden ministry bookcase behind manager
  const shelfBox = rbox(1.55, 2.35, 0.42, oWainscot, 0.03);
  shelfBox.position.set(-0.95, 1.20, 4.18);
  fDecor.add(shelfBox);
  const bkCols = ['#C9383E', '#3A5368', '#D9A744', '#4B6E58', '#6B526E'];
  for (let row = 0; row < 4; row++) {
    for (let bi = 0; bi < 8; bi++) {
      const bk = rbox(0.13, 0.34, 0.28, toon(bkCols[(row * 3 + bi) % bkCols.length], {shade: 'crisp'}), 0.01);
      bk.position.set(-1.52 + bi * 0.16, 0.48 + row * 0.48, 4.08);
      fDecor.add(bk);
    }
  }
  // Panelled walnut entrance door on the right + brass handle
  const oDoor = rbox(1.18, 2.38, 0.08, toon('#6B4A32', {shade: 'crisp', rim: 0.4}), 0.02);
  oDoor.position.set(1.15, 1.21, 4.38);
  const oKnob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), toon('#DFA947', {shade: 'crisp', highlight: 0.4}));
  oKnob.position.set(0.72, 1.02, 4.31);
  fDecor.add(oDoor, oKnob);
  // Framed motivational quota poster tucked right of door so it never hides half-cut behind the manager's head!
  const revPoster = paintedSign(0.88, 1.12, '#2B3444', '#DFA947', 'HIT THE', 'TARGET!', '#FAF5E8', '#FF8A3D');
  revPoster.position.set(2.35, 1.82, 4.36);
  revPoster.rotation.y = Math.PI;
  og.add(outline(shadows(fDecor), 1.9), revPoster);

  // Tall golden-hour office window glowing warm like long-walk's mezzanine office!
  const oWin = mullionWindow(2.25, 2.55, 2, 3, '#3B3F4C', '#FFE6BC', 0.72);
  oWin.position.set(-2.5, 2.38, -3.44);
  og.add(oWin);
  // Subtle diagonal golden sunbeam patches cast onto the walnut-slate office floor from the window
  const sunPatchMat = toon('#FFE0AD', {shade: 'soft', transparent: true, opacity: 0.22, emissive: '#FFD08A', emissiveIntensity: 0.35});
  for (let i = 0; i < 2; i++) {
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.8), sunPatchMat);
    sp.rotation.set(-Math.PI / 2, 0, -0.35);
    sp.position.set(-1.95 + i * 1.45, 0.026, -1.1 + i * 0.65);
    sp.userData.noOutline = true;
    og.add(sp);
  }
  og.add(place(tree(b, 6.6, 71, 'broad'), -2.7, -8.2));
  og.add(place(tree(b, 5.8, 77, 'tall'), -0.4, -10.5));

  // Ministry wall plaque cleanly above FlipBoard in close-ups (like CARPENTRY SHOP!) + wall clock beside it
  const minSign = paintedSign(2.8, 0.72, '#2B3656', '#DFA947', 'MINISTRY OF PRODUCTION', 'NAIL QUOTA BOARD', '#F7F4EC', '#DFA947');
  minSign.position.set(0.75, 3.20, -3.34);
  og.add(minSign);

  const {tex: chartTex} = canvasTexture(256, 320, ctx => {
    ctx.fillStyle = '#F4EFE4';
    ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = '#3B424E';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 246, 310);
    ctx.fillStyle = '#252B36';
    ctx.font = '800 30px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MONTHLY PLAN', 128, 42);
    // Bar chart rising sharply
    const bars = [48, 72, 108, 152, 198];
    bars.forEach((bh, i) => {
      ctx.fillStyle = i === 4 ? '#C9383E' : '#4C6478';
      ctx.fillRect(30 + i * 42, 272 - bh, 28, bh);
    });
    // Upward crimson trend arrow
    ctx.strokeStyle = '#C9383E';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(34, 210);
    ctx.lineTo(130, 145);
    ctx.lineTo(222, 68);
    ctx.stroke();
  });
  const chartFrame = rbox(1.15, 1.45, 0.06, toon('#ffffff', {map: chartTex, shade: 'crisp'}), 0.02);
  chartFrame.position.set(3.25, 2.25, -3.34);
  og.add(outline(shadows(chartFrame), 1.9));

  // Vintage institutional round wall clock
  const clockGrp = new THREE.Group();
  const cRim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 28), toon('#2E3440', {shade: 'crisp'}));
  cRim.rotation.x = Math.PI / 2;
  const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.28, 28), toon('#F7F4EC', {shade: 'soft'}));
  clockFace.position.z = 0.044;
  clockFace.userData.noOutline = true;
  const cH1 = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.16, 0.01), toon('#1D1E26', {shade: 'crisp'}));
  cH1.position.set(0.04, 0.05, 0.05);
  cH1.rotation.z = -0.6;
  const cH2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.21, 0.01), toon('#C9383E', {shade: 'crisp'}));
  cH2.position.set(-0.04, 0.07, 0.052);
  cH2.rotation.z = 0.45;
  clockGrp.add(cRim, clockFace, cH1, cH2);
  clockGrp.position.set(2.95, 3.22, -3.34);
  og.add(outline(clockGrp, 1.8));

  // Steel grey filing cabinets + binders + potted ficus plant
  const cabGrp = new THREE.Group();
  const cabMat = toon('#646E78', {shade: 'crisp', rim: 0.55});
  const handleMat = toon('#D5DAE2', {shade: 'crisp'});
  for (let c = 0; c < 2; c++) {
    const cx = 2.6 + c * 0.72;
    const body = rbox(0.66, 1.55, 0.68, cabMat, 0.03);
    body.position.set(cx, 0.795, -2.95);
    cabGrp.add(body);
    for (let d = 0; d < 4; d++) {
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.06), handleMat);
      h.position.set(cx, 0.25 + d * 0.36, -2.59);
      cabGrp.add(h);
    }
  }
  // Stacked red/cream folders on top of cabinets
  const bCols = ['#C9383E', '#425D73', '#D9A744', '#C9383E'];
  bCols.forEach((col, i) => {
    const f = rbox(0.09, 0.36, 0.28, toon(col, {shade: 'crisp'}), 0.01);
    f.position.set(2.42 + i * 0.11, 1.75, -2.95);
    cabGrp.add(f);
  });
  // Potted office ficus on left near window
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.19, 0.38, 16), toon('#B45A3C', {shade: 'crisp', rim: 0.6}));
  pot.position.set(-3.9, 0.21, -2.75);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.85, 8), toon('#68462B', {shade: 'crisp'}));
  stem.position.set(-3.9, 0.72, -2.75);
  const leaves = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 2), toon('#4F8554', {shade: 'soft', rim: 0.7}));
  leaves.position.set(-3.9, 1.25, -2.75);
  leaves.scale.set(1, 1.15, 1);
  cabGrp.add(pot, stem, leaves);
  og.add(outline(shadows(cabGrp), 2.0));

  // Two ceiling opal globe pendant lamps
  for (const lx of [-1.8, 1.8]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.75, 8), toon('#2A2D36', {shade: 'crisp'}));
    cord.position.set(lx, 4.02, -0.3);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), glow('#FFF4DA', 1.6));
    globe.position.set(lx, 3.62, -0.3);
    globe.userData.noOutline = true;
    og.add(cord, globe);
  }

  // Ministry oak desk scaled accurately for 1.47 m chibi cast (desktop top strictly at y = 0.56!)
  const deskGrp = new THREE.Group();
  const walMat = toon('#7A5334', {shade: 'crisp', rim: 0.6});
  const walDark = toon('#593B24', {shade: 'crisp', rim: 0.5});
  const top = rbox(1.96, 0.08, 0.96, walMat, 0.02);
  top.position.set(0, 0.52, 0); // top surface = 0.56!
  const pedL = rbox(0.46, 0.50, 0.86, walDark, 0.02);
  pedL.position.set(-0.70, 0.27, 0);
  const pedR = pedL.clone();
  pedR.position.x = 0.70;
  const modesty = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.42, 0.05), walDark);
  modesty.position.set(0, 0.30, 0.34);
  // Green leather blotter pad centered on desktop (top y = 0.568)
  const blotter = rbox(0.92, 0.016, 0.58, toon('#2E5947', {shade: 'soft', rim: 0.2}), 0.006);
  blotter.position.set(0.04, 0.568, 0.04);
  // Official's wooden office chair in its own group so S4 reverse shot can hide it cleanly (reset in offstage!)
  const officeChair = new THREE.Group();
  const seat = rbox(0.56, 0.06, 0.52, walDark, 0.02);
  seat.position.set(0, 0.44, -0.58);
  const back = rbox(0.54, 0.56, 0.06, walDark, 0.02);
  back.position.set(0, 0.74, -0.82);
  const baseCol = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.42, 12), toon('#2A2E38', {shade: 'crisp'}));
  baseCol.position.set(0, 0.23, -0.58);
  officeChair.add(seat, back, baseCol);
  og.add(outline(shadows(officeChair), 2.0));
  deskGrp.add(top, pedL, pedR, modesty, blotter);

  // Brass banker's desk lamp (left rear corner)
  const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.035, 16), toon('#DFA947', {shade: 'crisp', highlight: 0.4}));
  lBase.position.set(-0.74, 0.58, -0.22);
  const lStem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.34, 10), toon('#DFA947', {shade: 'crisp'}));
  lStem.position.set(-0.74, 0.74, -0.22);
  const lShade = rbox(0.24, 0.10, 0.14, toon('#247A53', {shade: 'crisp', rim: 0.8}), 0.03);
  lShade.position.set(-0.68, 0.90, -0.18);
  lShade.rotation.z = -0.18;
  const lGlow = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), glow('#FFE4A8', 2.6));
  lGlow.position.set(-0.68, 0.85, -0.18);
  lGlow.userData.noOutline = true;
  deskGrp.add(lBase, lStem, lShade, lGlow);

  // Warm amber practical desk lamp PointLight (same cozy golden glow as long-walk's O.deskLight!)
  const officeDeskLight = new THREE.PointLight('#FFC078', 0, 6.5, 1.35);
  officeDeskLight.position.set(-0.62, 1.05, 0.08);
  og.add(officeDeskLight);

  // Red rubber stamp ink pad + ledger stack + mug of pencils on desk
  const inkBox = rbox(0.22, 0.028, 0.15, toon('#2A2E3A', {shade: 'crisp'}), 0.008);
  inkBox.position.set(0.46, 0.574, 0.14);
  const inkFelt = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.01, 0.11), toon('#C8323B', {shade: 'soft'}));
  inkFelt.position.set(0.46, 0.59, 0.14);
  const ledgers = rbox(0.32, 0.12, 0.24, toon('#55606E', {shade: 'crisp'}), 0.015);
  ledgers.position.set(-0.68, 0.62, 0.20);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.11, 14), toon('#384454', {shade: 'crisp'}));
  cup.position.set(0.72, 0.615, -0.24);
  const pen1 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.17, 8), toon('#E0434B', {shade: 'crisp'}));
  pen1.position.set(0.70, 0.67, -0.23);
  pen1.rotation.z = 0.22;
  const pen2 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 8), toon('#F2C236', {shade: 'crisp'}));
  pen2.position.set(0.74, 0.665, -0.25);
  pen2.rotation.z = -0.18;
  deskGrp.add(inkBox, inkFelt, ledgers, cup, pen1, pen2);

  // Stack of quota order sheets on the green blotter (top sheet canvas switches dynamically!)
  const paperStack = rbox(0.38, 0.025, 0.48, toon('#EAE4D4', {shade: 'soft'}), 0.005);
  paperStack.position.set(0.04, 0.588, 0.06);
  deskGrp.add(paperStack);
  og.add(outline(shadows(deskGrp), 2.0));

  const makePaperTex = (mode: 'blank' | 'stamped' | 'weight') =>
    canvasTexture(256, 320, ctx => {
      ctx.fillStyle = '#FAF6EB';
      ctx.fillRect(0, 0, 256, 320);
      ctx.strokeStyle = '#333A48';
      ctx.lineWidth = 4;
      ctx.strokeRect(12, 12, 232, 296);
      ctx.fillStyle = '#202632';
      ctx.font = '800 28px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('OFFICIAL QUOTA', 128, 46);
      ctx.fillStyle = '#7D8596';
      for (let y = 78; y <= 142; y += 22) ctx.fillRect(28, y, 200, 6);
      if (mode === 'stamped') {
        ctx.save();
        ctx.translate(128, 215);
        ctx.rotate(-0.14);
        ctx.strokeStyle = '#C92B36';
        ctx.lineWidth = 7;
        ctx.strokeRect(-92, -40, 184, 80);
        ctx.fillStyle = '#C92B36';
        ctx.font = '900 32px "Barlow Condensed", sans-serif';
        ctx.fillText('TARGET:', 0, -10);
        ctx.font = '900 38px "Barlow Condensed", sans-serif';
        ctx.fillText('10,000', 0, 24);
        ctx.restore();
      } else if (mode === 'weight') {
        ctx.save();
        ctx.translate(128, 215);
        ctx.rotate(-0.08);
        ctx.strokeStyle = '#D95D24';
        ctx.lineWidth = 7;
        ctx.strokeRect(-96, -40, 192, 80);
        ctx.fillStyle = '#D95D24';
        ctx.font = '900 30px "Barlow Condensed", sans-serif';
        ctx.fillText('NEW RULE:', 0, -10);
        ctx.font = '900 38px "Barlow Condensed", sans-serif';
        ctx.fillText('BY WEIGHT', 0, 24);
        ctx.restore();
      }
    }).tex;

  const paperTex = {
    blank: makePaperTex('blank'),
    stamped: makePaperTex('stamped'),
    weight: makePaperTex('weight'),
  };
  const paperMat = toon('#ffffff', {map: paperTex.blank, shade: 'soft', rim: 0.1});
  const topPaper = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.46), paperMat);
  topPaper.rotation.x = -Math.PI / 2;
  topPaper.position.set(0.04, 0.602, 0.06);
  topPaper.userData.noOutline = true;
  og.add(topPaper);

  // Sculta wooden rubber hand-stamp (`prop-stamp`) positioned on the desk
  const officeStamp = handStamp(2.1);
  officeStamp.position.set(0.46, 0.59, 0.14);
  og.add(officeStamp);

  // Brass calibration weight (revealed in S7 when officials switch rule to WEIGHT!)
  const officeWeight = new THREE.Group();
  const wBody = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.115, 0.17, 22), toon('#DFA947', {shade: 'crisp', rim: 0.9, highlight: 0.45}));
  wBody.position.y = 0.085;
  const wNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.05, 0.04, 16), toon('#DFA947', {shade: 'crisp'}));
  wNeck.position.y = 0.18;
  const wKnob = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 12), toon('#DFA947', {shade: 'crisp', highlight: 0.5}));
  wKnob.position.y = 0.225;
  officeWeight.add(wBody, wNeck, wKnob);
  outline(shadows(officeWeight), 2.0);
  officeWeight.position.set(-0.34, 0.576, 0.16);
  officeWeight.visible = false;
  og.add(officeWeight);

  // Tiny bent needle nail lying on desk for S7 inspection
  const officeBentNail = new THREE.Group();
  const bnMat = toon('#D8E0EC', {shade: 'crisp', highlight: 0.45});
  const bn1 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.14, 10), bnMat);
  bn1.rotation.z = Math.PI / 2;
  bn1.position.set(-0.06, 0.01, 0);
  const bn2 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 10), bnMat);
  bn2.rotation.set(0, 0.9, Math.PI / 2);
  bn2.position.set(0.04, 0.01, 0.05);
  officeBentNail.add(bn1, bn2);
  outline(officeBentNail, 1.6);
  officeBentNail.position.set(0.32, 0.58, 0.20);
  officeBentNail.visible = false;
  og.add(officeBentNail);

  // =========================================================================
  // 3. INDUSTRIAL FACTORY HALL (X = 240, INDOOR) — S5, S8a, S8b, S9
  // =========================================================================
  const fg = groups.factory;
  // Muted slate-lavender factory floor (warms gently under golden sun, holds rich lavender shadows — no bleached white!)
  const facFloorTex = concreteTileTexture(53, '#888B96', true);
  facFloorTex.repeat.set(9, 6);
  const facFloor = new THREE.Mesh(
    new THREE.BoxGeometry(26, 0.12, 22),
    toon('#ffffff', {map: facFloorTex, shade: 'soft', rim: 0}),
  );
  facFloor.position.set(0.5, -0.04, 1.8); // top strictly at y = +0.02
  facFloor.receiveShadow = true;
  facFloor.userData.noOutline = true;
  fg.add(facFloor);

  // Painted yellow/black hazard zone square around the right-bay scale platform (x = +6.2, z = +0.5)
  const {tex: hazTex} = canvasTexture(256, 256, ctx => {
    ctx.fillStyle = '#9EA09C';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#F2B830';
    ctx.lineWidth = 22;
    ctx.strokeRect(14, 14, 228, 228);
    ctx.strokeStyle = '#22242C';
    ctx.lineWidth = 14;
    ctx.setLineDash([22, 22]);
    ctx.strokeRect(14, 14, 228, 228);
  });
  const scalePad = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 3.4),
    toon('#ffffff', {map: hazTex, shade: 'soft', rim: 0}),
  );
  scalePad.rotation.x = -Math.PI / 2;
  scalePad.position.set(6.2, 0.025, 0.5);
  scalePad.userData.noOutline = true;
  fg.add(scalePad);

  // Industrial walls (painterly warm muted brick lower + dusty slate-blue upper + warm non-muddy ceiling)
  const iBrickTex = brickTexture(59, '#8E4E3E', '#6A362A');
  iBrickTex.repeat.set(8, 2);
  const iBrickMat = toon('#ffffff', {map: iBrickTex, shade: 'soft', rim: 0.15});
  const iUpperMat = toon('#6C7785', {shade: 'soft', rim: 0.15});
  const facCeil = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 22),
    toon('#7B8290', {shade: 'soft', emissive: '#8B90A0', emissiveIntensity: 0.30}),
  );
  facCeil.rotation.x = Math.PI / 2;
  facCeil.position.set(0.5, 6.6, 1.8);
  facCeil.userData.noOutline = true;
  fg.add(facCeil);

  const fBackLow = new THREE.Mesh(new THREE.BoxGeometry(26, 3.0, 0.3), iBrickMat);
  fBackLow.position.set(0.5, 1.5, -7.2);
  const fBackHigh = new THREE.Mesh(new THREE.BoxGeometry(26, 3.8, 0.3), iUpperMat);
  fBackHigh.position.set(0.5, 4.9, -7.2);
  const fLeft = new THREE.Mesh(new THREE.BoxGeometry(0.3, 6.8, 22), iBrickMat);
  fLeft.position.set(-12.2, 3.4, 1.8);
  const fRight = new THREE.Mesh(new THREE.BoxGeometry(0.3, 6.8, 22), iBrickMat);
  fRight.position.set(13.2, 3.4, 1.8);
  for (const m of [fBackLow, fBackHigh, fLeft, fRight]) {
    m.receiveShadow = true;
    m.userData.noOutline = true;
    fg.add(m);
  }

  // Steel structural columns, clerestory factory windows, hanging lamps & overhead yellow bridge crane!
  const steelMat = toon('#4B5563', {shade: 'crisp', rim: 0.55});
  const craneYellow = toon('#EFA92E', {shade: 'crisp', rim: 0.75});
  for (const x of [-10, -5, 0, 5, 10]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.34, 6.6, 0.38), steelMat);
    col.position.set(x, 3.3, -6.95);
    fg.add(outline(col, 1.8));
    if (x > -10 && x < 10) {
      const cWin = mullionWindow(3.2, 1.65, 4, 2, '#353B48', '#FFE4B4', 0.68);
      cWin.position.set(x - 2.5, 4.85, -7.02);
      fg.add(cWin);
    }
    // Overhead factory pendant light
    const lampCone = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.26, 16), toon('#344A47', {shade: 'crisp'}));
    lampCone.position.set(x, 5.75, -1.2);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), glow('#FFF1CC', 2.0));
    bulb.position.set(x, 5.58, -1.2);
    bulb.userData.noOutline = true;
    fg.add(lampCone, bulb);
  }
  // Overhead yellow bridge crane girder spanning the entire factory hall
  const craneRail = rbox(24, 0.46, 0.52, craneYellow, 0.04);
  craneRail.position.set(0.5, 5.25, 0.5);
  fg.add(outline(craneRail, 2.0));

  // Overhead factory banner above left/center bays (lowered cleanly below QuotaMeter!)
  const facBanner = paintedSign(4.2, 0.92, '#C83B35', '#F7F1E1', 'QUOTA FIRST!', 'STATE NAIL PLANT NO. 4', '#FAF6EB', '#FFD882');
  facBanner.position.set(-5.2, 2.68, -6.98);
  fg.add(facBanner);

  // ----- BAY A (LEFT, x = -5.5): Two Sculta prop-press machines + raining needle-thin nails!
  const pressL = nailPress(accent, 2.4);
  pressL.position.set(-6.6, 0.02, -1.6);
  const pressR = nailPress(accent, 2.4);
  pressR.position.set(-4.2, 0.02, -1.6);
  fg.add(pressL, pressR);

  // Wire feed spools behind the presses + wooden collection crates in front of chutes (z = -0.35)
  fg.add(place(wireSpool(0.54, 0.65), -6.6, -3.4, 0.2, 0.02));
  fg.add(place(wireSpool(0.54, 0.65), -4.2, -3.4, -0.3, 0.02));
  fg.add(place(woodenCrate(0.95, 0.56, 0.82, '10,000'), -6.6, -0.32, 0.04, 0.02));
  fg.add(place(woodenCrate(0.95, 0.56, 0.82, '10,000'), -4.2, -0.32, -0.05, 0.02));
  fg.add(place(woodenCrate(0.88, 0.66, 0.88, 'NAILS'), -8.4, -0.6, 0.16, 0.02));
  fg.add(place(woodenCrate(0.84, 0.62, 0.84), -8.35, -0.58, -0.1, 0.68));
  fg.add(place(woodenCrate(0.9, 0.64, 0.9, 'NAILS'), -2.4, -3.8, 0.22, 0.02));

  // Glittering mounds of ultra-thin needle nails inside both collection crates + animated falling needles!
  const needleMat = toon('#DCE5F2', {shade: 'crisp', rim: 0.95, highlight: 0.55});
  const moundGeo = new THREE.ConeGeometry(0.42, 0.26, 16);
  for (const px of [-6.6, -4.2]) {
    const mound = new THREE.Mesh(moundGeo, needleMat);
    mound.position.set(px, 0.62, -0.32);
    mound.userData.noOutline = true;
    fg.add(mound);
  }
  const fallingNeedles: {mesh: THREE.Mesh; px: number; phase: number; spreadX: number; rotY: number}[] = [];
  const nGeo = new THREE.CylinderGeometry(0.011, 0.008, 0.26, 6);
  const nr = prng(77);
  for (let i = 0; i < 36; i++) {
    const m = new THREE.Mesh(nGeo, needleMat);
    m.userData.noOutline = true;
    fg.add(m);
    fallingNeedles.push({
      mesh: m,
      px: i % 2 === 0 ? -6.6 : -4.2,
      phase: nr(),
      spreadX: (nr() - 0.5) * 0.42,
      rotY: nr() * Math.PI,
    });
  }

  // ----- BAY B (CENTER, x = 0.2, z = -3.8): Manager's rolling chalkboard (S8a)
  const chalkGrp = new THREE.Group();
  const cFrame = rbox(2.15, 1.38, 0.08, toon('#7A5230', {shade: 'crisp', rim: 0.6}), 0.03);
  cFrame.position.set(0, 1.48, 0);
  const {tex: chalkTex} = canvasTexture(512, 320, ctx => {
    ctx.fillStyle = '#243C36';
    ctx.fillRect(0, 0, 512, 320);
    // Subtle chalk dust smudge
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fillRect(24, 24, 464, 272);
    // Left side: COUNT 10,000 crossed out
    ctx.fillStyle = '#EAE6DA';
    ctx.font = '800 38px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('10,000 TINY', 122, 82);
    // Tiny needle strokes
    ctx.strokeStyle = '#C9D6E6';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(64 + i * 22, 128);
      ctx.lineTo(64 + i * 22, 198);
      ctx.stroke();
    }
    // Orange X crossing out left side
    ctx.strokeStyle = '#FF8A3D';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(46, 114);
    ctx.lineTo(198, 214);
    ctx.moveTo(198, 114);
    ctx.lineTo(46, 214);
    ctx.stroke();

    // Big arrow to right side
    ctx.fillStyle = '#FF8A3D';
    ctx.font = '900 54px sans-serif';
    ctx.fillText('→', 246, 166);

    // Right side: 1 GIANT NAIL!
    ctx.fillStyle = '#FFE08A';
    ctx.font = '900 44px "Barlow Condensed", sans-serif';
    ctx.fillText('1 GIANT!', 380, 82);
    // Giant chalk nail sketch
    ctx.fillStyle = '#F7F3E8';
    ctx.fillRect(302, 134, 18, 66);
    ctx.fillRect(320, 152, 114, 30);
    ctx.beginPath();
    ctx.moveTo(434, 152);
    ctx.lineTo(476, 167);
    ctx.lineTo(434, 182);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7CF0A6';
    ctx.font = '800 32px "Barlow Condensed", sans-serif';
    ctx.fillText('= MAX WEIGHT', 380, 260);
  });
  const chalkFace = new THREE.Mesh(new THREE.PlaneGeometry(1.98, 1.22), toon('#ffffff', {map: chalkTex, shade: 'soft'}));
  chalkFace.position.set(0, 1.48, 0.045);
  chalkFace.userData.noOutline = true;
  for (const sx of [-0.95, 0.95]) {
    const leg = rbox(0.08, 2.05, 0.08, toon('#5D3D22', {shade: 'crisp'}), 0.02);
    leg.position.set(sx, 1.04, 0);
    const foot = rbox(0.12, 0.08, 0.62, toon('#353A46', {shade: 'crisp'}), 0.02);
    foot.position.set(sx, 0.06, 0);
    chalkGrp.add(leg, foot);
  }
  chalkGrp.add(cFrame, chalkFace);
  chalkGrp.position.set(0.3, 0.02, -3.5);
  fg.add(outline(shadows(chalkGrp), 2.0));

  // Tool cabinet & safety shelf behind Bay B
  const toolCab = rbox(1.3, 1.15, 0.64, toon('#B8423A', {shade: 'crisp', rim: 0.6}), 0.03);
  toolCab.position.set(-1.95, 0.60, -5.8);
  fg.add(outline(shadows(toolCab), 2.0));

  // ----- BAY C (RIGHT, x = +6.2): Roaring brick forge furnace + crane sling + Sculta prop-scale!
  const forgeGrp = new THREE.Group();
  const fHood = rbox(3.4, 3.6, 2.1, toon('#6C4842', {shade: 'crisp', rim: 0.55}), 0.08);
  fHood.position.set(6.2, 1.82, -5.8);
  const fFlue = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.95, 3.2, 16), toon('#383E4A', {shade: 'crisp'}));
  fFlue.position.set(6.2, 5.1, -5.8);
  const fArch = rbox(2.05, 1.65, 0.35, toon('#3A3336', {shade: 'crisp'}), 0.05);
  fArch.position.set(6.2, 1.12, -4.72);
  forgeGrp.add(fHood, fFlue, fArch);
  fg.add(outline(shadows(forgeGrp), 2.2));

  // Glowing molten furnace hearth + point light
  const emberMat = toon('#FF7624', {shade: 'soft', emissive: '#FF6A1A', emissiveIntensity: 2.2});
  const emberBox = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.38), emberMat);
  emberBox.position.set(6.2, 1.10, -4.52);
  emberBox.userData.noOutline = true;
  fg.add(emberBox);

  const forgeLight = new THREE.PointLight('#FF7E2E', 0, 14, 1.5);
  forgeLight.position.set(6.2, 1.6, -3.5);
  fg.add(forgeLight);

  // 24 deterministic rising glowing furnace sparks
  const sparks: {mesh: THREE.Mesh; x0: number; z0: number; phase: number; vx: number; h: number}[] = [];
  const sparkMat = glow('#FFB84D', 3.2);
  const sr = prng(88);
  for (let i = 0; i < 24; i++) {
    const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), sparkMat);
    sp.userData.noOutline = true;
    fg.add(sp);
    sparks.push({
      mesh: sp,
      x0: 6.2 + (sr() - 0.5) * 2.8,
      z0: -4.2 + sr() * 3.4,
      phase: sr(),
      vx: (sr() - 0.5) * 0.9,
      h: 2.2 + sr() * 2.4,
    });
  }

  // Hero Sculta Industrial Dial Floor Scale (`prop-scale`) at (6.2, 0.02, +0.5) facing +Z!
  const factoryScale = floorScale(2.5);
  factoryScale.group.position.set(6.2, 0.02, 0.5);
  fg.add(factoryScale.group);

  // Heavy bolted steel V-block weighing cradle on top of the scale deck (y = 0.31 .. 0.62) so the
  // overhanging 5.2 m giant nail's shank rests 100% solidly on the scale with ZERO air gap!
  const cradleGrp = new THREE.Group();
  const crMat = toon('#2F3946', {shade: 'crisp', rim: 0.72});
  const crAccent = toon('#EFA92E', {shade: 'crisp', rim: 0.7});
  const crBase = rbox(1.92, 0.14, 0.92, crMat, 0.02);
  crBase.position.set(6.2, 0.38, 0.58);
  cradleGrp.add(crBase);
  for (const cx of [-0.72, 0.72]) {
    const riser = rbox(0.28, 0.20, 0.86, crMat, 0.02);
    riser.position.set(6.2 + cx, 0.53, 0.58);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.06, 0.88), crAccent);
    band.position.set(6.2 + cx, 0.44, 0.58);
    cradleGrp.add(riser, band);
    for (const sz of [-0.30, 0.30]) {
      const chock = rbox(0.26, 0.18, 0.18, crMat, 0.02);
      chock.position.set(6.2 + cx, 0.62, 0.58 + sz);
      cradleGrp.add(chock);
    }
  }
  fg.add(outline(shadows(cradleGrp), 2.0));

  // Crane hoist trolley + chains + giant forged steel nail hovering / dropping onto the scale deck!
  const factoryCrane = new THREE.Group();
  factoryCrane.position.set(6.2, 0.02, 0.5);
  const factoryGiantNail = giantNail({rusty: false, hot: false, line: 2.6, shadow: false});
  // Resting height on scale deck (scale deck top = y 0.29): main.tsx animates factoryGiantNail.position.y!
  factoryGiantNail.position.set(0, 0.29, 0.08);
  factoryCrane.add(factoryGiantNail);

  const factoryChains = new THREE.Group();
  const chainMat = toon('#2E3440', {shade: 'crisp', rim: 0.7});
  for (const cx of [-1.25, 1.15]) {
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 4.4, 10), chainMat);
    chain.position.set(cx, 2.85, 0.08);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 10, 24), toon('#FF8A3D', {shade: 'crisp'}));
    collar.rotation.y = Math.PI / 2;
    collar.position.set(cx, 0.85, 0.08);
    factoryChains.add(chain, collar);
  }
  const spreader = rbox(2.9, 0.16, 0.24, craneYellow, 0.03);
  spreader.position.set(-0.05, 4.5, 0.08);
  factoryChains.add(spreader);
  outline(factoryChains, 1.8);
  factoryCrane.add(factoryChains);
  fg.add(factoryCrane);

  // =========================================================================
  // 4. CARPENTRY WORKSHOP (X = 360, INDOOR) — S6 Carpenter Bending Nail
  // =========================================================================
  const sg = groups.shop;
  const sFloorTex = plankTexture(67);
  sFloorTex.repeat.set(4, 4);
  const sFloor = new THREE.Mesh(
    new THREE.BoxGeometry(10.4, 0.12, 9.2),
    toon('#ffffff', {map: sFloorTex, shade: 'soft', rim: 0}),
  );
  sFloor.position.set(0, -0.04, -0.2); // top strictly at y = +0.02
  sFloor.receiveShadow = true;
  sFloor.userData.noOutline = true;
  sg.add(sFloor);

  // Warm cream-linen walls + rich honey-walnut dado + warm beamed ceiling
  const sWallMat = toon('#E5D8C2', {shade: 'soft', rim: 0.15});
  const sWoodDado = toon('#8E653E', {shade: 'crisp', rim: 0.3});
  const sCeil = new THREE.Mesh(
    new THREE.PlaneGeometry(10.8, 9.6),
    toon('#D4BC9A', {shade: 'soft', emissive: '#C9AE8A', emissiveIntensity: 0.32}),
  );
  sCeil.rotation.x = Math.PI / 2;
  sCeil.position.set(0, 4.1, -0.2);
  sCeil.userData.noOutline = true;
  sg.add(sCeil);

  // Back wall (z = -2.8) with sunlit garden window on left (-3.3..-1.5) & lit alcove doorway on right (+2.3..+3.7)
  const swMid = new THREE.Mesh(new THREE.BoxGeometry(3.8, 4.1, 0.22), sWallMat);
  swMid.position.set(0.4, 2.05, -2.9);
  const swFarL = new THREE.Mesh(new THREE.BoxGeometry(2.0, 4.1, 0.22), sWallMat);
  swFarL.position.set(-4.3, 2.05, -2.9);
  const swWinLow = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.15, 0.22), sWallMat);
  swWinLow.position.set(-2.4, 0.58, -2.9);
  const swWinHi = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.95, 0.22), sWallMat);
  swWinHi.position.set(-2.4, 3.62, -2.9);
  const swDoorHi = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 0.22), sWallMat);
  swDoorHi.position.set(3.1, 3.4, -2.9);
  const swFarR = new THREE.Mesh(new THREE.BoxGeometry(1.6, 4.1, 0.22), sWallMat);
  swFarR.position.set(4.6, 2.05, -2.9);
  const swSideL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.1, 9.2), sWallMat);
  swSideL.position.set(-5.2, 2.05, -0.2);
  const swSideR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.1, 9.2), sWallMat);
  swSideR.position.set(5.2, 2.05, -0.2);
  // Lit rear timber alcove behind right doorway (z = -2.9 .. -5.2)
  const alcBack = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 3.6),
    toon('#DECBB0', {shade: 'soft', emissive: '#FFE4B8', emissiveIntensity: 0.42}),
  );
  alcBack.position.set(3.1, 1.8, -5.0);
  const alcFloor = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), toon('#B88D5C', {shade: 'soft'}));
  alcFloor.rotation.x = -Math.PI / 2;
  alcFloor.position.set(3.1, 0.02, -3.9);
  for (const m of [swMid, swFarL, swWinLow, swWinHi, swDoorHi, swFarR, swSideL, swSideR, alcBack, alcFloor]) {
    m.receiveShadow = true;
    m.userData.noOutline = true;
    sg.add(m);
  }
  const sDado = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.0, 0.06), sWoodDado);
  sDado.position.set(0.4, 0.52, -2.77);
  sDado.userData.noOutline = true;
  sg.add(sDado);

  // Glowing golden sunlit garden window + outside greenery!
  const sWin = mullionWindow(1.9, 2.05, 2, 2, '#5E3F24', '#FFE8BE', 0.68);
  sWin.position.set(-2.4, 2.15, -2.85);
  sg.add(sWin);
  sg.add(place(tree(b, 6.2, 91, 'broad'), -2.4, -7.2));
  sg.add(place(bush(b, 1.1, 94), -1.0, -5.6));

  // Painted CARPENTRY SHOP sign cleanly above FlipBoard (never sliced behind!) + tool pegboard
  const shopSign = paintedSign(2.15, 0.46, '#4A311E', '#E8B85C', 'CARPENTRY SHOP', undefined, '#FAF4E6');
  shopSign.position.set(0.35, 3.18, -2.75);
  sg.add(shopSign);

  const {tex: pegTex} = canvasTexture(512, 256, ctx => {
    ctx.fillStyle = '#A97848';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#6B4624';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 246);
    // Peg holes grid
    ctx.fillStyle = 'rgba(55,32,14,0.35)';
    for (let x = 28; x < 490; x += 28) {
      for (let y = 28; y < 236; y += 28) {
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Crisp hanging hand-saw silhouette
    ctx.fillStyle = '#C8D0DC';
    ctx.beginPath();
    ctx.moveTo(64, 72);
    ctx.lineTo(235, 56);
    ctx.lineTo(235, 102);
    ctx.lineTo(64, 114);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#C84E37';
    ctx.fillRect(36, 68, 34, 48);
    // Carpenter L-square
    ctx.fillStyle = '#D5DCE6';
    ctx.fillRect(280, 48, 128, 22);
    ctx.fillRect(280, 48, 22, 150);
    // Two hanging clamps / chisels
    ctx.fillStyle = '#384654';
    ctx.fillRect(352, 108, 16, 98);
    ctx.fillRect(408, 108, 16, 98);
    ctx.fillStyle = '#DFA947';
    ctx.fillRect(346, 178, 28, 34);
    ctx.fillRect(402, 178, 28, 34);
  });
  const peg = rbox(2.15, 0.96, 0.06, toon('#ffffff', {map: pegTex, shade: 'crisp'}), 0.02);
  peg.position.set(0.35, 1.32, -2.75);
  sg.add(outline(shadows(peg), 1.9));

  // Heavy butcher-block oak workbench (top strictly at y = 0.64!)
  const benchGrp = new THREE.Group();
  const oakTop = rbox(2.3, 0.10, 0.88, toon('#C8955A', {shade: 'crisp', rim: 0.65}), 0.02);
  oakTop.position.set(0, 0.59, -0.25); // top y = 0.64
  const shelf = rbox(2.05, 0.06, 0.68, toon('#9B6D3D', {shade: 'crisp'}), 0.02);
  shelf.position.set(0, 0.22, -0.25);
  for (const sx of [-1.02, 1.02]) {
    for (const sz of [-0.58, 0.08]) {
      const leg = rbox(0.11, 0.56, 0.11, toon('#855B30', {shade: 'crisp'}), 0.02);
      leg.position.set(sx, 0.30, sz);
      benchGrp.add(leg);
    }
  }
  // Front wooden vise
  const vise = rbox(0.42, 0.14, 0.08, toon('#6A4423', {shade: 'crisp'}), 0.02);
  vise.position.set(-0.68, 0.56, 0.23);
  // Two fresh pine planks stacked on workbench ready to be nailed (within chibi arm reach!)
  const plank1 = rbox(0.86, 0.055, 0.24, toon('#E8C58E', {shade: 'crisp', rim: 0.7}), 0.01);
  plank1.position.set(0.04, 0.668, -0.42);
  const plank2 = rbox(0.68, 0.05, 0.22, toon('#DFB77B', {shade: 'crisp', rim: 0.7}), 0.01);
  plank2.position.set(0.06, 0.718, -0.42);
  plank2.rotation.y = 0.14;
  // Scattered wood shavings + yellow folding ruler + open box of flimsy nails on bench
  const nailBox = rbox(0.24, 0.09, 0.18, toon('#C84B3E', {shade: 'crisp'}), 0.015);
  nailBox.position.set(-0.62, 0.685, -0.26);
  const ruler = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.012, 0.04), toon('#F2C236', {shade: 'crisp'}));
  ruler.position.set(0.64, 0.646, -0.10);
  ruler.rotation.y = -0.35;
  // Wood shavings scattered on bench & plank floor
  const shavMat = toon('#EAD0A0', {shade: 'soft'});
  const shr = prng(113);
  for (let i = 0; i < 18; i++) {
    const sh = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.009, 6, 12, Math.PI * 1.4), shavMat);
    const onBench = i < 7;
    sh.position.set(
      onBench ? (shr() - 0.5) * 1.8 : (shr() - 0.5) * 3.6,
      onBench ? 0.655 : 0.035,
      onBench ? -0.25 + (shr() - 0.5) * 0.6 : 0.6 + shr() * 1.2,
    );
    sh.rotation.set(Math.PI / 2, shr() * 6, shr() * 6);
    sh.userData.noOutline = true;
    benchGrp.add(sh);
  }
  // Stacked spare lumber leaning in back-right corner
  for (let i = 0; i < 4; i++) {
    const lm = rbox(0.16, 1.85, 0.05, toon(i % 2 ? '#DFB87E' : '#CFA366', {shade: 'crisp'}), 0.01);
    lm.position.set(1.95 + i * 0.08, 0.92, -2.42);
    lm.rotation.set(-0.18, 0, -0.06);
    benchGrp.add(lm);
  }
  benchGrp.add(oakTop, shelf, vise, plank1, plank2, nailBox, ruler);
  sg.add(outline(shadows(benchGrp), 2.0));
  const shopBoardPos = new THREE.Vector3(REGIONS.shop + 0.06, 0.745, -0.42);

  // =========================================================================
  // 5. GOODHART'S LAW ARCHITECTURAL PLINTH (X = 480, OUTDOOR) — S10, S11
  // =========================================================================
  const pg = groups.plinth;
  const pTile = concreteTileTexture(73, '#CFC4B4');
  pTile.repeat.set(5, 5);
  const plaza = new THREE.Mesh(
    new THREE.BoxGeometry(18, 0.1, 16),
    toon('#ffffff', {map: pTile, shade: 'soft', rim: 0}),
  );
  plaza.position.set(0, 0.03, -1); // top surface strictly at y = +0.08
  plaza.receiveShadow = true;
  plaza.userData.noOutline = true;
  pg.add(plaza);

  const plinthStone = toon('#ECE4D4', {shade: 'crisp', rim: 0.6});
  const plinthSlate = toon('#333B4A', {shade: 'crisp', rim: 0.7});
  const plinthBrass = toon('#DFA947', {shade: 'crisp', rim: 0.9, highlight: 0.42});

  // Left Pedestal: 10,000 needle-thin pins (COUNT ✓)
  const pLeft = new THREE.Group();
  const baseL = rbox(1.55, 0.92, 1.15, plinthStone, 0.04);
  baseL.position.set(-1.35, 0.54, -0.4);
  const capL = rbox(1.66, 0.09, 1.26, plinthSlate, 0.03);
  capL.position.set(-1.35, 1.03, -0.4);
  const signL = paintedSign(1.38, 0.44, '#242A36', '#76D69C', 'COUNT: 10,000', 'USEFUL: 0', '#76D69C', '#E84855');
  signL.position.set(-1.35, 0.56, 0.19);
  // Gleaming tray + overflowing cone of tiny silver pins
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.52, 0.08, 28), plinthBrass);
  tray.position.set(-1.35, 1.11, -0.4);
  const pinHeap = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.36, 22), needleMat);
  pinHeap.position.set(-1.35, 1.29, -0.4);
  pLeft.add(baseL, capL, signL, tray, pinHeap);
  // Crisp miniature needles sticking subtly out of the heap
  const pr = prng(131);
  for (let i = 0; i < 24; i++) {
    const a = pr() * Math.PI * 2;
    const rad = pr() * 0.38;
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.005, 0.22, 6), needleMat);
    pin.position.set(-1.35 + Math.cos(a) * rad, 1.25 + (1 - rad / 0.45) * 0.18, -0.4 + Math.sin(a) * rad);
    pin.rotation.set((pr() - 0.5) * 1.4, pr() * 3, (pr() - 0.5) * 1.4);
    pin.userData.noOutline = true;
    pLeft.add(pin);
  }
  pg.add(outline(shadows(pLeft), 2.1));

  // Right Pedestal: Giant iron spike smashing a brass balance beam (WEIGHT ✓)
  const pRight = new THREE.Group();
  const baseR = rbox(1.55, 0.92, 1.15, plinthStone, 0.04);
  baseR.position.set(1.35, 0.54, -0.4);
  const capR = rbox(1.66, 0.09, 1.26, plinthSlate, 0.03);
  capR.position.set(1.35, 1.03, -0.4);
  const signR = paintedSign(1.38, 0.44, '#242A36', '#FF8A3D', 'WEIGHT: 1 GIANT', 'USEFUL: 0', '#FF8A3D', '#E84855');
  signR.position.set(1.35, 0.56, 0.19);
  const fulcrum = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 4), plinthBrass);
  fulcrum.position.set(1.35, 1.24, -0.4);
  fulcrum.rotation.y = Math.PI / 4;
  pRight.add(baseR, capR, signR, fulcrum);
  pg.add(outline(shadows(pRight), 2.1));

  const balancePivot = new THREE.Group();
  balancePivot.position.set(1.35, 1.38, -0.4);
  const beam = rbox(1.42, 0.07, 0.16, plinthBrass, 0.02);
  const miniGiant = giantNail({rusty: false, line: 2.0, shadow: false});
  miniGiant.scale.setScalar(0.28);
  miniGiant.position.set(0.12, 0.04, 0);
  balancePivot.add(beam, miniGiant);
  outline(shadows(balancePivot), 1.9);
  pg.add(balancePivot);

  // Center-back Monument Stele: GOODHART'S LAW • 1975 (set back cleanly at z = -6.2 for S11 reveal!)
  const steleGrp = new THREE.Group();
  const sBase = rbox(4.6, 0.42, 1.1, plinthSlate, 0.05);
  sBase.position.set(0, 0.29, -6.2);
  const sWall = rbox(4.1, 3.15, 0.62, plinthStone, 0.06);
  sWall.position.set(0, 2.05, -6.2);
  const sCap = rbox(4.4, 0.22, 0.82, plinthBrass, 0.04);
  sCap.position.set(0, 3.70, -6.2);
  steleGrp.add(sBase, sWall, sCap);

  const {tex: plaqueTex} = canvasTexture(768, 512, ctx => {
    ctx.fillStyle = '#212633';
    ctx.fillRect(0, 0, 768, 512);
    ctx.strokeStyle = '#DFA947';
    ctx.lineWidth = 14;
    ctx.strokeRect(20, 20, 728, 472);
    ctx.strokeStyle = 'rgba(223,169,71,0.4)';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, 696, 440);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FF8A3D';
    ctx.font = '900 108px "Barlow Condensed", sans-serif';
    ctx.fillText("GOODHART'S LAW", 384, 152);

    ctx.fillStyle = '#DFA947';
    ctx.fillRect(194, 224, 380, 5);

    ctx.fillStyle = '#FAF5E8';
    ctx.font = '800 84px "Barlow Condensed", sans-serif';
    ctx.fillText('1975', 384, 294);

    ctx.fillStyle = '#C9CFD9';
    ctx.font = '700 40px "Barlow Condensed", sans-serif';
    ctx.fillText('ECONOMIST CHARLES GOODHART', 384, 388);
  });
  const plaque = rbox(3.35, 2.22, 0.08, toon('#ffffff', {map: plaqueTex, shade: 'crisp', rim: 0.3}), 0.03);
  plaque.position.set(0, 2.15, -5.86);
  steleGrp.add(plaque);
  pg.add(outline(shadows(steleGrp), 2.2));

  // Flanking golden-lit meadow trees & hedges around the architectural courtyard
  pg.add(place(tree(b, 7.2, 141, 'tall'), -4.4, -6.8));
  pg.add(place(tree(b, 7.0, 147, 'tall'), 4.4, -6.8));
  pg.add(place(tree(b, 6.0, 151, 'broad'), -7.2, -2.5));
  pg.add(place(tree(b, 6.2, 157, 'broad'), 7.2, -2.2));
  pg.add(place(bush(b, 1.15, 163), -3.3, -5.8));
  pg.add(place(bush(b, 1.15, 169), 3.3, -5.8));

  // =========================================================================
  // 6. GOLDEN -> DUSK MEADOW (X = 600, OUTDOOR WITH GRASS!) — S12, S13
  // =========================================================================
  const mg = groups.meadow;
  // Hero abandoned RUSTING 5.2 m Sculta giant nail nestled naturally inside the ragged grass clearing!
  const rustyNail = giantNail({rusty: true, line: 2.6, shadow: true});
  rustyNail.position.set(0.2, 0.04, -0.9);
  rustyNail.rotation.set(0, 0.22, 0.02);
  mg.add(rustyNail);

  // Gentle country footpath strip in front of the giant nail (z = +1.8 .. +3.5) for the carpenter's walk
  const pathTex = concreteTileTexture(191, '#CBB38E');
  pathTex.repeat.set(8, 1);
  const path = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 1.85),
    toon('#D4BC96', {shade: 'soft', rim: 0}),
  );
  path.rotation.x = -Math.PI / 2;
  path.position.set(0, 0.025, 2.55);
  path.receiveShadow = true;
  path.userData.noOutline = true;
  mg.add(path);

  // Rustic wooden split-rail fence behind the meadow
  for (let fx = -16; fx <= 16; fx += 8) {
    mg.add(place(fence(8, '#CEB592', 1.6), fx, -7.2));
  }

  // Country wooden lamp posts lined BEHIND the footpath/nail so poles NEVER cross in front of the camera!
  for (const [lx, lz, yaw] of [[-4.8, -3.6, -0.25], [2.4, -3.9, 0.15], [9.2, -3.7, 0.35]] as [number, number, number][]) {
    const lp = lampPost(4.6, false, '#443E46');
    place(lp, lx, lz, yaw);
    // Replace bulb material with controllable emissive lamp
    const bulbMat = toon('#FFF0C8', {shade: 'crisp', emissive: '#FFBE6B', emissiveIntensity: 0});
    lp.traverse(obj => {
      const m = obj as THREE.Mesh;
      if (m.isMesh && m.userData.noOutline) {
        m.material = bulbMat;
      }
    });
    duskLamps.push(bulbMat);
    mg.add(lp);
  }

  // Meadow trees, rocks, bushes, and colorful wildflowers (100% deterministic via prng)
  mg.add(place(tree(b, 7.8, 201, 'broad'), -8.5, -5.8));
  mg.add(place(tree(b, 6.8, 207, 'tall'), 9.2, -6.2));
  mg.add(place(tree(b, 6.2, 211, 'broad'), -13.5, -9.5));
  mg.add(place(tree(b, 7.2, 217, 'broad'), 14.5, -10.0));
  mg.add(place(bush(b, 1.0, 223), -3.8, -3.4));
  mg.add(place(bush(b, 1.15, 227), 4.6, -3.1));
  mg.add(place(rock(b, 0.52, 231), -2.4, -1.6));
  mg.add(place(rock(b, 0.42, 239), 3.3, 0.2));

  const flr = prng(241);
  const fCols = ['#FFF5D6', '#FFD25A', '#FF8A5B', '#D9A8F0'];
  const fGeo = new THREE.SphereGeometry(0.065, 8, 6);
  for (let i = 0; i < 42; i++) {
    const fx = (flr() - 0.5) * 16;
    const fz = -5.8 + flr() * 6.8;
    const fl = new THREE.Mesh(fGeo, toon(fCols[i % fCols.length], {shade: 'soft', rim: 0.4}));
    fl.position.set(fx, 0.14 + flr() * 0.12, fz);
    fl.userData.noOutline = true;
    mg.add(fl);
  }

  // Distant countryside skyline: red-brick nail factory silhouette + smokestack + two warm cottages!
  const distFac = new THREE.Group();
  const dfBody = rbox(9.5, 4.6, 5.2, toon('#9B5848', {shade: 'soft'}), 0.08);
  dfBody.position.set(-12.5, 2.3, -29);
  const dfRoof = rbox(9.8, 0.9, 5.5, toon('#4D5462', {shade: 'soft'}), 0.06);
  dfRoof.position.set(-12.5, 5.0, -29);
  const dfStack = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.78, 11.5, 14), toon('#9B5848', {shade: 'soft'}));
  dfStack.position.set(-16.2, 5.75, -30);
  distFac.add(dfBody, dfRoof, dfStack);
  mg.add(outline(shadows(distFac), 1.6));

  mg.add(place(house(5.6, 3.5, 4.6, '#F4EBDC', '#C4553F'), 5.8, -26, -0.18));
  mg.add(place(house(5.0, 3.2, 4.2, '#ECE2D0', '#5A6D7E'), 14.5, -28, 0.25));

  // ------------------------------------------------------------------ control state
  let active: RegionName = 'courtyard';
  let pressOn = true;
  let forgeLevel = 0.25;

  const setDollyZ = (z: number) => {
    courtyardDolly.position.z = z;
    const rot = z / 0.17;
    for (const w of dollyWheels) w.rotation.x = rot;
  };

  const only = (name: RegionName) => {
    active = name;
    for (const [k, g] of Object.entries(groups) as [RegionName, THREE.Group][]) {
      g.visible = k === name;
    }
    const indoor = INDOOR.has(name);
    // Prevent ANY green/brown terrain z-fighting through indoor floors!
    world.ground.position.y = indoor ? -2.0 : 0.0;
    if (world.grass) {
      for (let i = 0; i < 4; i++) {
        world.grass.mask(i, 0, 0, 0, 0);
        world.grass.clearCircle(i, 0, 0, 0);
      }
      if (indoor) {
        world.grass.mesh.visible = false;
      } else if (name === 'courtyard') {
        world.grass.mesh.visible = true;
        world.grass.mask(0, -13.6, -15.5, 13.6, 10.6);
      } else if (name === 'plinth') {
        world.grass.mesh.visible = true;
        world.grass.mask(0, REGIONS.plinth - 9.4, -9.4, REGIONS.plinth + 9.4, 7.6);
      } else {
        // meadow: full backlit grass with a gentle ragged clearing around the rusted nail & front footpath!
        world.grass.mesh.visible = true;
        world.grass.mask(0, REGIONS.meadow - 24, 1.35, REGIONS.meadow + 24, 3.85);
        world.grass.clearCircle(0, REGIONS.meadow + 0.2, -0.9, 2.35);
      }
    }
  };

  const update = (s: number, lights: number) => {
    // Courtyard smokestack puffs & background road vehicle
    if (active === 'courtyard') {
      for (const p of smokePuffs) {
        const u = (((s * 0.18 + p.phase) % 1) + 1) % 1;
        p.mesh.position.set(p.x0 + u * 4.4, p.y0 + u * 5.2, p.z0 - u * 1.4);
        const sc = p.scale * (0.45 + Math.sin(u * Math.PI) * 1.15);
        p.mesh.scale.setScalar(sc);
      }
      // Passing background car on right side road (wraps cleanly far off camera!)
      const dz = (((s * 4.6 + 18) % 56) + 56) % 56;
      yardTraffic.group.position.set(14.8, 0.02, 24 - dz);
      yardTraffic.group.rotation.y = 0;
      yardTraffic.roll(s * 4.6);
      yardTraffic.setLights(lights);
    }

    // Factory stamping press rhythm, falling wire needles & glowing furnace sparks
    if (active === 'factory') {
      const vib = pressOn ? Math.sin(s * 34) * 0.025 : 0;
      pressL.position.y = 0.02 + Math.abs(vib);
      pressR.position.y = 0.02 + Math.abs(Math.cos(s * 34) * 0.025);
      for (const n of fallingNeedles) {
        n.mesh.visible = pressOn;
        if (!pressOn) continue;
        const u = (((s * 2.1 + n.phase) % 1) + 1) % 1;
        // Stream from press chute lip (y=0.58, z=-0.62) down into crate (y=0.55, z=-0.28)
        n.mesh.position.set(
          n.px + n.spreadX * (0.35 + 0.65 * u),
          0.74 - u * u * 0.24,
          -0.84 + u * 0.56,
        );
        n.mesh.rotation.set(0.45 + u * 1.8, n.rotY, n.spreadX * 2.4);
      }

      // Glowing furnace hearth & sparks
      const flick = 0.85 + 0.15 * Math.sin(s * 17.3) * Math.cos(s * 9.7);
      emberMat.emissiveIntensity = (0.7 + forgeLevel * 2.2) * flick;
      forgeLight.intensity = forgeLevel * 18 * flick;
      for (const sp of sparks) {
        sp.mesh.visible = forgeLevel > 0.15;
        if (!sp.mesh.visible) continue;
        const u = (((s * 0.72 + sp.phase) % 1) + 1) % 1;
        sp.mesh.position.set(
          sp.x0 + sp.vx * u + Math.sin(s * 4 + sp.phase * 10) * 0.18,
          0.55 + u * sp.h,
          sp.z0 + u * 0.65,
        );
        sp.mesh.scale.setScalar(Math.max(0.01, Math.sin(u * Math.PI) * (0.7 + forgeLevel * 0.6)));
      }
    }

    // Meadow dusk lane lamps bloom smoothly ON as lights goes 0 -> 1
    if (active === 'meadow') {
      for (const bm of duskLamps) {
        bm.emissiveIntensity = lights * 3.8;
      }
    }
  };

  return {
    only,
    update,
    courtyardDolly,
    setDollyZ,
    officeStamp,
    officeWeight,
    officeBentNail,
    officeChair,
    officeDeskLight,
    setOfficePaper(mode) {
      paperMat.map = paperTex[mode];
      paperMat.needsUpdate = true;
    },
    factoryScale,
    factoryCrane,
    factoryGiantNail,
    factoryChains,
    setPressActive(on) {
      pressOn = on;
    },
    setForgeGlow(v) {
      forgeLevel = v;
    },
    shopBoardPos,
    setPlinthTilt(u) {
      // Smoothly tilts the balance beam down on the +X giant-nail side
      balancePivot.rotation.z = -Math.max(0, Math.min(1, u)) * 0.34;
    },
  };
}
