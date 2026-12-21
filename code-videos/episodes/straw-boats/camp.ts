// The enemy's water camp on the north bank: a log palisade standing in the river with a
// walkway and crenellations, watchtowers with pyramid roofs, a line of torches (cel flames,
// fog halos and streaks on the water), banners with the character 曹 (Cao), rows of archers
// on the walkway, moored warships behind the wall and tents on the shore.
// The command tower (Cao Cao's) stands at x = CAMP.towerX. Call `update(t, cam)` every frame.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {flame, Flame} from '@kit/world/court';
import {World} from '@kit/world/env';
import {model} from '@kit/world/models';
import {canvasTexture, outline, prng, shadows, toon} from '@kit/world/toon';
import {SHORE, WATER_Y, glowTexture} from './river';

export const CAMP = {
  /** The wall's river face (z) and its span along x. */
  z: -95,
  x0: -210,
  x1: 210,
  wallTop: 4.0,
  walk: 3.1,
  towerX: 6,
  towerTop: 7.2,
};

const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export interface Torch {
  pos: THREE.Vector3;
  flame: Flame;
  glow: THREE.Sprite;
  streak: THREE.Mesh;
  size: number;
}

export interface Camp {
  group: THREE.Group;
  torches: Torch[];
  /** Warm lights by the command tower (for close shots); intensity set per shot. */
  lights: THREE.PointLight[];
  /** The command tower's platform centre (world). */
  deck: THREE.Vector3;
  archers: THREE.InstancedMesh;
  banners: {group: THREE.Group; update(t: number): void}[];
  /** 0 (dark) .. 1: torch brightness (flames, halos, streaks). */
  fire: number;
  update(t: number, cam: THREE.Camera): void;
}

function caoBanner(field: string, ink: string) {
  const {tex} = canvasTexture(256, 384, ctx => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, 256, 384);
    ctx.fillStyle = '#B8322A';
    ctx.fillRect(0, 0, 256, 18);
    for (let y = 18; y < 384; y += 36) {
      ctx.fillRect(0, y, 14, 18);
      ctx.fillRect(242, y + 18, 14, 18);
    }
    ctx.beginPath();
    ctx.arc(128, 170, 84, 0, Math.PI * 2);
    ctx.fillStyle = '#F1E6CC';
    ctx.fill();
    ctx.fillStyle = ink;
    ctx.font = "900 120px 'Kaiti SC', 'STKaiti', 'Songti SC', 'PingFang SC', serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('曹', 128, 176);
  });
  return tex;
}

/** A banner on a tall pole: the cloth ripples in the night breeze. */
function banner(tex: THREE.Texture, seed: number, h = 6) {
  const g = new THREE.Group();
  const wood = toon('#4A3428', {shade: 'crisp', rim: 0.8});
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, h, 8), wood);
  pole.position.y = h / 2;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, 8), toon('#D9A93C', {shade: 'crisp', highlight: 0.4}));
  tip.position.y = h + 0.15;
  g.add(pole, tip);
  const W = 1.3;
  const H = 1.95;
  const geo = new THREE.PlaneGeometry(W, H, 12, 8);
  geo.translate(W / 2 + 0.06, -H / 2, 0);
  const base = Float32Array.from(geo.attributes.position.array as ArrayLike<number>);
  const cloth = new THREE.Mesh(geo, toon('#ffffff', {shade: 'crisp', map: tex, side: THREE.DoubleSide, rim: 0.6}));
  cloth.position.y = h - 0.1;
  cloth.userData.liveGeometry = true;
  g.add(cloth);
  outline(shadows(g, true, false), 2.2);
  return {
    group: g,
    update(t: number) {
      const pos = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3];
        const y = base[i * 3 + 1];
        const d = x / W;
        pos.setXYZ(i, x - 0.03 * d * d, y, Math.sin(x * 3.1 - t * 3.0 + seed + y * 0.8) * 0.12 * d + Math.sin(x * 6.3 - t * 4.4 + seed * 2) * 0.03 * d);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    },
  };
}

let streakTex: THREE.Texture | null = null;
function streakTexture() {
  if (streakTex) return streakTex;
  const r = prng(91);
  const {tex} = canvasTexture(64, 512, ctx => {
    ctx.clearRect(0, 0, 64, 512);
    // a broken column of light: dashes that thin and fade away from the source (top)
    for (let y = 0; y < 512; y += 6 + r() * 10) {
      const k = 1 - y / 512;
      const w = (10 + r() * 22) * (0.4 + 0.6 * k);
      ctx.fillStyle = `rgba(255,255,255,${(0.35 + r() * 0.65) * k * k})`;
      ctx.fillRect(32 - w / 2 + (r() - 0.5) * 6, y, w, 2 + r() * 4);
    }
  });
  streakTex = tex;
  return tex;
}

export function buildCamp(world: World, o: {seed?: number} = {}): Camp {
  const r = prng(o.seed ?? 31);
  const group = new THREE.Group();
  const C = CAMP;
  const wood = toon('#5A3E2E', {shade: 'crisp', rim: 0.6});
  const woodDark = toon('#45302A', {shade: 'crisp', rim: 0.6});
  const plank = toon('#6E4E38', {shade: 'soft', rim: 0.5});
  const roofMat = toon('#3A3446', {shade: 'crisp', rim: 0.7});

  // ---------------------------------------------------------------- palisade (merged per material)
  const posts: THREE.BufferGeometry[] = [];
  const planks: THREE.BufferGeometry[] = [];
  const merlons: THREE.BufferGeometry[] = [];
  const walks: THREE.BufferGeometry[] = [];
  const bay = 3;
  for (let x = C.x0; x <= C.x1; x += bay) {
    const p = new THREE.CylinderGeometry(0.17, 0.2, C.wallTop + 3.4, 10);
    p.translate(x, (C.wallTop + 3.4) / 2 - 3, C.z - 0.05);
    posts.push(p);
    if (x < C.x1) {
      const w = new THREE.BoxGeometry(bay, C.wallTop - 0.6, 0.16);
      w.translate(x + bay / 2, 0.6 + (C.wallTop - 0.6) / 2, C.z - 0.12);
      planks.push(w);
      // two merlons per bay, the crenel gaps between them
      for (const dx of [0.75, 2.25]) {
        const m = new THREE.BoxGeometry(0.9, 0.6, 0.22);
        m.translate(x + dx, C.wallTop + 0.3, C.z - 0.12);
        merlons.push(m);
      }
      const wk = new THREE.BoxGeometry(bay, 0.16, 1.7);
      wk.translate(x + bay / 2, C.walk, C.z - 1.05);
      walks.push(wk);
    }
  }
  // walkway stilts every other bay
  for (let x = C.x0; x <= C.x1; x += bay * 2) {
    const s = new THREE.CylinderGeometry(0.1, 0.12, C.walk + 3, 8);
    s.translate(x + 1.5, (C.walk + 3) / 2 - 3, C.z - 1.75);
    posts.push(s);
  }
  for (const [geos, mat] of [[posts, wood], [planks, plank], [merlons, woodDark], [walks, wood]] as const) {
    const mesh = new THREE.Mesh(mergeGeometries(geos as THREE.BufferGeometry[]), mat);
    group.add(mesh);
  }

  // ---------------------------------------------------------------- towers
  const towerXs = [-198, -150, -102, -54, C.towerX, 54, 102, 150, 198];
  const torches: Torch[] = [];
  const flames: Flame[] = [];
  const glowMat = (c: string) => new THREE.SpriteMaterial({map: glowTexture(), color: c, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true});
  const streakMat = new THREE.MeshBasicMaterial({map: streakTexture(), color: '#FFB25C', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide});
  const addTorch = (p: THREE.Vector3, size: number, seed: number, pole = true) => {
    if (pole) {
      const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.3, 8), woodDark);
      pl.position.set(p.x, p.y - 0.65, p.z);
      group.add(pl);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.16, 12), toon('#2E2A30', {shade: 'crisp', rim: 0.8}));
      cup.position.set(p.x, p.y - 0.02, p.z);
      group.add(cup);
    }
    const f = flame(size, seed);
    f.group.position.copy(p);
    group.add(f.group);
    flames.push(f);
    const glow = new THREE.Sprite(glowMat('#FFB86B'));
    glow.position.copy(p).add(V3(0, size * 0.45, 0));
    glow.renderOrder = 3;
    glow.raycast = () => {}; // halos never occlude the sun glare's ray test
    group.add(glow);
    const streak = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), streakMat.clone());
    streak.renderOrder = 1;
    streak.raycast = () => {};
    streak.userData.noOutline = true;
    group.add(streak);
    torches.push({pos: p.clone(), flame: f, glow, streak, size});
  };
  for (const tx of towerXs) {
    const big = tx === C.towerX;
    const hw = big ? 2.3 : 1.8;
    const top = big ? C.towerTop + 0.6 : C.towerTop;
    const tz = C.z - 1.0;
    const tg = new THREE.Group();
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, top + 3.2, 10), wood);
        leg.position.set(sx * hw, (top + 3.2) / 2 - 3, sz * hw);
        tg.add(leg);
      }
    // cross braces on the river face and the sides
    for (const [ax, az, ry] of [[0, 1, 0], [0, -1, 0], [1, 0, Math.PI / 2], [-1, 0, Math.PI / 2]] as const) {
      for (const k of [-1, 1]) {
        const br = new THREE.Mesh(new THREE.BoxGeometry(hw * 2.5, 0.12, 0.12), woodDark);
        br.position.set(ax * hw, top * 0.45, az * hw);
        br.rotation.set(0, ry, k * 0.85);
        tg.add(br);
      }
    }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 0.6, 0.25, hw * 2 + 0.6), plank);
    deck.position.y = top;
    tg.add(deck);
    // railing
    for (const [sx, sz, len, rot] of [[0, 1, hw * 2 + 0.5, 0], [0, -1, hw * 2 + 0.5, 0], [1, 0, hw * 2 + 0.5, Math.PI / 2], [-1, 0, hw * 2 + 0.5, Math.PI / 2]] as const) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.1, 0.1), woodDark);
      rail.position.set(sx * (hw + 0.25), top + 0.95, sz * (hw + 0.25));
      rail.rotation.y = rot;
      tg.add(rail);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(len, 0.55, 0.06), plank);
      panel.position.set(sx * (hw + 0.25), top + 0.42, sz * (hw + 0.25));
      panel.rotation.y = rot;
      tg.add(panel);
    }
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 8), wood);
        post.position.set(sx * (hw + 0.2), top + 1.1, sz * (hw + 0.2));
        tg.add(post);
      }
    // a square pyramid roof with a slight overhang
    const roof = new THREE.Mesh(new THREE.ConeGeometry(hw * 1.95, 1.7, 4, 1), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = top + 2.2 + 0.85;
    tg.add(roof);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), toon('#D9A93C', {shade: 'crisp', highlight: 0.4}));
    finial.position.y = top + 2.2 + 1.75;
    tg.add(finial);
    tg.position.set(tx, 0, tz);
    group.add(tg);
    // torches at the two river-side corners
    for (const sx of [-1, 1]) addTorch(V3(tx + sx * (hw + 0.2), top + 1.35, tz + hw + 0.2), big ? 0.42 : 0.36, tx * 0.13 + sx);
  }
  // torches along the wall top
  for (let x = C.x0 + 4.5; x < C.x1; x += 9) {
    if (towerXs.some(tx => Math.abs(tx - x) < 4)) continue;
    addTorch(V3(x, C.wallTop + 1.35, C.z - 0.5), 0.32, x * 0.37);
  }

  // ---------------------------------------------------------------- banners
  const btex = caoBanner('#283456', '#1C2238');
  const banners: Camp['banners'] = [];
  for (const tx of towerXs) {
    const b = banner(btex, tx, tx === C.towerX ? 4.4 : 3.6);
    b.group.position.set(tx + 0.4, C.towerTop + (tx === C.towerX ? 0.7 : 0.1), C.z - 1.0);
    b.group.rotation.y = -0.3 + r() * 0.2;
    group.add(b.group);
    banners.push(b);
  }
  for (let x = C.x0 + 25; x < C.x1; x += 30) {
    const b = banner(btex, x, 5.5);
    b.group.position.set(x, C.walk, C.z - 1.6);
    b.group.rotation.y = -0.25 + r() * 0.3;
    group.add(b.group);
    banners.push(b);
  }

  // ---------------------------------------------------------------- archers on the walkway (instanced silhouettes)
  const parts: THREE.BufferGeometry[] = [];
  const body = new THREE.CylinderGeometry(0.15, 0.2, 0.72, 10);
  body.translate(0, 0.36, 0);
  const head = new THREE.SphereGeometry(0.19, 14, 10);
  head.translate(0, 0.95, 0);
  const helm = new THREE.SphereGeometry(0.205, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  helm.translate(0, 0.97, 0);
  const spike = new THREE.ConeGeometry(0.03, 0.12, 6);
  spike.translate(0, 1.21, 0);
  const arm = new THREE.CylinderGeometry(0.05, 0.05, 0.55, 6);
  arm.rotateX(Math.PI / 2 - 0.45);
  arm.translate(0.1, 0.78, 0.24);
  const bowC = new THREE.TorusGeometry(0.5, 0.018, 4, 16, Math.PI * 0.75);
  bowC.rotateZ(Math.PI / 2 - Math.PI * 0.375);
  bowC.rotateY(Math.PI / 2);
  bowC.rotateX(-0.45);
  bowC.translate(0.12, 0.9, 0.32);
  for (const g of [body, head, helm, spike, arm, bowC]) {
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    parts.push(g.toNonIndexed());
  }
  const archerGeo = mergeGeometries(parts);
  const positions: THREE.Matrix4[] = [];
  for (let x = C.x0 + 1; x < C.x1; x += 1.55) {
    if (towerXs.some(tx => Math.abs(tx - x) < 2.6)) continue;
    if (r() < 0.12) continue;
    const s = 0.95 + r() * 0.12;
    positions.push(new THREE.Matrix4().compose(V3(x + (r() - 0.5) * 0.4, C.walk + 0.08, C.z - 0.75 - r() * 0.5), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (r() - 0.5) * 0.35, 0)), V3(s, s, s)));
  }
  const archers = new THREE.InstancedMesh(archerGeo, toon('#3A3448', {shade: 'crisp', rim: 1.1}), positions.length);
  positions.forEach((m, i) => archers.setMatrixAt(i, m));
  archers.castShadow = true;
  archers.userData.noOutline = true;
  group.add(archers);

  // ---------------------------------------------------------------- moored warships behind the wall, tents ashore
  const shipSkin = {
    hull: toon('#3E2C26', {shade: 'crisp', rim: 0.6}),
    deck: toon('#7A5E42', {shade: 'soft', rim: 0.3}),
    trim: toon('#2A2030', {shade: 'crisp', rim: 0.7}),
    rail: toon('#2A2030', {shade: 'crisp', rim: 0.7}),
    cloth: toon('#4A2A30', {shade: 'soft', rim: 0.5, side: THREE.DoubleSide}),
    bamboo: toon('#8A7048', {shade: 'crisp', rim: 0.7}),
    drum: toon('#6A2420', {shade: 'crisp', rim: 0.8}),
    skin: toon('#D8CBA8', {shade: 'crisp', rim: 0.6}),
    gold: toon('#C89A3A', {shade: 'crisp', highlight: 0.3}),
    wood: toon('#4E3828', {shade: 'crisp', rim: 0.7}),
  };
  const mastMat = toon('#4A3428', {shade: 'crisp', rim: 0.7});
  const sailMat = toon('#8E8270', {shade: 'soft', rim: 0.6});
  for (let x = C.x0 + 30; x < C.x1 - 20; x += 34 + r() * 10) {
    const ship = model('boat-straw', shipSkin, {line: 2.6});
    const s = 1.6 + r() * 0.3;
    ship.scale.setScalar(s);
    ship.position.set(x, WATER_Y, C.z - 12 - r() * 4);
    ship.rotation.y = Math.PI / 2 + (r() - 0.5) * 0.1;
    group.add(ship);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 13, 10), mastMat);
    mast.position.set(x + 1.5, WATER_Y + 6.5, ship.position.z);
    group.add(mast);
    // the battened sail brailed up against the mast: a vertical bundle (a crossbar would read as a cross)
    const furl = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 4.6, 10), sailMat);
    furl.position.set(x + 1.5 + 0.22, WATER_Y + 8.6, ship.position.z);
    group.add(furl);
  }
  const canvasMat = toon('#D8CCB0', {shade: 'soft', rim: 0.6});
  const tentTrim = toon('#283456', {shade: 'crisp', rim: 0.6});
  for (let k = 0; k < 46; k++) {
    const x = C.x0 + 10 + r() * (C.x1 - C.x0 - 20);
    const z = SHORE.north - 8 - r() * 60;
    const s = 0.8 + r() * 0.6;
    const tent = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 1.4, 16), canvasMat);
    wall.position.y = 0.7;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.0, 16), canvasMat);
    roof.position.y = 2.4;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 0.25, 16, 1, true), tentTrim);
    band.position.y = 1.3;
    tent.add(wall, roof, band);
    tent.scale.setScalar(s);
    tent.position.set(x, 0, z);
    group.add(tent);
  }

  outline(group, 2.4);
  shadows(group, true, true);
  // flames, glows and streaks carry no ink and cast no shadow
  for (const tt of torches) {
    tt.flame.group.traverse(o => ((o as THREE.Mesh).castShadow = false));
    tt.glow.castShadow = false;
  }
  world.root.add(group);

  // ---------------------------------------------------------------- lights by the command tower (close shots)
  const lights: THREE.PointLight[] = [];
  for (const sx of [-1, 1]) {
    const L = new THREE.PointLight('#FFB066', 0, 16, 1.2);
    L.position.set(C.towerX + sx * 2.6, C.towerTop + 2.0, C.z + 1.6);
    world.root.add(L);
    lights.push(L);
  }
  const L3 = new THREE.PointLight('#FFB066', 0, 18, 1.2);
  L3.position.set(C.towerX - 14, C.wallTop + 1.8, C.z + 1.2);
  world.root.add(L3);
  lights.push(L3);

  const camp: Camp = {
    group,
    torches,
    lights,
    deck: V3(C.towerX, C.towerTop + 0.6 + 0.125, C.z - 1.0),
    archers,
    banners,
    fire: 1,
    update(t, cam) {
      const s = world.sky0;
      const fogNear = s.fogNear;
      const fogFar = s.fogFar;
      for (const f of flames) f.update(t, camp.fire);
      for (const b of banners) b.update(t);
      const cp = cam.position;
      for (const tt of torches) {
        const d = cp.distanceTo(tt.pos);
        const fog = THREE.MathUtils.clamp((d - fogNear) / Math.max(1, fogFar - fogNear), 0, 1);
        // through fog the halo spreads and dims; in clear air it stays a tight glow
        const gm = tt.glow.material as THREE.SpriteMaterial;
        gm.opacity = camp.fire * (0.75 - 0.45 * fog) * Math.min(1, d / 3);
        const sc = tt.size * (5.5 + 7 * fog) * (1 + 0.04 * Math.sin(t * 9 + tt.pos.x));
        tt.glow.scale.set(sc, sc, 1);
        // the streak lies on the water from below the torch toward the camera
        const dx = cp.x - tt.pos.x;
        const dz = cp.z - tt.pos.z;
        const L = Math.hypot(dx, dz);
        const len = Math.min(L * 0.5, 8 + tt.pos.y * 2.2);
        tt.streak.position.set(tt.pos.x + (dx / L) * len * 0.5, WATER_Y + 0.03, tt.pos.z + (dz / L) * len * 0.5);
        tt.streak.rotation.set(-Math.PI / 2, 0, Math.atan2(dx, dz));
        tt.streak.scale.set(0.5 + tt.size * 1.6, len, 1);
        (tt.streak.material as THREE.MeshBasicMaterial).opacity = camp.fire * (0.85 - 0.7 * fog);
      }
    },
  };
  return camp;
}
