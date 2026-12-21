// The line (slow-train): a GOLDEN HOUR high-speed railway through wheat country. A double track
// on a low ballast bed, concrete sleepers, catenary masts with sagging messenger wires, post and
// rail fences, hedgerows with field trees, a stone tunnel portal under a wooded hill (the bore
// runs on behind it, with lamps), and a village church on the far rise. Plus the train itself:
// Sculta power cars and coaches (models/train.mjs) dressed in this episode's livery.
//
// Axes: the line runs along z. Trains on the +x track run toward +z ("London"), so a camera
// looking down -z (into the low sun) sees them coming. The tunnel mouth is at z = LINE.portalZ.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {BIOMES, Biome, mix} from '@kit/theme';
import {World} from '@kit/world/env';
import {contactShadow, model, modelSize} from '@kit/world/models';
import {house, place, rock} from '@kit/world/props';
import {canvasTexture, outline, prng, shadows, toon} from '@kit/world/toon';

/** Wheat country, tuned for this line: paler gold ground (the ground map multiplies its colour,
 * so the stock wheat reads orange from the air), greener hills. */
export const WHEAT: Biome = {...BIOMES.wheat, ground: '#E8D08A', ground2: '#DDBF72', hills: '#9DAA70', grass: ['#B8923F', '#E3BD60', '#F9E4A4']};

export const LINE = {
  /** Track centres (x). */
  tracks: [-2.3, 2.3] as const,
  gauge: 1.435,
  /** Ballast top (y) and rail top (y): trains stand on the rail top. */
  bed: 0.42,
  rail: 0.74,
  bedHalf: 6.6,
  slopeHalf: 9.2,
  mastX: 5.75,
  mastEvery: 48,
  contact: 5.5,
  messenger: 6.55,
  fenceX: 10.6,
  hedgeX: 15.5,
  portalZ: -150,
  bore: 900,
  /** Open line from the portal toward +z. */
  end: 1500,
};
const L = LINE;

/** Bake a static subtree into one mesh per material (one draw call each), shaded and inked. */
export function bake(src: THREE.Object3D, px = 2.2): THREE.Group {
  src.updateMatrixWorld(true);
  const groups = new Map<THREE.Material, THREE.BufferGeometry[]>();
  src.traverse(o => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.userData.isOutline || (m as THREE.InstancedMesh).isInstancedMesh) return;
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    g.applyMatrix4(m.matrixWorld);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
    const mat = m.material as THREE.Material;
    if (!groups.has(mat)) groups.set(mat, []);
    groups.get(mat)!.push(g);
  });
  const out = new THREE.Group();
  for (const [mat, list] of groups) {
    const merged = mergeGeometries(list, false);
    if (!merged) throw new Error('bake: mismatched geometry attributes');
    out.add(new THREE.Mesh(merged, mat));
  }
  return outline(shadows(out, true, true), px);
}

// ------------------------------------------------------------------ textures
function gravel(b: Biome) {
  // 13.2 m across x 8 m along; darker beds under the sleepers, a pale cess walkway each side
  const W = 512;
  const H = 310;
  const pxm = W / (L.bedHalf * 2);
  const r = prng(77);
  const {tex} = canvasTexture(W, H, ctx => {
    const base = '#A99F92';
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);
    for (const x of L.tracks) {
      ctx.fillStyle = mix(base, '#4a3f3a', 0.22);
      ctx.fillRect((x + L.bedHalf - 1.5) * pxm, 0, 3 * pxm, H);
    }
    ctx.fillStyle = mix(base, '#ffffff', 0.12);
    for (const s of [-1, 1]) ctx.fillRect((L.bedHalf + s * (L.bedHalf - 0.55) - 0.45) * pxm, 0, 0.9 * pxm, H);
    for (let i = 0; i < 5200; i++) {
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = r() > 0.5 ? mix(base, '#2a2330', 0.3) : mix(base, '#ffffff', 0.25);
      ctx.fillRect(r() * W, r() * H, 1 + r() * 2.2, 1 + r() * 2.2);
    }
    ctx.globalAlpha = 1;
    void b;
  });
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 16;
  return tex;
}

function stoneTexture(base: string) {
  const r = prng(31);
  const {tex} = canvasTexture(512, 512, ctx => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);
    const rowH = 32;
    for (let row = 0; row < 512 / rowH; row++) {
      let x = row % 2 ? -40 : 0;
      while (x < 512) {
        const w = 60 + r() * 50;
        ctx.fillStyle = mix(base, r() > 0.5 ? '#ffffff' : '#6b5a48', 0.06 + r() * 0.08);
        ctx.fillRect(x + 2, row * rowH + 2, w - 4, rowH - 4);
        x += w;
      }
    }
    ctx.strokeStyle = mix(base, '#4a3a30', 0.35);
    ctx.lineWidth = 2;
    for (let row = 0; row <= 512 / rowH; row++) {
      ctx.beginPath();
      ctx.moveTo(0, row * rowH);
      ctx.lineTo(512, row * rowH);
      ctx.stroke();
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

// ------------------------------------------------------------------ foliage (light enough to bake)
/** A foliage lump: the kit's blob look (noisy sphere, dark-to-light vertex colours), low poly. */
function lump(radius: number, seed: number, colors: string[], detail = 1) {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  const r = prng(seed);
  const ph = [r() * 6, r() * 6, r() * 6];
  const col: number[] = [];
  const c0 = new THREE.Color(colors[0]);
  const c1 = new THREE.Color(colors[1]);
  const c2 = new THREE.Color(colors[2]);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = v.clone().normalize();
    v.multiplyScalar(1 + 0.09 * Math.sin(n.x * 5 + ph[0]) * Math.sin(n.y * 4 + ph[1]) + 0.06 * Math.sin(n.z * 7 + ph[2]));
    v.y *= 0.86;
    pos.setXYZ(i, v.x, v.y, v.z);
    const t = (n.y + 1) / 2;
    const c = t < 0.5 ? c0.clone().lerp(c1, t / 0.5) : c1.clone().lerp(c2, (t - 0.5) / 0.5);
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, toon('#ffffff', {shade: 'soft', vertexColors: true, rim: 0.7, low: 0.3}));
}

/** A field oak: trunk and a cloud of lumps (detail 1 far away, 2 near the line). */
function oak(b: Biome, h: number, seed: number, detail = 1, tall = false) {
  const g = new THREE.Group();
  const r = prng(seed * 7 + 3);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.035, h * 0.06, h * 0.62, 8), toon(b.trunk, {shade: 'soft', rim: 0.5}));
  trunk.position.y = h * 0.31;
  g.add(trunk);
  const n = tall ? 4 : 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r();
    const m = lump(h * (tall ? 0.17 : 0.2) * (0.8 + r() * 0.4), seed * 13 + i, b.foliage, detail);
    const spread = tall ? 0.12 : 0.2;
    m.position.set(Math.cos(a) * h * spread * r(), h * (tall ? 0.6 + i * 0.09 : 0.68 + r() * 0.18), Math.sin(a) * h * spread * r());
    g.add(m);
  }
  const crown = lump(h * 0.24, seed * 17, b.foliage, detail);
  crown.position.y = h * (tall ? 0.95 : 0.82);
  g.add(crown);
  return g;
}

/** A hedge shrub: three overlapping lumps. */
function shrub(b: Biome, s: number, seed: number) {
  const g = new THREE.Group();
  const r = prng(seed);
  for (let i = 0; i < 3; i++) {
    const m = lump(s * (0.45 + r() * 0.25), seed * 5 + i, b.foliage, 1);
    m.position.set((i - 1) * s * 0.45, s * 0.35, (r() - 0.5) * s * 0.3);
    g.add(m);
  }
  return g;
}

// ------------------------------------------------------------------ track
function track(b: Biome, z0: number, z1: number) {
  const g = new THREE.Group();
  const len = z0 - z1;
  const zc = (z0 + z1) / 2;
  // ballast bed (textured top) and its grassy shoulders
  const tex = gravel(b);
  tex.repeat.set(1, len / 8);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(L.bedHalf * 2, len), toon('#ffffff', {shade: 'soft', map: tex, rim: 0}));
  top.rotation.x = -Math.PI / 2;
  top.position.set(0, L.bed, zc);
  top.receiveShadow = true;
  top.userData.noOutline = true;
  g.add(top);
  const slopeMat = toon(mix(b.ground, '#3d5a2a', 0.35), {shade: 'soft', rim: 0.3});
  for (const s of [-1, 1]) {
    const w = L.slopeHalf - L.bedHalf;
    const geo = new THREE.PlaneGeometry(Math.hypot(w, L.bed), len);
    const m = new THREE.Mesh(geo, slopeMat);
    m.rotation.order = 'ZXY';
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = -s * Math.atan2(L.bed, w);
    m.position.set(s * (L.bedHalf + w / 2), L.bed / 2, zc);
    m.receiveShadow = true;
    m.userData.noOutline = true;
    g.add(m);
  }
  // sleepers (instanced concrete) and rails
  const pitch = 0.65;
  const n = Math.floor(len / pitch);
  const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(2.5, 0.16, 0.26), toon('#CFC8BC', {shade: 'soft', rim: 0.4}), n * 2);
  const m4 = new THREE.Matrix4();
  let i = 0;
  for (const x of L.tracks) {
    for (let k = 0; k < n; k++) {
      m4.makeTranslation(x, L.bed + 0.08, z0 - k * pitch);
      sl.setMatrixAt(i++, m4);
    }
  }
  sl.castShadow = false;
  sl.receiveShadow = true;
  sl.userData.part = 'sleepers';
  g.add(sl);
  const railMat = toon('#9EA3AE', {shade: 'crisp', rim: 1.2, highlight: 0.5});
  for (const x of L.tracks) {
    for (const s of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.075, L.rail - L.bed - 0.16, len), railMat);
      rail.position.set(x + (s * L.gauge) / 2, (L.rail + L.bed + 0.16) / 2, zc);
      rail.castShadow = true;
      rail.receiveShadow = true;
      rail.userData.noOutline = true;
      rail.userData.part = 'rail';
      g.add(rail);
    }
  }
  return g;
}

// ------------------------------------------------------------------ catenary
function catenary(z0: number, z1: number) {
  const g = new THREE.Group();
  const zs: number[] = [];
  for (let z = z0; z > z1; z -= L.mastEvery) zs.push(z);
  const steel = toon('#5E6B6A', {shade: 'crisp', rim: 0.6});
  const white = toon('#F1EEE6', {shade: 'crisp', rim: 0.5});
  const parts: {geo: THREE.BufferGeometry; mat: THREE.Material; at: (s: number, z: number) => THREE.Matrix4}[] = [];
  const T = (x: number, y: number, z: number, rz = 0) => new THREE.Matrix4().makeRotationZ(rz).setPosition(x, y, z);
  // pole: an H-section mast on a concrete base
  parts.push({geo: new THREE.BoxGeometry(0.3, 7.4, 0.3), mat: steel, at: (s, z) => T(s * L.mastX, 3.7, z)});
  parts.push({geo: new THREE.BoxGeometry(0.7, 0.5, 0.7), mat: toon('#B9B2A6', {shade: 'soft', rim: 0.3}), at: (s, z) => T(s * L.mastX, 0.25, z)});
  // cantilever: a horizontal tube to over the track, a diagonal stay, two insulators, a dropper arm
  const reach = L.mastX - L.tracks[1] + 0.6;
  parts.push({geo: new THREE.CylinderGeometry(0.06, 0.06, reach, 10), mat: steel, at: (s, z) => T(s * (L.mastX - reach / 2), L.messenger, z, Math.PI / 2)});
  const stayLen = Math.hypot(reach * 0.75, 1.0);
  parts.push({
    geo: new THREE.CylinderGeometry(0.045, 0.045, stayLen, 8),
    mat: steel,
    at: (s, z) => T(s * (L.mastX - (reach * 0.75) / 2), L.messenger - 0.5, z, s * (Math.PI / 2 - Math.atan2(1.0, reach * 0.75))),
  });
  parts.push({geo: new THREE.CylinderGeometry(0.09, 0.09, 0.42, 12), mat: white, at: (s, z) => T(s * (L.mastX - 0.45), L.messenger, z, Math.PI / 2)});
  parts.push({geo: new THREE.CylinderGeometry(0.03, 0.03, L.messenger - L.contact, 6), mat: steel, at: (s, z) => T(s * L.tracks[1], (L.messenger + L.contact) / 2, z)});
  for (const p of parts) {
    const im = new THREE.InstancedMesh(p.geo, p.mat, zs.length * 2);
    let i = 0;
    for (const z of zs) for (const s of [-1, 1]) im.setMatrixAt(i++, p.at(s, z));
    im.castShadow = true;
    im.receiveShadow = true;
    g.add(im);
  }
  // wires: straight contact wire, sagging messenger (one tube per track)
  const wireMat = toon('#2C2F38', {shade: 'crisp', rim: 0.2});
  for (const x of L.tracks) {
    const pts: THREE.Vector3[] = [];
    for (let z = z0; z >= z1; z -= L.mastEvery / 8) {
      const u = (((z0 - z) % L.mastEvery) + L.mastEvery) % L.mastEvery / L.mastEvery;
      pts.push(new THREE.Vector3(x, L.messenger - 0.32 * Math.sin(Math.PI * u), z));
    }
    const mess = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, 0.016, 5), wireMat);
    const cont = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, z0 - z1, 5), wireMat);
    cont.rotation.x = Math.PI / 2;
    cont.position.set(x, L.contact, (z0 + z1) / 2);
    for (const w of [mess, cont]) {
      w.userData.noOutline = true;
      w.castShadow = true;
      g.add(w);
    }
  }
  return g;
}

// ------------------------------------------------------------------ fences
function fences(z0: number, z1: number) {
  const g = new THREE.Group();
  const wood = toon('#B79B78', {shade: 'soft', rim: 0.5});
  const n = Math.floor((z0 - z1) / 2.6);
  const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 1.1, 0.12), wood, n * 2);
  const m4 = new THREE.Matrix4();
  let i = 0;
  for (const s of [-1, 1]) for (let k = 0; k < n; k++) posts.setMatrixAt(i++, m4.makeTranslation(s * L.fenceX, 0.55, z0 - k * 2.6));
  posts.castShadow = true;
  posts.receiveShadow = true;
  g.add(posts);
  for (const s of [-1, 1]) {
    for (const y of [0.55, 0.92]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, z0 - z1), wood);
      rail.position.set(s * L.fenceX, y, (z0 + z1) / 2);
      rail.castShadow = true;
      rail.userData.noOutline = true;
      g.add(rail);
    }
  }
  return g;
}

// ------------------------------------------------------------------ the portal, hill and bore
function portal(b: Biome) {
  const g = new THREE.Group();
  const W = 34;
  const Hh = 14.2;
  const R = 6.3;
  const stone = toon('#ffffff', {shade: 'soft', rim: 0.5, map: stoneTexture('#D8C9AC')});
  (stone.map as THREE.Texture).repeat.set(1 / 6, 1 / 6);
  const face = new THREE.Shape();
  face.moveTo(-W / 2, 0);
  face.lineTo(W / 2, 0);
  face.lineTo(W / 2, Hh);
  face.lineTo(-W / 2, Hh);
  face.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-R, 0);
  hole.lineTo(-R, R * 0.95);
  hole.absarc(0, R * 0.95, R, Math.PI, 0, true);
  hole.lineTo(R, 0);
  hole.closePath();
  face.holes.push(hole);
  const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(face, {depth: 1.6, bevelEnabled: false, curveSegments: 40}), stone);
  wall.position.z = L.portalZ - 1.6;
  g.add(wall);
  // arch ring (voussoirs) standing proud, keystone, coping, pilasters
  const ringShape = new THREE.Shape();
  ringShape.absarc(0, R * 0.95, R + 1.1, Math.PI, 0, true);
  ringShape.lineTo(R, R * 0.95);
  ringShape.absarc(0, R * 0.95, R, 0, Math.PI, false);
  ringShape.closePath();
  const ringMat = toon('#ffffff', {shade: 'soft', rim: 0.6, map: stoneTexture('#BFA882')});
  (ringMat.map as THREE.Texture).repeat.set(1 / 3, 1 / 3);
  const ring = new THREE.Mesh(new THREE.ExtrudeGeometry(ringShape, {depth: 0.35, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 1, curveSegments: 48}), ringMat);
  ring.position.z = L.portalZ - 0.05;
  g.add(ring);
  const key = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.7, 0.6), ringMat);
  key.position.set(0, R * 0.95 + R + 0.55, L.portalZ + 0.2);
  g.add(key);
  const coping = new THREE.Mesh(new THREE.BoxGeometry(W + 1.2, 0.7, 2.4), ringMat);
  coping.position.set(0, Hh + 0.35, L.portalZ - 0.8);
  g.add(coping);
  for (const s of [-1, 1]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(2.2, Hh + 0.4, 0.9), ringMat);
    pil.position.set(s * (R + 5.2), (Hh + 0.4) / 2, L.portalZ + 0.25);
    g.add(pil);
    // wing walls stepping down and out, holding the cutting
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.2, 6.5, 16), stone);
    wing.position.set(s * (W / 2 + 4.2), 3.25, L.portalZ + 5.6);
    wing.rotation.y = s * 0.42;
    g.add(wing);
  }
  shadows(g, true, true);
  outline(g, 2.6);
  // the bore: a long tube behind the face (inside faces), dark lining, lamps on both walls
  const bore = new THREE.Mesh(new THREE.CylinderGeometry(R, R, L.bore, 40, 1, true), toon('#4A4A55', {shade: 'soft', rim: 0, side: THREE.BackSide}));
  bore.rotation.x = Math.PI / 2;
  bore.position.set(0, R * 0.95, L.portalZ - L.bore / 2);
  bore.userData.noOutline = true;
  bore.receiveShadow = true;
  bore.castShadow = true;
  g.add(bore);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, L.bore), toon('#3A3A44', {shade: 'soft', rim: 0}));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, L.bed - 0.03, L.portalZ - L.bore / 2);
  floor.userData.noOutline = true;
  g.add(floor);
  const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.32, 1.4), new THREE.MeshBasicMaterial({color: new THREE.Color('#FFD9A0').multiplyScalar(3.2), toneMapped: false}), Math.floor(L.bore / LAMP) * 2);
  const m4 = new THREE.Matrix4();
  let i = 0;
  // on the wall at a carriage's window height (the bore is narrow: at y 2.7 its wall is at x 5.38)
  for (let z = L.portalZ - 12; z > L.portalZ - L.bore; z -= LAMP) for (const s of [-1, 1]) lamps.setMatrixAt(i++, m4.makeTranslation(s * LAMP_X, LAMP_Y, z));
  lamps.count = i;
  lamps.userData.noOutline = true;
  g.add(lamps);
  return g;
}
/** Metres between tunnel lamps, and where they sit on the wall. */
export const LAMP = 22;
export const LAMP_X = 5.15;
export const LAMP_Y = 2.7;

/** Height of the wooded hill over the bore (0 outside it). */
function hillH(x: number, z: number) {
  const d = L.portalZ - z; // metres behind the portal face
  const front = THREE.MathUtils.smoothstep(d, -1, 20);
  const side = 1 - THREE.MathUtils.smoothstep(Math.abs(x), 80, 170);
  const back = 1 - THREE.MathUtils.smoothstep(d, 260, 420);
  const roll = 1 + 0.18 * Math.sin(x * 0.045 + 1.3) * Math.sin(z * 0.03);
  const h = 30 * front * side * back * roll;
  // right behind the portal the earth comes up to the coping, so the bore is roofed from the
  // first metre (no turf inside the tunnel) and the slope rises on from there
  const shoulder = d > 1.7 ? 14.9 * (1 - THREE.MathUtils.smoothstep(Math.abs(x), 17.2, 30)) : 0;
  return Math.max(h, shoulder);
}

function hill(b: Biome) {
  const g = new THREE.Group();
  const geo = new THREE.PlaneGeometry(420, 470, 140, 150);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, L.portalZ - 470 / 2 + 6);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) pos.setY(i, hillH(pos.getX(i), pos.getZ(i)) - 0.05);
  // open the bore's mouth: drop the turf triangles that ramp up inside the arch
  const idx = geo.index!.array;
  const keep: number[] = [];
  for (let i = 0; i < idx.length; i += 3) {
    let cx = 0;
    let cz = 0;
    for (let k = 0; k < 3; k++) {
      cx += pos.getX(idx[i + k]) / 3;
      cz += pos.getZ(idx[i + k]) / 3;
    }
    const d = L.portalZ - cz;
    if (Math.abs(cx) < 9 && d > -3 && d < 5) continue;
    keep.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  geo.setIndex(keep);
  geo.computeVertexNormals();
  const turf = new THREE.Mesh(geo, toon(mix(b.foliage[1], '#C9B35A', 0.25), {shade: 'soft', rim: 0.4}));
  turf.receiveShadow = true;
  turf.castShadow = true;
  turf.userData.noOutline = true;
  g.add(turf);
  // woods on the crest and scattered down the flanks
  const woods = new THREE.Group();
  const r = prng(905);
  for (let k = 0; k < 120; k++) {
    const x = (r() - 0.5) * 300;
    const z = L.portalZ - 20 - r() * 260;
    const h = hillH(x, z);
    if (h < 6 || (Math.abs(x) < 16 && z > L.portalZ - 40)) continue;
    woods.add(place(oak(b, 7 + r() * 5, Math.floor(r() * 1e6), 1, r() < 0.25), x, z, r() * 6, h - 0.4));
  }
  for (let k = 0; k < 60; k++) {
    const x = (r() < 0.5 ? -1 : 1) * (19 + r() * 60);
    const z = L.portalZ - 3 - r() * 18;
    woods.add(place(shrub(b, 1.4 + r() * 1.2, Math.floor(r() * 1e6)), x, z, 0, hillH(x, z) - 0.3));
  }
  g.add(bake(woods, 2.0));
  return g;
}

// ------------------------------------------------------------------ fields and the village
function countryside(b: Biome, z0: number, z1: number) {
  const src = new THREE.Group();
  const r = prng(4113);
  // hedgerows along both fences (dense near the cameras), field oaks standing in them
  for (const s of [-1, 1]) {
    for (let z = z0; z > z1; z -= z > 380 ? 7 + r() * 6 : 2.2 + r() * 1.4) {
      if (r() < 0.1) continue;
      src.add(place(shrub(b, 1.15 + r() * 0.7, Math.floor(r() * 1e6)), s * (L.hedgeX + r() * 1.4), z, r() * 6));
      if (r() < 0.09) src.add(place(oak(b, 8 + r() * 5, Math.floor(r() * 1e6), z < 300 ? 2 : 1, r() < 0.2), s * (L.hedgeX + 1.8 + r() * 2), z, r() * 6));
    }
  }
  // lone oaks out in the wheat, and two cross hedges running away from the line
  for (let k = 0; k < 55; k++) {
    const s = r() < 0.5 ? -1 : 1;
    const x = s * (30 + r() * 190);
    const z = z0 - r() * (z0 - z1);
    if (z < L.portalZ + 30 && Math.abs(x) < 190) continue;
    src.add(place(oak(b, 9 + r() * 6, Math.floor(r() * 1e6), 1, r() < 0.15), x, z, r() * 6));
  }
  for (const zz of [118, -46]) {
    for (const s of [-1, 1]) {
      for (let x = L.hedgeX + 3; x < 130; x += 3.6 + r() * 1.8) {
        if (r() < 0.12) continue;
        src.add(place(shrub(b, 1.0 + r() * 0.6, Math.floor(r() * 1e6)), s * x, zz + (r() - 0.5) * 1.2, r() * 6));
      }
    }
  }
  for (let k = 0; k < 40; k++) {
    const s = r() < 0.5 ? -1 : 1;
    src.add(place(rock(b, 0.35 + r() * 0.4, Math.floor(r() * 1e6)), s * (L.slopeHalf + 0.6 + r() * 1.2), z0 - r() * (z0 - z1)));
  }
  return bake(src, 2.0);
}

/** An English patchwork beyond the near wheat: pasture, barley, stubble and more wheat. */
function patchwork() {
  const g = new THREE.Group();
  const colors = ['#9DBF5E', '#E6C870', '#D8CB8E', '#86B256', '#D2B97C', '#E9CF7A', '#A9C766'];
  const r = prng(2024);
  const bandsZ = [-470, -46, 118, 330, 620, 980, 1500];
  for (const s of [-1, 1]) {
    for (let i = 0; i < bandsZ.length - 1; i++) {
      let x = 46 + r() * 20;
      while (x < 560) {
        const w = 70 + r() * 110;
        const z0 = bandsZ[i];
        const z1 = bandsZ[i + 1];
        if (!(z1 < L.portalZ + 10 && Math.abs(x) < 190)) {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(w - 3, z1 - z0 - 3), toon(colors[Math.floor(r() * colors.length)], {shade: 'soft', rim: 0}));
          m.rotation.x = -Math.PI / 2;
          m.position.set(s * (x + w / 2), 0.02, (z0 + z1) / 2);
          m.receiveShadow = true;
          m.userData.noOutline = true;
          g.add(m);
        }
        x += w;
      }
    }
  }
  return g;
}

function village(b: Biome) {
  const g = new THREE.Group();
  // a church with a tower and spire on the rise to the left, a few cottages around it
  const cx = -150;
  const cz = -360;
  const stone = toon('#E3D5BA', {shade: 'soft', rim: 0.5});
  const slate = toon('#5C5F73', {shade: 'soft', rim: 0.5});
  const nave = house(9, 6, 18, '#E3D5BA', '#5C5F73');
  g.add(place(nave, cx, cz, 0.3));
  const tower = new THREE.Mesh(new THREE.BoxGeometry(5, 15, 5), stone);
  tower.position.set(cx - 3.5, 7.5, cz + 11.5);
  g.add(tower);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(3.4, 13, 4), slate);
  spire.position.set(cx - 3.5, 15 + 6.5, cz + 11.5);
  spire.rotation.y = Math.PI / 4;
  g.add(spire);
  const r = prng(66);
  const walls = ['#F3EBDD', '#EFE6D6', '#F6EFE3', '#E8DCC6'];
  const roofs = ['#C4553F', '#5C5F73', '#A8473A', '#6E5A4A'];
  for (let k = 0; k < 9; k++) {
    const a = r() * Math.PI * 2;
    const d = 26 + r() * 40;
    g.add(place(house(5 + r() * 2, 3 + r(), 5 + r() * 2, walls[k % 4], roofs[(k * 3) % 4]), cx + Math.cos(a) * d, cz + Math.sin(a) * d, r() * 3));
  }
  for (let k = 0; k < 12; k++) g.add(place(oak(b, 8 + r() * 5, Math.floor(r() * 1e6), 1), cx + (r() - 0.5) * 120, cz + (r() - 0.5) * 120, r() * 6));
  // a farm across the line
  g.add(place(house(7, 3.6, 6, '#F1E7D3', '#A8473A'), 120, 40, 1.2));
  g.add(place(house(10, 5, 7, '#C9A27A', '#6E5A4A'), 134, 58, 1.2));
  return bake(g, 2.0);
}

export interface LineSet {
  group: THREE.Group;
  /** Rail-top height (trains stand here). */
  railY: number;
  /** What the build wave lays again (hide these while it plays), and the big shadow casters. */
  parts: {sleepers: THREE.Object3D[]; rails: THREE.Object3D[]; catenary: THREE.Object3D; portal: THREE.Object3D; hill: THREE.Object3D};
}

/** The whole line. Masks the wheat off the bed and builds everything once. */
export function buildLine(world: World, b: Biome): LineSet {
  const g = new THREE.Group();
  const z0 = L.end;
  const z1 = L.portalZ - 420;
  const tr = track(b, z0, z1);
  g.add(tr);
  const cat = catenary(z0 - 2, L.portalZ + 8);
  g.add(cat);
  g.add(fences(z0, L.portalZ + 2));
  const port = portal(b);
  g.add(port);
  const hl = hill(b);
  g.add(hl);
  g.add(countryside(b, 640, L.portalZ + 4));
  g.add(village(b));
  g.add(patchwork());
  world.root.add(g);
  world.grass?.mask(0, -L.slopeHalf - 0.3, z0 + 40, L.slopeHalf + 0.3, L.portalZ - 500);
  // no wheat inside the hill's footprint either
  world.grass?.mask(1, -175, L.portalZ, 175, L.portalZ - 470);
  const sleepers: THREE.Object3D[] = [];
  const rails: THREE.Object3D[] = [];
  tr.traverse(o => {
    if (o.userData.part === 'sleepers') sleepers.push(o);
    if (o.userData.part === 'rail') rails.push(o);
  });
  return {group: g, railY: L.rail, parts: {sleepers, rails, catenary: cat, portal: port, hill: hl}};
}

// ------------------------------------------------------------------ the train
export const LIVERY = {
  paint: '#F4F0E6',
  stripe: '#E2475B',
  skirt: '#3A4152',
  roof: '#B9BEC8',
};

export interface Train {
  group: THREE.Group;
  /** Distance from the leading nose to the rear nose (m). */
  length: number;
  /** Put the leading nose at z (running toward +z, or -z when reversed) on track x. */
  place(z: number): void;
  /** 0 day ... 1 night: head lamps bloom, the glass glows warm from the lit saloon. */
  setLights(v: number): void;
  /** World z of the leading nose. */
  nose: number;
}

/**
 * A trainset: power car, `coaches`, power car. `dir` +1 runs toward +z, -1 toward -z.
 * The group origin is the leading nose tip on the rail top.
 */
export function buildTrain(world: World, o: {coaches?: number; x?: number; dir?: 1 | -1} = {}): Train {
  const coaches = o.coaches ?? 6;
  const dir = o.dir ?? 1;
  const head = toon('#FFF4DE', {shade: 'crisp', highlight: 0.45, rim: 0.3, emissive: '#FFF0D0', emissiveIntensity: 0.6});
  const glass = toon('#243453', {shade: 'crisp', rim: 0.5, highlight: 0.35, streaks: 0.55, emissive: '#FFC27A', emissiveIntensity: 0});
  const skin = {
    paint: toon(LIVERY.paint, {shade: 'crisp', rim: 0.9, highlight: 0.24}),
    stripe: toon(LIVERY.stripe, {shade: 'crisp', rim: 0.9, highlight: 0.2}),
    skirt: toon(LIVERY.skirt, {shade: 'crisp', rim: 0.5}),
    roof: toon(LIVERY.roof, {shade: 'crisp', rim: 0.6}),
    glass,
    trim: toon('#2A2C33', {shade: 'crisp', rim: 0.4}),
    metal: toon('#D6DAE1', {shade: 'crisp', rim: 0.8, highlight: 0.4}),
    head,
    tail: toon('#C81E2C', {shade: 'crisp', highlight: 0.35, rim: 0.3, emissive: '#FF1426', emissiveIntensity: 0.15}),
    bogie: toon('#26282F', {shade: 'soft', rim: 0.3}),
  };
  const bare = ['head', 'tail'];
  const set = new THREE.Group();
  const P = modelSize('train-power').z;
  const C = modelSize('train-coach').z;
  const gap = 0.32;
  // model space: nose toward -Z. Leading power car faces the run direction.
  let z = 0;
  const lead = model('train-power', skin, {line: 2.4, bare});
  lead.rotation.y = Math.PI;
  lead.position.z = -(10.22);
  set.add(lead);
  z = -P - gap;
  for (let i = 0; i < coaches; i++) {
    const c = model('train-coach', skin, {line: 2.4, bare});
    c.position.z = z - C / 2 + 0.35;
    set.add(c);
    z -= C - 0.7 + gap;
  }
  const tail = model('train-power', skin, {line: 2.4, bare});
  tail.position.z = z - 10.0;
  set.add(tail);
  const length = -(z - 20.2);
  const cs = contactShadow(4.2, length + 6, 0.4);
  cs.position.set(0, -L.rail + L.bed + 0.2, -length / 2);
  set.add(cs);
  const group = new THREE.Group();
  group.add(set);
  group.rotation.y = dir === 1 ? 0 : Math.PI;
  world.root.add(group);
  const x = o.x ?? L.tracks[dir === 1 ? 1 : 0];
  const train: Train = {
    group,
    length,
    nose: 0,
    place(zn) {
      train.nose = zn;
      group.position.set(x, L.rail, zn);
    },
    setLights(v) {
      head.emissiveIntensity = 0.6 + v * 3.2;
      glass.emissiveIntensity = v * 0.55;
    },
  };
  train.place(0);
  return train;
}
