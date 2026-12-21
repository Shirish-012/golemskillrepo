// Castle courtyard set: a round flagstone plaza in a meadow, a stone shrine whose open front is
// a falling curtain of molten iron (the crown's pedestal stands inside), a throne on a dais under
// a canopy, braziers, crest banners that wave, a low crenellated wall and a castle on the hill.
// The shrine faces +z (toward the plaza); the curtain plane is z = 0, centred on x = 0.
// Deterministic: the same seed gives the same set. Call `update` every frame.
import * as THREE from 'three';
import {Biome, mix} from '../theme';
import {crest} from './cast';
import {MoltenCurtain, MoltenPool, Sparks} from './molten';
import {throne} from './models';
import {bush, place, rbox, rock, tree} from './props';
import {World} from './env';
import {canvasTexture, outline, prng, shadows, toon} from './toon';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Pedestal centre (z): just behind the curtain, so an arm through the iron reaches the crown. */
const PED_Z = -0.32;
/** Heat-light intensity of the molten curtain. */
const HEAT = 1.7;

// ------------------------------------------------------------------ textures
/** Ashlar stone blocks (cel colours, mortar lines). One tile is `tile` metres square. */
function stoneTexture(base: string, seed: number, rows = 6) {
  const r = prng(seed);
  const W = 512;
  const {tex} = canvasTexture(W, W, ctx => {
    ctx.fillStyle = mix(base, '#3a3040', 0.35);
    ctx.fillRect(0, 0, W, W);
    const h = W / rows;
    for (let row = 0; row < rows; row++) {
      let x = -((row % 2) * 60) - r() * 30;
      while (x < W) {
        const w = 90 + r() * 90;
        ctx.fillStyle = mix(base, r() > 0.5 ? '#ffffff' : '#5a4a50', r() * 0.12);
        for (const dx of [0, W]) ctx.fillRect(x + 3 - dx, row * h + 3, w - 6, h - 6);
        if (r() < 0.35) {
          ctx.fillStyle = mix(base, '#ffffff', 0.18);
          ctx.fillRect(x + 6, row * h + 6, w - 14, 5);
        }
        x += w;
      }
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Flagstones in running bond, varied and worn. */
function flagTexture(base: string, seed: number) {
  const r = prng(seed);
  const W = 1024;
  const {tex} = canvasTexture(W, W, ctx => {
    ctx.fillStyle = mix(base, '#4a3c46', 0.42);
    ctx.fillRect(0, 0, W, W);
    const h = 128;
    for (let row = 0; row < W / h; row++) {
      let x = -(row % 2) * 90 - r() * 40;
      while (x < W) {
        const w = 140 + r() * 120;
        const c = mix(base, r() > 0.5 ? '#ffffff' : '#6a5a5a', r() * 0.14);
        ctx.fillStyle = c;
        for (const dx of [0, W]) {
          ctx.beginPath();
          ctx.roundRect(x + 5 - dx, row * h + 5, w - 10, h - 10, 10);
          ctx.fill();
        }
        // a lit lip on the top edge of each stone (reads as relief under cel light)
        ctx.fillStyle = mix(c, '#ffffff', 0.22);
        ctx.fillRect(x + 12, row * h + 8, w - 26, 6);
        x += w;
      }
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Banner cloth: crimson field, gold border and the crest. */
function bannerTexture(field: string) {
  const {tex} = canvasTexture(256, 640, ctx => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, 256, 640);
    ctx.strokeStyle = '#F2C230';
    ctx.lineWidth = 14;
    ctx.strokeRect(18, 0, 220, 560);
    // swallowtail
    ctx.clearRect(0, 560, 256, 80);
    ctx.fillStyle = field;
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.lineTo(256, 560);
    ctx.lineTo(256, 640);
    ctx.lineTo(128, 585);
    ctx.lineTo(0, 640);
    ctx.closePath();
    ctx.fill();
    crest(ctx, 128, 250, 150);
  });
  return tex;
}

const stone = (color: string, tex: THREE.Texture, rx: number, ry: number) => {
  const t = tex.clone();
  t.needsUpdate = true;
  t.repeat.set(rx, ry);
  return toon('#ffffff', {shade: 'soft', map: t, rim: 0.5, low: 0.3});
};

// ------------------------------------------------------------------ pieces
export interface Flame {
  group: THREE.Group;
  update(t: number, heat: number): void;
}

/** A cel flame: three nested tongues (red-orange, yellow, white core) that flicker. */
export function flame(size = 0.5, seed = 1): Flame {
  const g = new THREE.Group();
  const tongue = (h: number, r: number) => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      pts.push(new THREE.Vector2(r * Math.sin(Math.PI * Math.pow(u, 0.8)) * (1 - u * 0.35), u * h));
    }
    return new THREE.LatheGeometry(pts, 18);
  };
  const layers = [
    [1.0, 0.34, '#FF5A1A', 1.7],
    [0.72, 0.24, '#FFB03A', 2.6],
    [0.42, 0.13, '#FFF2C8', 3.6],
  ] as const;
  const mats: THREE.MeshBasicMaterial[] = [];
  const meshes = layers.map(([h, r, c, k]) => {
    const m = new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(k), fog: false});
    mats.push(m);
    const mesh = new THREE.Mesh(tongue(size * h, size * r), m);
    mesh.userData.noOutline = true;
    g.add(mesh);
    return mesh;
  });
  return {
    group: g,
    update(t, heat) {
      meshes.forEach((m, i) => {
        const ph = seed * 1.7 + i * 2.1;
        m.scale.set(1 + 0.08 * Math.sin(t * 9 + ph), (0.85 + 0.25 * heat) * (1 + 0.14 * Math.sin(t * 13 + ph) + 0.07 * Math.sin(t * 29 + ph * 2)), 1 + 0.08 * Math.cos(t * 11 + ph));
        m.rotation.z = 0.06 * Math.sin(t * 5 + ph);
        m.rotation.x = 0.05 * Math.sin(t * 6.3 + ph);
      });
      mats.forEach((m, i) => m.color.set(layers[i][2]).multiplyScalar(layers[i][3] * (0.75 + 0.35 * heat)));
    },
  };
}

/** An iron brazier on three legs with a flame. Returns the flame and the fire's local point. */
function brazier(seed: number) {
  const g = new THREE.Group();
  const iron = toon('#3A3B42', {shade: 'crisp', rim: 0.8, highlight: 0.25});
  const prof = [[0.0, 0.0], [0.24, 0.02], [0.33, 0.17], [0.35, 0.2], [0.31, 0.2], [0.22, 0.06], [0.0, 0.06]].map(([r, y]) => new THREE.Vector2(r, y));
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), iron);
  bowl.position.y = 0.88;
  g.add(bowl);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.98, 8), iron);
    leg.position.set(Math.cos(a) * 0.2, 0.46, Math.sin(a) * 0.2);
    leg.rotation.set(Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22);
    g.add(leg);
  }
  const coals = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({color: new THREE.Color('#FF6A2A').multiplyScalar(1.6), fog: false}));
  coals.scale.y = 0.3;
  coals.position.y = 1.0;
  coals.userData.noOutline = true;
  g.add(coals);
  const f = flame(0.62, seed);
  f.group.position.y = 1.02;
  g.add(f.group);
  outline(shadows(g, true, false), 2.2);
  return {group: g, flame: f, fire: V(0, 1.25, 0)};
}

interface Banner {
  group: THREE.Group;
  update(t: number): void;
}

/** A crest banner hanging from a pole's crossbar; the cloth ripples with the wind. */
function banner(field: string, seed: number, h = 4.4): Banner {
  const g = new THREE.Group();
  const wood = toon('#5E4031', {shade: 'crisp', rim: 0.8});
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, h, 10), wood);
  pole.position.y = h / 2;
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 8), wood);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, h - 0.18, 0.08);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), toon('#F0B53C', {shade: 'crisp', highlight: 0.4, rim: 1}));
  tip.position.y = h + 0.04;
  g.add(pole, bar, tip);
  const W = 0.86;
  const H = 2.15;
  const geo = new THREE.PlaneGeometry(W, H, 6, 18);
  geo.translate(0, -H / 2, 0);
  const base = Float32Array.from(geo.attributes.position.array as ArrayLike<number>);
  const cloth = new THREE.Mesh(geo, toon('#ffffff', {shade: 'crisp', map: bannerTexture(field), side: THREE.DoubleSide, rim: 0.7, transparent: false}));
  cloth.position.set(0, h - 0.2, 0.1);
  cloth.userData.liveGeometry = true;
  g.add(cloth);
  outline(shadows(g, true, true), 2.2);
  return {
    group: g,
    update(t) {
      const pos = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3];
        const y = base[i * 3 + 1];
        const d = -y / H; // 0 at the bar, 1 at the tail
        const w = Math.sin(y * 2.6 - t * 2.4 + seed + x * 1.3) * 0.07 * d + Math.sin(y * 5.1 - t * 3.7 + seed * 2) * 0.025 * d;
        pos.setXYZ(i, x + Math.sin(t * 0.9 + seed) * 0.04 * d * d, y, w + 0.05 * d * d);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    },
  };
}

// ------------------------------------------------------------------ the set
export interface Courtyard {
  plaza: {center: THREE.Vector3; radius: number};
  shrine: {
    group: THREE.Group;
    curtain: MoltenCurtain;
    pool: MoltenPool;
    /** Where the crown sits (world). */
    pedestalTop: THREE.Vector3;
    /** The heat light in front of the curtain. */
    light: THREE.PointLight;
    width: number;
    height: number;
  };
  throne: {group: THREE.Group; seat: THREE.Vector3; yaw: number; front: THREE.Vector3};
  braziers: {group: THREE.Group; fire: THREE.Vector3; flame: Flame}[];
  sparks: Sparks;
  /** Per frame: `t` real time, `flow` (possibly slowed) flow time, `lights` 0 day .. 1 dusk. */
  update(t: number, flow: number, lights: number): void;
}

export function courtyardSet(world: World, b: Biome, o: {seed?: number} = {}): Courtyard {
  const r = prng(o.seed ?? 5);
  const root = world.root;
  const stoneBase = '#C9BBA3';
  const stoneTex = stoneTexture(stoneBase, 11);
  const updates: ((t: number, flow: number, lights: number) => void)[] = [];

  // ---- plaza
  const center = V(0, 0, 3.4);
  const R = 9.4;
  const ftex = flagTexture('#D2C4AA', 23);
  ftex.repeat.set(R / 1.6, R / 1.6);
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(R, 72), toon('#ffffff', {shade: 'soft', map: ftex, rim: 0}));
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(center.x, 0.012, center.z);
  plaza.receiveShadow = true;
  plaza.userData.noOutline = true;
  root.add(plaza);
  const kerbProf = [[R - 0.06, 0.0], [R, 0.07], [R + 0.38, 0.07], [R + 0.44, 0.0]].map(([x, y]) => new THREE.Vector2(x, y));
  const kerb = new THREE.Mesh(new THREE.LatheGeometry(kerbProf, 96), toon(mix(stoneBase, '#5a4a50', 0.12), {shade: 'soft', rim: 0.4, side: THREE.DoubleSide}));
  kerb.position.copy(center);
  kerb.receiveShadow = true;
  kerb.userData.noOutline = true;
  root.add(kerb);
  world.grass?.clearCircle(0, center.x, center.z, R + 0.5);

  // ---- path in from +z (the way newcomers arrive)
  const ptex = flagTexture('#CDB894', 31);
  ptex.repeat.set(1, 30);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 80), toon('#ffffff', {shade: 'soft', map: ptex, rim: 0}));
  path.rotation.x = -Math.PI / 2;
  path.position.set(0, 0.008, center.z + R + 40);
  path.receiveShadow = true;
  path.userData.noOutline = true;
  root.add(path);
  world.grass?.mask(0, -1.5, center.z + R - 1, 1.5, center.z + R + 82);

  // ---- the shrine
  const shrine = new THREE.Group();
  const SW = 1.62; // opening width
  const SH = 2.34; // opening height (curtain length)
  const wallH = 3.0;
  const blocks = (w: number, h: number, d: number) => rbox(w, h, d, stone(stoneBase, stoneTex, Math.max(1, w / 1.3), Math.max(1, h / 1.3)), 0.05);
  for (const s of [-1, 1]) {
    const side = blocks(0.5, wallH, 1.5);
    side.position.set(s * (SW / 2 + 0.25), wallH / 2, -0.5);
    shrine.add(side);
    // a pilaster in front of each side wall
    const pil = blocks(0.62, wallH + 0.1, 0.22);
    pil.position.set(s * (SW / 2 + 0.29), (wallH + 0.1) / 2, 0.3);
    shrine.add(pil);
  }
  const back = blocks(SW + 1.0, wallH, 0.32);
  back.position.set(0, wallH / 2, -1.1);
  shrine.add(back);
  const lintel = blocks(SW + 1.3, 0.55, 0.72);
  lintel.position.set(0, SH + 0.29, -0.04);
  shrine.add(lintel);
  const roof = blocks(SW + 1.7, 0.26, 1.95);
  roof.position.set(0, wallH + 0.13, -0.45);
  shrine.add(roof);
  const cornice = rbox(SW + 1.9, 0.12, 2.1, toon(mix(stoneBase, '#ffffff', 0.12), {shade: 'soft', rim: 0.6}), 0.04);
  cornice.position.set(0, wallH + 0.31, -0.45);
  shrine.add(cornice);
  // gable with the crest plaque
  const gable = new THREE.Shape();
  gable.moveTo(-(SW / 2 + 0.85), 0);
  gable.lineTo(SW / 2 + 0.85, 0);
  gable.lineTo(0, 0.78);
  gable.closePath();
  const gg = new THREE.ExtrudeGeometry(gable, {depth: 0.3, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2});
  const gm = new THREE.Mesh(gg, toon(stoneBase, {shade: 'soft', rim: 0.6}));
  gm.position.set(0, wallH + 0.37, 0.18);
  shrine.add(gm);
  const {tex: plaqueTex} = canvasTexture(256, 160, ctx => {
    ctx.fillStyle = '#7A1E2E';
    ctx.fillRect(0, 0, 256, 160);
    ctx.strokeStyle = '#F2C230';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 240, 144);
    crest(ctx, 128, 84, 120);
  });
  const plaque = rbox(0.78, 0.48, 0.06, toon('#ffffff', {shade: 'crisp', map: plaqueTex, rim: 0.5}), 0.03);
  plaque.position.set(0, wallH + 0.67, 0.5);
  shrine.add(plaque);
  // the spout lip the iron pours from
  const iron = toon('#34353C', {shade: 'crisp', rim: 0.8, highlight: 0.25});
  const lip = rbox(SW + 0.08, 0.1, 0.26, iron, 0.03);
  lip.position.set(0, SH + 0.03, 0);
  shrine.add(lip);
  // the slot the curtain falls into: an iron frame round a glowing channel
  for (const [w, d, x, z] of [[SW + 0.2, 0.07, 0, -0.15], [SW + 0.2, 0.07, 0, 0.15], [0.07, 0.37, -(SW / 2 + 0.065), 0], [0.07, 0.37, SW / 2 + 0.065, 0]] as const) {
    const bar = rbox(w, 0.07, d, iron, 0.02);
    bar.position.set(x, 0.035, z);
    shrine.add(bar);
  }
  // pedestal with a velvet cushion
  // (sized for the crown, 0.47 m across; low enough for a chibi arm to reach through the iron)
  const ped = new THREE.Group();
  const pale = toon(mix(stoneBase, '#ffffff', 0.12), {shade: 'soft', rim: 0.6});
  const pbase = rbox(0.5, 0.08, 0.5, pale, 0.025);
  pbase.position.y = 0.04;
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.6, 24), pale);
  col.position.y = 0.38;
  const cap = rbox(0.54, 0.06, 0.54, pale, 0.02);
  cap.position.y = 0.71;
  const cushion = rbox(0.48, 0.08, 0.48, toon('#A81F3A', {shade: 'crisp', rim: 0.6}), 0.035);
  cushion.position.y = 0.78;
  ped.add(pbase, col, cap, cushion);
  ped.position.set(0, 0, PED_Z);
  shrine.add(ped);
  outline(shadows(shrine, true, true), 2.4);
  root.add(shrine);
  const pedestalTop = V(0, 0.82, PED_Z);

  // the molten iron: curtain, channel, heat glow, light
  const curtain = new MoltenCurtain({width: SW - 0.04, height: SH, seed: 17});
  curtain.group.position.set(0, 0.02, 0);
  root.add(curtain.group);
  const pool = new MoltenPool(SW + 0.02, 0.24, 5);
  pool.mesh.position.set(0, 0.05, 0);
  root.add(pool.mesh);
  // the iron is the key light of everything near it: an even warm light out to ~3.5 m that
  // fades by 5 m (no inverse-square hot spot on whoever stands closest)
  const light = new THREE.PointLight('#FF8A3D', HEAT, 5.2, 0);
  light.position.set(0, 1.05, 0.22);
  root.add(light);
  const sparks = new Sparks(700, 3);
  sparks.stream({
    rate: 26,
    at: b0 => V(Math.sin(b0 * 91.7) * 0.72, 0.07, Math.sin(b0 * 57.3) * 0.05),
    dir: V(0, 1, 0.55),
    spread: 0.75,
    speed: [1.4, 3.4],
    life: [0.35, 0.9],
    floor: 0.012,
  });
  sparks.stream({
    rate: 5,
    at: b0 => V(Math.sin(b0 * 37.1) * 0.7, SH - 0.02, 0.08),
    dir: V(0, -0.3, 1),
    spread: 0.6,
    speed: [0.6, 1.6],
    life: [0.4, 0.9],
    floor: 0.012,
    size: 0.8,
  });
  root.add(sparks.mesh);
  updates.push((t, flow) => {
    curtain.update(flow);
    pool.update(flow);
    sparks.update(flow);
    const fl = 1 + 0.06 * Math.sin(t * 17) + 0.04 * Math.sin(t * 31 + 1);
    light.intensity = HEAT * fl;
  });

  // ---- throne on a dais, under a canopy
  const tpos = V(-4.3, 0, 2.6);
  const dais = new THREE.Group();
  const s1 = rbox(2.5, 0.16, 2.1, stone(stoneBase, stoneTex, 2, 0.3), 0.04);
  s1.position.y = 0.08;
  const s2 = rbox(1.9, 0.16, 1.55, stone(stoneBase, stoneTex, 1.5, 0.3), 0.04);
  s2.position.set(0, 0.24, -0.1);
  dais.add(s1, s2);
  const carpet = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.012, 1.4), toon('#B3263A', {shade: 'crisp', rim: 0.3}));
  carpet.position.set(0, 0.325, 0.25);
  const carpet2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.012, 0.7), toon('#B3263A', {shade: 'crisp', rim: 0.3}));
  carpet2.position.set(0, 0.165, 0.85);
  dais.add(carpet, carpet2);
  const th = throne();
  th.position.set(0, 0.32, -0.25);
  dais.add(th);
  // canopy: four gilt posts and a crimson roof with a valance
  const gilt = toon('#F0B53C', {shade: 'crisp', rim: 1, highlight: 0.4});
  for (const [x, z] of [[-0.95, -0.85], [0.95, -0.85], [-0.95, 0.75], [0.95, 0.75]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.7, 10), gilt);
    p.position.set(x, 0.32 + 1.35, z);
    dais.add(p);
  }
  const canopy = rbox(2.15, 0.1, 1.85, toon('#9C1F33', {shade: 'crisp', rim: 0.6}), 0.03);
  canopy.position.set(0, 3.06, -0.05);
  dais.add(canopy);
  const {tex: valTex} = canvasTexture(512, 64, ctx => {
    ctx.fillStyle = '#9C1F33';
    ctx.fillRect(0, 0, 512, 40);
    ctx.fillStyle = '#F2C230';
    ctx.fillRect(0, 30, 512, 6);
    for (let x = 0; x < 512; x += 32) {
      ctx.fillStyle = '#9C1F33';
      ctx.beginPath();
      ctx.arc(x + 16, 40, 16, 0, Math.PI);
      ctx.fill();
    }
  });
  for (const [w, x, z, ry] of [[2.15, 0, 0.88, 0], [1.85, -1.07, -0.05, Math.PI / 2], [1.85, 1.07, -0.05, -Math.PI / 2]] as const) {
    const val = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.28), toon('#ffffff', {shade: 'crisp', map: valTex, side: THREE.DoubleSide, transparent: true, rim: 0.4}));
    val.position.set(x, 2.89, z);
    val.rotation.y = ry;
    dais.add(val);
  }
  outline(shadows(dais, true, true), 2.4);
  // face the space in front of the shrine
  const look = V(0.4, 0, 1.6).sub(tpos);
  const yaw = Math.atan2(look.x, look.z);
  dais.position.copy(tpos);
  dais.rotation.y = yaw;
  root.add(dais);
  dais.updateMatrixWorld();
  const seat = V(0, 0.32 + 0.27, -0.25).applyMatrix4(dais.matrixWorld);
  const front = V(0, 0.32, 0.3).applyMatrix4(dais.matrixWorld);

  // ---- braziers
  const braziers: Courtyard['braziers'] = [];
  for (const [i, x, z] of [[0, -2.15, 0.85], [1, 2.15, 0.85], [2, -2.9, 9.4], [3, 2.9, 9.4]] as const) {
    const bz = brazier(i + 1);
    place(bz.group, x, z);
    root.add(bz.group);
    braziers.push({group: bz.group, fire: bz.fire.clone().add(V(x, 0, z)), flame: bz.flame});
    updates.push((t, _f, lights) => bz.flame.update(t, 0.55 + 0.45 * lights));
  }
  const fireLight = new THREE.PointLight('#FFA54A', 0, 0, 2);
  fireLight.position.set(0, 1.6, 9.4);
  root.add(fireLight);
  updates.push((t, _f, lights) => (fireLight.intensity = lights * 9 * (1 + 0.05 * Math.sin(t * 13))));

  // ---- banners
  const banners: Banner[] = [];
  for (const [i, x, z, ry] of [[0, -2.7, -0.7, 0.25], [1, 2.7, -0.7, -0.25], [2, -7.6, 2.4, 0.9], [3, 7.6, 2.4, -0.9], [4, -6.2, 7.8, 1.9], [5, 6.2, 7.8, -1.9]] as const) {
    const bn = banner(i % 2 ? '#9C1F33' : '#A3243A', i * 1.9 + 0.5);
    place(bn.group, x, z, ry);
    root.add(bn.group);
    banners.push(bn);
  }
  updates.push(t => banners.forEach(bn => bn.update(t)));

  // ---- low crenellated wall round the back of the plaza
  const wallMat = stone(stoneBase, stoneTex, 2, 1);
  const merlonMat = toon(mix(stoneBase, '#ffffff', 0.06), {shade: 'soft', rim: 0.6});
  const wall = new THREE.Group();
  const WR = R + 2.2;
  for (let a = 118; a <= 242; a += 8) {
    const rad = (a * Math.PI) / 180;
    const seg = rbox(2.95, 1.5, 0.55, wallMat, 0.04);
    const x = center.x + Math.sin(rad) * WR;
    const z = center.z + Math.cos(rad) * WR;
    seg.position.set(x, 0.75, z);
    seg.rotation.y = rad;
    wall.add(seg);
    for (const dx of [-0.95, 0, 0.95]) {
      const mer = rbox(0.5, 0.42, 0.58, merlonMat, 0.04);
      mer.position.set(x + Math.cos(rad) * dx, 1.7, z - Math.sin(rad) * dx);
      mer.rotation.y = rad;
      wall.add(mer);
    }
  }
  outline(shadows(wall, true, true), 2.2);
  root.add(wall);

  // ---- the castle on the hill (right, behind): keep, towers with cone roofs, curtain walls
  const castle = new THREE.Group();
  const cstone = '#D8CBB5';
  const ctex = stoneTexture(cstone, 41, 8);
  const roofMat = toon('#4A63A8', {shade: 'crisp', rim: 0.8, highlight: 0.15});
  const tower = (x: number, z: number, rad: number, h: number) => {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.06, h, 28), stone(cstone, ctex, 3, h / 3));
    body.position.set(x, h / 2, z);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.12, rad * 1.12, 0.9, 28), toon(mix(cstone, '#ffffff', 0.08), {shade: 'soft', rim: 0.6}));
    ring.position.set(x, h + 0.45, z);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(rad * 1.3, rad * 2.3, 28), roofMat);
    cone.position.set(x, h + 0.9 + rad * 1.15, z);
    castle.add(body, ring, cone);
    const flagH = h + 0.9 + rad * 2.3;
    const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 6), toon('#5E4031', {shade: 'crisp'}));
    fp.position.set(x, flagH + 1.0, z);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.9), toon('#B3263A', {shade: 'crisp', side: THREE.DoubleSide, rim: 0.7}));
    fl.position.set(x + 0.8, flagH + 1.6, z);
    castle.add(fp, fl);
  };
  const keep = rbox(9, 15, 9, stone(cstone, ctex, 6, 10), 0.1);
  keep.position.set(36, 7.5, -48);
  castle.add(keep);
  for (const dx of [-3.6, -1.2, 1.2, 3.6])
    for (const s of [-1, 1]) {
      const m1 = rbox(1.3, 1.2, 1.0, merlonMat, 0.05);
      m1.position.set(36 + dx, 15.6, -48 + s * 4.3);
      const m2 = rbox(1.0, 1.2, 1.3, merlonMat, 0.05);
      m2.position.set(36 + s * 4.3, 15.6, -48 + dx);
      castle.add(m1, m2);
    }
  tower(24, -36, 2.6, 13);
  tower(47, -38, 3.0, 17);
  tower(30, -62, 2.8, 15);
  tower(50, -60, 2.4, 12);
  for (const [x, z, w, ry] of [[35.5, -37, 22, 0.08], [27, -49, 25, 1.45], [48.5, -49, 21, 1.6]] as const) {
    const cw = rbox(w, 8, 2.2, stone(cstone, ctex, w / 3, 3), 0.08);
    cw.position.set(x, 4, z);
    cw.rotation.y = ry;
    castle.add(cw);
  }
  outline(shadows(castle, true, true), 2.6);
  root.add(castle);

  // ---- trees, bushes, rocks around the meadow (clear of the plaza, path and castle)
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2;
    const d = R + 5 + r() * 38;
    const x = center.x + Math.sin(a) * d;
    const z = center.z + Math.cos(a) * d;
    if (Math.abs(x) < 4 && z > center.z) continue; // keep the path open
    if (x > 16 && z < -26) continue; // castle grounds
    if (z < -3 && Math.abs(x + (z + 3) * 0.18) < 7) continue; // the sky behind the shrine stays open
    root.add(place(tree(b, 5 + r() * 4.5, Math.floor(r() * 1e6), r() < 0.25 ? 'tall' : 'broad'), x, z, r() * 6));
  }
  for (let i = 0; i < 40; i++) {
    const a = r() * Math.PI * 2;
    const d = R + 1.2 + r() * 12;
    const x = center.x + Math.sin(a) * d;
    const z = center.z + Math.cos(a) * d;
    if (Math.abs(x) < 2.4 && z > center.z) continue;
    root.add(place(r() < 0.75 ? bush(b, 0.6 + r() * 0.6, Math.floor(r() * 1e6)) : rock(b, 0.35 + r() * 0.4, Math.floor(r() * 1e6)), x, z, r() * 6));
  }

  return {
    plaza: {center, radius: R},
    shrine: {group: shrine, curtain, pool, pedestalTop, light, width: SW, height: SH},
    throne: {group: dais, seat, yaw, front},
    braziers,
    sparks,
    update(t, flow, lights) {
      for (const u of updates) u(t, flow, lights);
    },
  };
}
