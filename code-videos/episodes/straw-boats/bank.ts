// The allies' bank (south, +z): Zhou Yu's command pavilion on a dais (red lacquer posts, a
// hipped red canopy with a gold cloud valance, 周 banners), the low table with the pledge
// scroll (its seal is pressed on cue), a willow by the water and a plank pier.
// Everything here faces north across the river toward the enemy's camp.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {World} from '@kit/world/env';
import {canvasTexture, outline, prng, shadows, toon} from '@kit/world/toon';
import {SHORE, WATER_Y} from './river';

export const BANK = {
  /** Pavilion centre (dais top at y = DAIS). */
  pav: new THREE.Vector3(-30, 0, 158),
  dais: 0.18,
  /** Table top (world y) and its centre. */
  tableY: 0.6,
  table: new THREE.Vector3(-30, 0.6, 157.4),
  willow: new THREE.Vector3(-17, 0, 146.5),
  /** The stool by the willow, out past the hanging strands (the time-lapse seat). */
  seat: new THREE.Vector3(-14.5, 0, 144.1),
  pier: {x: -8, z0: SHORE.south + 2, z1: SHORE.south - 13, y: 0.12},
};

const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const KAI = "'Kaiti SC', 'STKaiti', 'Songti SC', 'PingFang SC', serif";

/** The pledge scroll's paper: a title, columns of brushed text, and (once sealed) a red seal. */
function scrollPainter(sealed: number) {
  return (ctx: CanvasRenderingContext2D) => {
    const W = 1024;
    const H = 480;
    ctx.fillStyle = '#F4EBD4';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#B8322A';
    ctx.lineWidth = 6;
    ctx.strokeRect(26, 26, W - 52, H - 52);
    ctx.fillStyle = '#1E1A22';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // the title in large characters down the right-hand column
    ctx.font = `900 92px ${KAI}`;
    ['軍', '令', '狀'].forEach((c, i) => ctx.fillText(c, W - 110, 110 + i * 112));
    // columns of text (read right to left)
    ctx.font = `700 46px ${KAI}`;
    const cols = ['十萬枝箭', '三日為期', '如違軍令', '甘當重罰', '諸葛亮立'];
    cols.forEach((t, i) => {
      [...t].forEach((c, j) => ctx.fillText(c, W - 260 - i * 108, 100 + j * 62));
    });
    if (sealed > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, sealed);
      ctx.translate(250, 340);
      ctx.rotate(-0.06);
      ctx.fillStyle = '#C8302A';
      ctx.fillRect(-78, -78, 156, 156);
      ctx.fillStyle = '#F4EBD4';
      ctx.font = `900 58px ${KAI}`;
      ctx.fillText('諸葛', 0, -30);
      ctx.fillText('之印', 0, 36);
      ctx.restore();
    }
  };
}

export interface Bank {
  group: THREE.Group;
  /** Press the seal onto the scroll (0..1 ink). */
  seal(amount: number): void;
  /** World point at the centre of the scroll's paper, and where the seal lands. */
  scrollCenter: THREE.Vector3;
  sealPoint: THREE.Vector3;
  /** The seal prop (a jade block with a lion-knob handle): move it with the hand. */
  sealProp: THREE.Group;
  willowUpdate(t: number): void;
  banners: {update(t: number): void}[];
}

export function buildBank(world: World): Bank {
  const g = new THREE.Group();
  const B = BANK;
  const r = prng(55);
  const lacquer = toon('#A8281F', {shade: 'crisp', rim: 0.9, highlight: 0.2});
  const gold = toon('#E2B04A', {shade: 'crisp', rim: 1, highlight: 0.35});
  const woodDark = toon('#4A3024', {shade: 'crisp', rim: 0.7});
  const boards = toon('#8E6A48', {shade: 'soft', rim: 0.4});

  // ---------------------------------------------------------------- pavilion
  const pav = new THREE.Group();
  const dais = new THREE.Mesh(new THREE.BoxGeometry(5.6, B.dais, 4.4), toon('#7A6A5A', {shade: 'soft', rim: 0.4}));
  dais.position.y = B.dais / 2;
  const floor = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.02, 4.1), boards);
  floor.position.y = B.dais + 0.01;
  pav.add(dais, floor);
  const hw = 2.4;
  const hd = 1.85;
  const H = 2.75;
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, H, 14), lacquer);
      post.position.set(sx * hw, B.dais + H / 2, sz * hd);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.14, 14), toon('#6A5A4A', {shade: 'crisp'}));
      foot.position.set(sx * hw, B.dais + 0.07, sz * hd);
      pav.add(post, foot);
    }
  for (const [w, d, x, z] of [[hw * 2 + 0.3, 0.16, 0, hd], [hw * 2 + 0.3, 0.16, 0, -hd], [0.16, hd * 2 + 0.3, hw, 0], [0.16, hd * 2 + 0.3, -hw, 0]] as const) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), lacquer);
    beam.position.set(x, B.dais + H + 0.05, z);
    pav.add(beam);
  }
  // hipped canopy: a four-sided pyramid stretched to the rectangle, deep red with a gold ridge
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1, 1.25, 4, 1), toon('#8E2324', {shade: 'soft', rim: 0.7, side: THREE.DoubleSide}));
  roof.rotation.y = Math.PI / 4;
  roof.scale.set((hw + 0.55) * Math.SQRT2, 1, (hd + 0.55) * Math.SQRT2);
  roof.position.y = B.dais + H + 0.15 + 0.62;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), gold);
  knob.position.y = B.dais + H + 0.15 + 1.25;
  pav.add(roof, knob);
  // valance: a gold-cloud band hanging round the roof edge
  const {tex: vtex} = canvasTexture(1024, 96, ctx => {
    ctx.fillStyle = '#9E2A28';
    ctx.fillRect(0, 0, 1024, 96);
    ctx.fillStyle = '#E2B04A';
    ctx.fillRect(0, 0, 1024, 10);
    for (let x = 0; x < 1024; x += 64) {
      ctx.beginPath();
      ctx.arc(x + 32, 44, 13, Math.PI, 0);
      ctx.arc(x + 45, 44, 13, Math.PI, Math.PI * 2.5);
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#E2B04A';
      ctx.stroke();
    }
    // scalloped hem
    ctx.clearRect(0, 74, 1024, 22);
    for (let x = 0; x < 1024; x += 32) {
      ctx.beginPath();
      ctx.arc(x + 16, 72, 16, 0, Math.PI);
      ctx.fillStyle = '#9E2A28';
      ctx.fill();
    }
  });
  vtex.wrapS = THREE.RepeatWrapping;
  const valMat = toon('#ffffff', {shade: 'crisp', map: vtex, side: THREE.DoubleSide, rim: 0.6, transparent: true});
  valMat.alphaTest = 0.5;
  for (const [w, x, z, ry] of [[hw * 2 + 1.1, 0, hd + 0.55, 0], [hw * 2 + 1.1, 0, -(hd + 0.55), 0], [hd * 2 + 1.1, hw + 0.55, 0, Math.PI / 2], [hd * 2 + 1.1, -(hw + 0.55), 0, Math.PI / 2]] as const) {
    const t = vtex.clone();
    t.needsUpdate = true;
    t.repeat.set(w / 2.6, 1);
    const m = valMat.clone();
    m.map = t;
    const val = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.34), m);
    val.position.set(x, B.dais + H + 0.0, z);
    val.rotation.y = ry;
    pav.add(val);
  }
  // the low table with the scroll, an inkstone, a brush and the seal
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.07, 0.8), toon('#5E3A28', {shade: 'crisp', rim: 0.7, highlight: 0.15}));
  top.position.set(0, B.tableY - 0.035, -0.6);
  pav.add(top);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, B.tableY - B.dais - 0.07, 0.07), woodDark);
      leg.position.set(sx * 0.7, B.dais + (B.tableY - B.dais - 0.07) / 2, -0.6 + sz * 0.32);
      pav.add(leg);
    }
  const scroll = canvasTexture(1024, 480, scrollPainter(0));
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.43), toon('#ffffff', {shade: 'soft', map: scroll.tex, rim: 0.2}));
  paper.rotation.x = -Math.PI / 2;
  paper.position.set(-0.08, B.tableY + 0.004, -0.58);
  paper.userData.noOutline = true;
  pav.add(paper);
  for (const sx of [-1, 1]) {
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 16), toon('#6E4A2E', {shade: 'crisp', rim: 0.8}));
    roll.rotation.x = Math.PI / 2;
    roll.position.set(-0.08 + sx * 0.475, B.tableY + 0.03, -0.58);
    pav.add(roll);
    for (const sz of [-1, 1]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 14), gold);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(-0.08 + sx * 0.475, B.tableY + 0.03, -0.58 + sz * 0.26);
      pav.add(cap);
    }
  }
  const ink = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.22), toon('#24222A', {shade: 'crisp', highlight: 0.3}));
  ink.position.set(0.58, B.tableY + 0.02, -0.66);
  const brush = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.26, 8), toon('#7A5A3A', {shade: 'crisp'}));
  brush.rotation.z = Math.PI / 2;
  brush.rotation.y = 0.3;
  brush.position.set(0.55, B.tableY + 0.06, -0.45);
  pav.add(ink, brush);
  const sealProp = new THREE.Group();
  const jade = toon('#5FA38A', {shade: 'crisp', rim: 0.9, highlight: 0.35});
  const block = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.07), jade);
  block.position.y = 0.03;
  const lion = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), jade);
  lion.position.y = 0.08;
  lion.scale.set(1, 0.8, 1.2);
  const face = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.004, 0.068), toon('#C8302A', {shade: 'crisp'}));
  face.position.y = 0.001;
  sealProp.add(block, lion, face);
  sealProp.position.set(0.42, B.tableY, -0.4);
  pav.add(sealProp);
  // weapon rack behind: four halberds
  const rack = new THREE.Group();
  for (const y of [0.5, 1.5]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.07, 0.07), woodDark);
    bar.position.y = B.dais + y;
    rack.add(bar);
  }
  for (let i = 0; i < 4; i++) {
    const x = -0.5 + i * 0.33;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.4, 8), toon('#6E4A2E', {shade: 'crisp'}));
    shaft.position.set(x, B.dais + 1.2, 0.02);
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.32, 4), toon('#B8BCC8', {shade: 'crisp', highlight: 0.4, rim: 1}));
    blade.position.set(x, B.dais + 2.55, 0.02);
    const hook = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.02), toon('#B8BCC8', {shade: 'crisp', highlight: 0.4}));
    hook.position.set(x + 0.09, B.dais + 2.3, 0.02);
    const tassel = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), lacquer);
    tassel.position.set(x, B.dais + 2.3, 0.02);
    rack.add(shaft, blade, hook, tassel);
  }
  rack.position.set(-1.2, 0, 1.55);
  pav.add(rack);
  pav.position.copy(B.pav);
  g.add(pav);

  // banners with 周 (Zhou) on the front corners
  const {tex: btex} = canvasTexture(256, 384, ctx => {
    ctx.fillStyle = '#B3262A';
    ctx.fillRect(0, 0, 256, 384);
    ctx.fillStyle = '#E2B04A';
    ctx.fillRect(0, 0, 256, 16);
    ctx.fillRect(0, 368, 256, 16);
    ctx.beginPath();
    ctx.arc(128, 180, 86, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8E1E22';
    ctx.font = `900 124px ${KAI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('周', 128, 186);
  });
  const banners: Bank['banners'] = [];
  for (const sx of [-1, 1]) {
    const bg = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 5.2, 8), woodDark);
    pole.position.y = 2.6;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, 8), gold);
    tip.position.y = 5.35;
    bg.add(pole, tip);
    const W = 1.1;
    const Hc = 1.7;
    const geo = new THREE.PlaneGeometry(W, Hc, 10, 8);
    geo.translate(W / 2 + 0.06, -Hc / 2, 0);
    const base = Float32Array.from(geo.attributes.position.array as ArrayLike<number>);
    const cloth = new THREE.Mesh(geo, toon('#ffffff', {shade: 'crisp', map: btex, side: THREE.DoubleSide, rim: 0.6}));
    cloth.position.y = 5.1;
    cloth.userData.liveGeometry = true;
    bg.add(cloth);
    bg.position.set(B.pav.x + sx * 3.3, 0, B.pav.z - 2.4);
    bg.rotation.y = sx > 0 ? Math.PI : 0;
    g.add(bg);
    const seed = sx * 3.1;
    banners.push({
      update(t) {
        const pos = geo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          const x = base[i * 3];
          const y = base[i * 3 + 1];
          const d = x / W;
          pos.setXYZ(i, x, y, Math.sin(x * 3.3 - t * 2.6 + seed + y) * 0.1 * d);
        }
        pos.needsUpdate = true;
        geo.computeVertexNormals();
      },
    });
  }

  // ---------------------------------------------------------------- willow by the water
  const willow = new THREE.Group();
  const bark = toon('#5A4434', {shade: 'crisp', rim: 0.6});
  const trunkCurve = new THREE.CatmullRomCurve3([V3(0, -0.3, 0), V3(0.2, 1.4, -0.1), V3(-0.15, 2.8, -0.35), V3(0.1, 4.0, -0.6)]);
  willow.add(new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 24, 0.28, 10), bark));
  const limbs: [THREE.Vector3, THREE.Vector3][] = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + r() * 0.5;
    const from = trunkCurve.getPoint(0.65 + r() * 0.3);
    const to = from.clone().add(V3(Math.cos(a) * (1.6 + r()), 0.9 + r() * 0.8, Math.sin(a) * (1.6 + r())));
    willow.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from, from.clone().lerp(to, 0.5).add(V3(0, 0.5, 0)), to), 10, 0.09, 6), bark));
    limbs.push([from, to]);
  }
  // drooping strands: thin ribbons of leaves hanging from the crown, swaying
  const leafMat = toon('#7FA65A', {shade: 'soft', rim: 1.0, side: THREE.DoubleSide, low: 0.35});
  const strands: {mesh: THREE.Mesh; base: Float32Array; ph: number}[] = [];
  for (let i = 0; i < 70; i++) {
    const [a, b] = limbs[i % limbs.length];
    const p = a.clone().lerp(b, 0.35 + r() * 0.65).add(V3((r() - 0.5) * 0.8, r() * 0.3, (r() - 0.5) * 0.8));
    const len = 2.0 + r() * 1.8;
    const geo = new THREE.PlaneGeometry(0.22, len, 1, 10);
    geo.translate(0, -len / 2, 0);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < pos.count; k++) {
      const y = pos.getY(k);
      const u = -y / len;
      pos.setX(k, pos.getX(k) * (1 - u * 0.6));
      pos.setZ(k, u * u * 0.35);
    }
    const m = new THREE.Mesh(geo, leafMat);
    m.position.copy(p);
    m.rotation.y = r() * Math.PI;
    m.userData.liveGeometry = true;
    m.userData.noOutline = true;
    willow.add(m);
    strands.push({mesh: m, base: Float32Array.from(pos.array as ArrayLike<number>), ph: r() * 6});
  }
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 2), toon('#6E9A4E', {shade: 'soft', rim: 0.9, low: 0.35}));
  crown.scale.set(1.5, 0.7, 1.4);
  crown.position.set(0.1, 4.3, -0.5);
  willow.add(crown);
  willow.position.copy(B.willow);
  g.add(willow);
  // a reed mat and a stool under the willow
  const mat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.03, 1.2), toon('#C9AE72', {shade: 'soft', rim: 0.4}));
  mat.position.set(B.seat.x, 0.015, B.seat.z - 0.2);
  const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.3, 16), toon('#7A5A3E', {shade: 'crisp', rim: 0.6}));
  stool.position.set(B.seat.x, 0.15, B.seat.z);
  const teaT = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.36), toon('#5E3A28', {shade: 'crisp', rim: 0.6}));
  teaT.position.set(B.seat.x + 0.75, 0.24, B.seat.z - 0.45);
  const teaL = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.2, 0.3), toon('#4A3024', {shade: 'crisp'}));
  teaL.position.set(B.seat.x + 0.75, 0.11, B.seat.z - 0.45);
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), toon('#3E6A6A', {shade: 'crisp', highlight: 0.3}));
  pot.position.set(B.seat.x + 0.7, 0.32, B.seat.z - 0.45);
  g.add(mat, stool, teaT, teaL, pot);

  // ---------------------------------------------------------------- pier
  const P = B.pier;
  const deckGeos: THREE.BufferGeometry[] = [];
  for (let z = P.z0; z > P.z1; z -= 0.42) {
    const pl = new THREE.BoxGeometry(2.3, 0.08, 0.38);
    pl.translate(P.x + (r() - 0.5) * 0.04, P.y, z - 0.19);
    deckGeos.push(pl);
  }
  g.add(new THREE.Mesh(mergeGeometries(deckGeos), boards));
  for (let z = P.z0 - 0.5; z > P.z1; z -= 2.6)
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.6, 10), woodDark);
      post.position.set(P.x + sx * 1.15, P.y + 0.2 - 1.3, z);
      g.add(post);
    }
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.5, 8), woodDark);
  lamp.position.set(P.x + 1.15, P.y + 0.75, P.z1 + 0.6);
  g.add(lamp);

  outline(g, 2.4);
  shadows(g, true, true);
  world.root.add(g);
  // trimmed ground round the pavilion, under the willow mat and at the pier's root
  world.grass?.clearCircle(0, B.pav.x, B.pav.z, 6.5);
  world.grass?.clearCircle(1, B.seat.x + 0.3, B.seat.z - 0.3, 2.2);
  world.grass?.mask(1, P.x - 1.7, SHORE.south - 1, P.x + 1.7, SHORE.south + 2.2);

  const pavM = new THREE.Matrix4().makeTranslation(B.pav.x, B.pav.y, B.pav.z);
  const local = (x: number, y: number, z: number) => V3(x, y, z).applyMatrix4(pavM);
  const scrollCenter = local(-0.08, B.tableY + 0.004, -0.58);
  // the seal lands lower-left on the paper (u 0.24, v 0.29 of the sheet)
  const sealPoint = local(-0.08 - 0.46 + 0.244 * 0.92, B.tableY + 0.004, -0.58 + (0.5 - 0.29) * 0.43);
  return {
    group: g,
    scrollCenter,
    sealPoint,
    sealProp,
    seal(amount) {
      scroll.redraw(scrollPainter(amount));
    },
    willowUpdate(t) {
      for (const s of strands) {
        const pos = s.mesh.geometry.attributes.position as THREE.BufferAttribute;
        for (let k = 0; k < pos.count; k++) {
          const y = s.base[k * 3 + 1];
          const len = -y;
          const u = Math.min(1, len / 3.5);
          pos.setX(k, s.base[k * 3] + Math.sin(t * 1.3 + s.ph - u * 2) * 0.18 * u * u);
          pos.setZ(k, s.base[k * 3 + 2] + Math.sin(t * 0.9 + s.ph) * 0.12 * u * u);
        }
        pos.needsUpdate = true;
      }
    },
    banners,
  };
}

export const SHORE_Y = WATER_Y;
