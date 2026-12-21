// All 3D sets and set dressing for white-floor, arranged in nine non-overlapping world regions
// along X so each shot activates only its own region (`sets.only(name)`) for fast rendering,
// tight shadow maps, and zero cross-region floor bleed (`world.ground.position.y = -2` indoors).
//
//   truck  (0, 0)      Open-back team workshop truck + sunlit autumn paddock & moving support car
//   road   (0, -200)   Detailed European race road (kerbs, verges, tyre tracks, bollards, banners,
//                      truss FINISH gantry, pennants, fences, cottages, autumn trees)
//   shop   (120, 0)    European artisan bike workshop (VELO ATELIER) + A-frame, cafe & cobbled lane
//   lab    (240, 0)    2003 team performance lab (oak plank floor, crisp +1% wall diagram, posters)
//   hotel  (360, 0)    Sunlit European hotel room (oak parquet + woven rug, lit ROOM 204 hallway)
//   wash   (480, 0)    Tiled team wash station (ceramic tile floor, subway tile wall, soap bubbles)
//   chart  (600, 0)    3D architectural compounding-curve plinth + gridlines in sunlit courtyard
//   velo   (720, 0)    Steeply banked honey-pine wooden velodrome + seamless tiered cheering bowl
//   paris  (840, 0)    Grand Parisian cobbled boulevard, Haussmann balconies, open Triumphal Arch
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {FONTS, mix} from '@kit/theme';
import {World} from '@kit/world/env';
import {Car, car} from '@kit/world/models';
import {bush, fence, house, rock, tree} from '@kit/world/props';
import {canvasTexture, glow, outline, prng, shadows, toon} from '@kit/world/toon';
import {bikeRoad, gelBottle, hotelPillow, luggage, teamTruck} from './models';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const M = (x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1));

export const REGIONS = {
  truck: V(0, 0, 0),
  road: V(0, 0, -200),
  shop: V(120, 0, 0),
  lab: V(240, 0, 0),
  hotel: V(360, 0, 0),
  wash: V(480, 0, 0),
  chart: V(600, 0, 0),
  velo: V(720, 0, 0),
  paris: V(840, 0, 0),
} as const;
export type RegionName = keyof typeof REGIONS;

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

function signPanel(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, W: number, H: number) => void,
  o: {W?: number; H?: number; emissive?: number; side?: THREE.Side} = {},
) {
  const W = o.W ?? 512;
  const H = o.H ?? Math.round((W * h) / w);
  const {tex} = canvasTexture(W, H, ctx => draw(ctx, W, H));
  const mat = toon('#ffffff', {map: tex, shade: 'soft', rim: 0, side: o.side ?? THREE.FrontSide, cache: false});
  if (o.emissive) {
    mat.emissive = new THREE.Color('#ffffff');
    mat.emissiveMap = tex;
    mat.emissiveIntensity = o.emissive;
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.userData.noOutline = true;
  mesh.castShadow = false;
  return {mesh, tex};
}

/** High-detail European country race tarmac (1024x1024): grain, worn tyre tracks, double edge lines, tar seams. */
function raceRoadTex() {
  const {tex} = canvasTexture(1024, 1024, ctx => {
    ctx.fillStyle = '#737887';
    ctx.fillRect(0, 0, 1024, 1024);
    const r = prng(19);
    // asphalt aggregate grain
    for (let i = 0; i < 6500; i++) {
      ctx.fillStyle = r() > 0.48 ? 'rgba(255,252,244,0.06)' : 'rgba(18,16,28,0.08)';
      ctx.fillRect(r() * 1024, r() * 1024, 2 + r() * 3.5, 2 + r() * 3.5);
    }
    // subtle darkened wheel-wear tracks in both lanes
    for (const cx of [270, 390, 634, 754]) {
      const g = ctx.createLinearGradient(cx - 48, 0, cx + 48, 0);
      g.addColorStop(0, 'rgba(22,20,34,0)');
      g.addColorStop(0.5, 'rgba(22,20,34,0.11)');
      g.addColorStop(1, 'rgba(22,20,34,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - 48, 0, 96, 1024);
    }
    // subtle darker shoulder strips near kerbs
    ctx.fillStyle = 'rgba(28,26,38,0.14)';
    ctx.fillRect(0, 0, 74, 1024);
    ctx.fillRect(950, 0, 74, 1024);
    // crisp road markings: white sidelines + thin inner accent + dashed centre line
    ctx.fillStyle = '#F6F3EA';
    ctx.fillRect(76, 0, 18, 1024);
    ctx.fillRect(930, 0, 18, 1024);
    ctx.fillStyle = '#F2C94C';
    ctx.fillRect(504, 48, 16, 200);
    ctx.fillRect(504, 384, 16, 200);
    ctx.fillRect(504, 720, 16, 200);
    // occasional faint tar repair seam
    ctx.strokeStyle = 'rgba(20,18,28,0.16)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(140, 290);
    ctx.bezierCurveTo(320, 315, 420, 275, 590, 305);
    ctx.stroke();
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 16;
  return tex;
}

/** Paddock tarmac without lane stripes (fine aggregate + subtle oil/expansion seams). */
function paddockTex() {
  const {tex} = canvasTexture(512, 512, ctx => {
    ctx.fillStyle = '#7E8391';
    ctx.fillRect(0, 0, 512, 512);
    const r = prng(47);
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(r() * 512, r() * 512, 2 + r() * 3, 2 + r() * 3);
    }
    ctx.strokeStyle = 'rgba(24,22,34,0.12)';
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, 512, 512);
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** High-detail Parisian / European cobblestone setts with lane borders & subtle colour variation. */
function cobbleTex(base: string, mortar: string, lanes = false) {
  const {tex} = canvasTexture(1024, 1024, ctx => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 1024, 1024);
    ctx.strokeStyle = mortar;
    ctx.lineWidth = 3;
    const rows = 28;
    const cols = 16;
    const rh = 1024 / rows;
    const cw = 1024 / cols;
    const r = prng(73);
    for (let j = 0; j < rows; j++) {
      const off = (j % 2) * (cw * 0.5);
      for (let i = -1; i <= cols; i++) {
        const shade = (r() - 0.5) * 28;
        ctx.fillStyle = shade > 0 ? `rgba(255,248,236,${(shade / 255).toFixed(3)})` : `rgba(22,18,34,${(-shade / 255).toFixed(3)})`;
        ctx.fillRect(i * cw + off + 2, j * rh + 2, cw - 4, rh - 4);
        ctx.strokeRect(i * cw + off, j * rh, cw, rh);
      }
    }
    if (lanes) {
      // gutter channels + crisp white Parisian avenue border & subtle centre dashed guide
      ctx.fillStyle = 'rgba(30,28,42,0.16)';
      ctx.fillRect(0, 0, 52, 1024);
      ctx.fillRect(972, 0, 52, 1024);
      ctx.fillStyle = 'rgba(248,245,236,0.75)';
      ctx.fillRect(58, 0, 14, 1024);
      ctx.fillRect(952, 0, 14, 1024);
      for (const y of [60, 390, 720]) ctx.fillRect(506, y, 12, 160);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 16;
  return tex;
}

/** Warm honey-oak wooden floor planks for indoor rooms (lab, hotel). */
function oakPlankTex(base = '#D6B185', seam = '#B0895D') {
  const {tex} = canvasTexture(512, 512, ctx => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);
    const r = prng(88);
    const rows = 8;
    const rh = 512 / rows;
    for (let j = 0; j < rows; j++) {
      const y = j * rh;
      const tint = (r() - 0.5) * 18;
      ctx.fillStyle = tint > 0 ? `rgba(255,245,225,${(tint / 255).toFixed(3)})` : `rgba(80,50,24,${(-tint / 255).toFixed(3)})`;
      ctx.fillRect(0, y, 512, rh);
      ctx.strokeStyle = seam;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
      const splitX = ((j * 173 + 90) % 420) + 46;
      ctx.beginPath();
      ctx.moveTo(splitX, y);
      ctx.lineTo(splitX, y + rh);
      ctx.stroke();
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Crisp ceramic terrazzo floor tiles for the wash station (S9). */
function tileFloorTex(a = '#E6ECEE', b = '#D4DFE3') {
  const {tex} = canvasTexture(512, 512, ctx => {
    const n = 4;
    const s = 512 / n;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? a : b;
        ctx.fillRect(c * s, r * s, s, s);
        ctx.strokeStyle = '#BAC8CE';
        ctx.lineWidth = 4;
        ctx.strokeRect(c * s, r * s, s, s);
      }
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Satin white epoxy truck-floor texture with subtle panel joints so pure white reads tactile. */
function whiteEpoxyTex() {
  const {tex} = canvasTexture(512, 512, ctx => {
    ctx.fillStyle = '#FAF9F6';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(180,185,198,0.22)';
    ctx.lineWidth = 3;
    for (let x = 128; x < 512; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    const g = ctx.createLinearGradient(0, 0, 512, 512);
    g.addColorStop(0, 'rgba(255,255,255,0.14)');
    g.addColorStop(0.5, 'rgba(235,238,246,0.0)');
    g.addColorStop(1, 'rgba(255,252,245,0.1)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Simple confetti cloud (deterministic fall & tumble from story time s). */
export class ConfettiCloud {
  public readonly group = new THREE.Group();
  private readonly pieces: {m: THREE.Mesh; x0: number; y0: number; z0: number; vy: number; ph: number; sp: number}[] = [];

  public constructor(count: number, spanX: number, spanZ: number, yTop: number, seed = 41) {
    const r = prng(seed);
    const colors = ['#FFD23F', '#FFFFFF', '#E2475B', '#4A90E2', '#7CF0A6'];
    const geo = new THREE.PlaneGeometry(0.11, 0.065);
    const mats = colors.map(c => toon(c, {shade: 'crisp', side: THREE.DoubleSide, rim: 0.4}));
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mats[i % mats.length]);
      m.userData.noOutline = true;
      m.castShadow = false;
      this.group.add(m);
      this.pieces.push({
        m,
        x0: (r() - 0.5) * spanX,
        y0: r() * yTop,
        z0: (r() - 0.5) * spanZ,
        vy: 0.75 + r() * 0.85,
        ph: r() * Math.PI * 2,
        sp: 2.5 + r() * 4,
      });
    }
  }

  public update(s: number, height = 5.2) {
    for (const p of this.pieces) {
      const y = ((p.y0 - s * p.vy) % height + height) % height;
      p.m.position.set(p.x0 + Math.sin(s * 1.9 + p.ph) * 0.25, y + 0.4, p.z0 + Math.cos(s * 1.5 + p.ph) * 0.2);
      p.m.rotation.set(s * p.sp + p.ph, s * p.sp * 0.7, p.ph);
    }
  }
}

export interface WhiteFloorSets {
  groups: Record<RegionName, THREE.Group>;
  only(name: RegionName): void;
  update(s: number, lights: number): void;
  truck: {
    floorY: number;
    setPaint(zFront: number): void;
    standBike: ReturnType<typeof bikeRoad>;
    spareSaddle: THREE.Group;
    gelBottle: THREE.Group;
    cloth: THREE.Mesh;
    dust: THREE.Group;
    dustBike: ReturnType<typeof bikeRoad>;
  };
  road: {
    confetti: ConfettiCloud;
    supportCar: Car;
  };
  lab: {
    nodes: THREE.Mesh[];
    setNodes(count: number, s: number): void;
  };
  hotel: {
    heroPillow: THREE.Group;
  };
  wash: {
    setBubbles(t0: number, s: number): void;
  };
  chart: {
    setCurve(u: number, s: number): void;
    barsTop(): THREE.Vector3;
  };
  velo: {
    trackPoint(theta: number, lane: number): {pos: THREE.Vector3; yaw: number; bank: number};
  };
  paris: {
    confetti: ConfettiCloud;
    supportCar: Car;
    setDusk(v: number): void;
  };
}

export function buildSets(world: World, accent: string): WhiteFloorSets {
  const b = world.style.biome;
  const groups = {} as Record<RegionName, THREE.Group>;
  for (const name of Object.keys(REGIONS) as RegionName[]) {
    const g = new THREE.Group();
    g.position.copy(REGIONS[name]);
    g.visible = false;
    world.root.add(g);
    groups[name] = g;
  }

  // shared palette materials
  const navy = toon('#1E2C4D', {shade: 'crisp', rim: 0.7});
  const slate = toon('#3A4050', {shade: 'crisp', rim: 0.5});
  const darkMetal = toon('#2A2E3A', {shade: 'crisp', rim: 0.6});
  const chrome = toon('#CFD5DF', {shade: 'crisp', rim: 0.9, highlight: 0.35});
  const creamWall = toon('#F4EFE4', {shade: 'soft', rim: 0.3});
  const warmWood = toon('#BA8B59', {shade: 'soft', rim: 0.4});
  const darkWood = toon('#6B4A34', {shade: 'soft', rim: 0.4});
  const redCab = toon('#D9434F', {shade: 'crisp', rim: 0.8, highlight: 0.2});
  const goldMat = toon(accent, {shade: 'crisp', rim: 0.9, highlight: 0.25});
  const whiteMat = toon('#F7F6F2', {shade: 'crisp', rim: 0.5});
  const ceilMat = toon('#EFEBE3', {shade: 'soft', rim: 0, emissive: '#948A7E', emissiveIntensity: 0.45});
  const glassMat = toon('#2A4166', {shade: 'crisp', rim: 0.4, highlight: 0.3, streaks: 0.5});
  const foliageA = toon('#C96A2E', {shade: 'soft', rim: 0.65});
  const leafGreen = toon('#4B7F4A', {shade: 'soft', rim: 0.6});
  const potMat = toon('#B36344', {shade: 'crisp', rim: 0.5});
  const kerbMat = toon('#C7C2B8', {shade: 'soft', rim: 0.35});
  const gravelMat = toon('#A89F8F', {shade: 'soft', rim: 0.15});

  const addPottedPlant = (bat: Batch, x: number, y: number, z: number, scale = 1) => {
    bat.cyl(potMat, 0.16 * scale, 0.11 * scale, 0.26 * scale, x, y + 0.13 * scale, z, 12);
    bat.cyl(darkWood, 0.03 * scale, 0.035 * scale, 0.38 * scale, x, y + 0.4 * scale, z, 8);
    bat.add(leafGreen, new THREE.IcosahedronGeometry(0.24 * scale, 1), M(x, y + 0.65 * scale, z));
    bat.add(leafGreen, new THREE.IcosahedronGeometry(0.17 * scale, 1), M(x + 0.14 * scale, y + 0.56 * scale, z + 0.08 * scale));
    bat.add(leafGreen, new THREE.IcosahedronGeometry(0.16 * scale, 1), M(x - 0.12 * scale, y + 0.58 * scale, z - 0.08 * scale));
  };

  // ================================================================ 1. TEAM WORKSHOP TRUCK & PADDOCK (0, 0)
  const FLOOR_Y = 0.72;
  const gTruck = groups.truck;
  const tStatic = new THREE.Group();
  const tb = new Batch();
  const pTex = paddockTex();
  pTex.repeat.set(8, 6);
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(42, 34), toon('#ffffff', {shade: 'soft', map: pTex, rim: 0}));
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(0, 0.02, -10);
  apron.receiveShadow = true;
  apron.userData.noOutline = true;
  gTruck.add(apron);
  // paddock concrete kerb edge
  tb.box(kerbMat, 42, 0.12, 0.35, 0, 0.06, -26.8);

  // truck chassis under-frame & open rear bay
  tb.box(darkMetal, 2.58, 0.22, 4.9, 0, 0.61, 0);
  tb.box(whiteMat, 0.12, 2.36, 4.86, -1.32, 1.9, 0);
  tb.box(whiteMat, 0.12, 2.36, 4.86, 1.32, 1.9, 0);
  tb.box(whiteMat, 2.76, 2.36, 0.12, 0, 1.9, 2.42);
  tb.box(ceilMat, 2.76, 0.14, 4.9, 0, 3.08, 0);
  tb.box(navy, 0.04, 0.42, 4.74, -1.24, FLOOR_Y + 0.21, 0);
  tb.box(navy, 0.04, 0.42, 4.74, 1.24, FLOOR_Y + 0.21, 0);
  tb.box(goldMat, 0.045, 0.08, 4.74, -1.23, FLOOR_Y + 0.44, 0);
  tb.box(goldMat, 0.045, 0.08, 4.74, 1.23, FLOOR_Y + 0.44, 0);
  // open rear doors swung wide + chrome lock rods
  tb.box(whiteMat, 1.25, 2.28, 0.09, -1.78, 1.88, -2.92, 0.65);
  tb.box(whiteMat, 1.25, 2.28, 0.09, 1.78, 1.88, -2.92, -0.65);
  tb.cyl(chrome, 0.018, 0.018, 2.0, -1.65, 1.88, -2.84, 8);
  tb.cyl(chrome, 0.018, 0.018, 2.0, 1.65, 1.88, -2.84, 8);
  tb.box(slate, 2.32, 0.08, 2.1, 0, 0.36, -3.38, 0.34);

  // left workshop furniture: red tool chest, pegboard, overhead bins, paint tray & can
  tb.box(redCab, 0.52, 0.88, 1.35, -0.96, FLOOR_Y + 0.44, -1.15);
  tb.box(darkMetal, 0.56, 0.05, 1.4, -0.96, FLOOR_Y + 0.9, -1.15);
  for (let d = 0; d < 4; d++) tb.box(chrome, 0.03, 0.03, 0.8, -0.69, FLOOR_Y + 0.22 + d * 0.19, -1.15);
  for (let i = 0; i < 3; i++) {
    tb.box(navy, 0.42, 0.36, 0.72, -1.04, FLOOR_Y + 1.82, -1.6 + i * 0.82);
    tb.box(goldMat, 0.03, 0.14, 0.46, -0.82, FLOOR_Y + 1.82, -1.6 + i * 0.82);
  }
  tb.box(slate, 0.05, 0.72, 1.35, -1.22, FLOOR_Y + 1.32, -1.15);
  for (let w = 0; w < 6; w++) tb.box(chrome, 0.025, 0.26 - (w % 3) * 0.04, 0.04, -1.18, FLOOR_Y + 1.34, -1.55 + w * 0.16);
  tb.box(darkMetal, 0.38, 0.08, 0.46, -0.88, FLOOR_Y + 0.04, 0.38);
  tb.box(whiteMat, 0.32, 0.02, 0.36, -0.88, FLOOR_Y + 0.085, 0.38);
  tb.cyl(chrome, 0.12, 0.12, 0.26, -0.96, FLOOR_Y + 0.13, 0.85, 16);
  tb.cyl(whiteMat, 0.11, 0.11, 0.02, -0.96, FLOOR_Y + 0.265, 0.85, 16);

  // right side: bike workstand + parts bench + hanging spare wheels
  tb.box(darkMetal, 0.48, 0.04, 0.48, 0.72, FLOOR_Y + 0.02, -1.15);
  tb.cyl(darkMetal, 0.038, 0.042, 1.05, 0.72, FLOOR_Y + 0.54, -1.15, 12);
  tb.box(navy, 0.52, 0.76, 0.92, 0.96, FLOOR_Y + 0.38, 0.32);
  tb.box(warmWood, 0.56, 0.05, 0.98, 0.96, FLOOR_Y + 0.78, 0.32);
  for (const wz of [-1.55, -0.75, 0.15]) {
    tb.add(darkMetal, new THREE.TorusGeometry(0.28, 0.024, 10, 28), M(1.18, FLOOR_Y + 1.68, wz, Math.PI / 2));
    tb.add(chrome, new THREE.TorusGeometry(0.24, 0.014, 8, 28), M(1.18, FLOOR_Y + 1.68, wz, Math.PI / 2));
  }

  // paddock outdoor dressing: team canopy, table, feather flags, cones
  const canopyX = 5.4;
  const canopyZ = -11.5;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) tb.cyl(chrome, 0.045, 0.045, 2.7, canopyX + sx * 2.1, 1.35, canopyZ + sz * 2.1, 10);
  tb.box(navy, 4.6, 0.46, 4.6, canopyX, 2.75, canopyZ);
  tb.add(navy, new THREE.ConeGeometry(3.3, 1.0, 4), M(canopyX, 3.45, canopyZ, Math.PI / 4));
  tb.box(goldMat, 4.66, 0.12, 4.66, canopyX, 2.54, canopyZ);
  tb.box(whiteMat, 2.0, 0.06, 0.85, canopyX, 0.78, canopyZ);
  tb.box(slate, 0.06, 0.76, 0.76, canopyX - 0.85, 0.38, canopyZ);
  tb.box(slate, 0.06, 0.76, 0.76, canopyX + 0.85, 0.38, canopyZ);
  for (const fx of [-3.6, 3.6]) {
    tb.cyl(darkMetal, 0.028, 0.036, 3.8, fx, 1.9, -9.2, 8);
    tb.box(fx < 0 ? goldMat : navy, 0.03, 2.2, 0.65, fx, 2.65, -9.52);
  }
  for (const [cx, cz] of [[-2.6, -5.2], [2.6, -5.2], [-3.8, -14.8], [3.2, -15.5]]) {
    tb.add(toon('#F2782B', {shade: 'crisp'}), new THREE.ConeGeometry(0.16, 0.46, 12), M(cx, 0.23, cz));
  }
  tb.build(tStatic);
  outline(tStatic, 2.4);
  shadows(tStatic, true, true);
  gTruck.add(tStatic);

  for (const lx of [-0.65, 0.65]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 3.6), glow('#FFF6E3', 1.25));
    strip.position.set(lx, 2.99, -0.1);
    strip.userData.noOutline = true;
    gTruck.add(strip);
  }
  const wsSign = signPanel(
    1.15,
    0.58,
    (ctx, W, H) => {
      ctx.fillStyle = '#1E2C4D';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#FFD23F';
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, W - 20, H - 20);
      ctx.fillStyle = '#FFD23F';
      ctx.font = `900 58px "${FONTS.tape}"`;
      ctx.fillText('TEAM WORKSHOP', 32, 86);
      ctx.fillStyle = '#FAF8F3';
      ctx.font = `700 34px "${FONTS.tape}"`;
      ctx.fillText('✓ ZERO DUST FLOOR', 34, 146);
      ctx.fillText('✓ +1% BIKE CHECK', 34, 194);
    },
    {emissive: 0.25},
  );
  wsSign.mesh.position.set(1.23, FLOOR_Y + 1.28, 0.35);
  wsSign.mesh.rotation.y = -Math.PI / 2;
  gTruck.add(wsSign.mesh);

  const canSign = signPanel(
    4.2,
    0.42,
    (ctx, W, H) => {
      ctx.fillStyle = '#1E2C4D';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#FFD23F';
      ctx.font = `900 44px "${FONTS.tape}"`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('CYCLING PERFORMANCE TEAM', W / 2, H / 2);
    },
    {W: 640, H: 64, emissive: 0.15},
  );
  canSign.mesh.position.set(canopyX, 2.75, canopyZ + 2.34);
  gTruck.add(canSign.mesh);

  // paintable truck floor: textured dark slate base + crisp satin white epoxy paint coat
  const floorBase = new THREE.Mesh(
    new THREE.PlaneGeometry(2.52, 4.76),
    toon('#596070', {shade: 'soft', rim: 0}),
  );
  floorBase.rotation.x = -Math.PI / 2;
  floorBase.position.set(0, FLOOR_Y + 0.004, 0);
  floorBase.receiveShadow = true;
  floorBase.userData.noOutline = true;
  gTruck.add(floorBase);

  const epoxyTex = whiteEpoxyTex();
  epoxyTex.repeat.set(1, 2);
  const floorWhite = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 1),
    toon('#FFFFFF', {map: epoxyTex, shade: 'soft', rim: 0.15, emissive: '#FFFDF8', emissiveIntensity: 0.14}),
  );
  floorWhite.rotation.x = -Math.PI / 2;
  floorWhite.position.set(0, FLOOR_Y + 0.012, -2.38);
  floorWhite.receiveShadow = true;
  floorWhite.userData.noOutline = true;
  gTruck.add(floorWhite);

  const setPaint = (zFront: number) => {
    const z0 = -2.38;
    const z1 = Math.max(z0 + 0.02, Math.min(2.38, zFront));
    const len = z1 - z0;
    floorWhite.scale.set(1, len, 1);
    floorWhite.position.z = z0 + len / 2;
  };

  const standBike = bikeRoad('#1E2C4D', {line: 2.3, shadow: false});
  standBike.group.position.set(0.68, FLOOR_Y + 0.42, -1.15);
  standBike.group.rotation.y = 0.22;
  gTruck.add(standBike.group);

  const spareSaddle = new THREE.Group();
  const sadBody = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.28), toon('#FFD23F', {shade: 'crisp', rim: 0.9}));
  const sadPost = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.18, 12), chrome);
  sadPost.position.set(0, -0.1, 0.02);
  spareSaddle.add(sadBody, sadPost);
  outline(spareSaddle, 2.2);
  spareSaddle.visible = false;
  gTruck.add(spareSaddle);

  const truckGel = gelBottle('#4A9FE0', '#FFD23F');
  truckGel.scale.setScalar(1.35);
  truckGel.position.set(0.92, FLOOR_Y + 0.81, 0.22);
  gTruck.add(truckGel);

  const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.03), toon('#E8F5FA', {shade: 'soft', rim: 0.7}));
  outline(cloth, 2.0);
  cloth.visible = false;
  gTruck.add(cloth);

  const dust = new THREE.Group();
  const speckMat = toon('#242028', {shade: 'crisp'});
  for (const [dx, dz, rad] of [
    [0, 0, 0.022],
    [0.038, 0.025, 0.015],
    [-0.032, 0.028, 0.014],
    [0.018, -0.036, 0.016],
    [-0.026, -0.022, 0.011],
    [0.055, -0.014, 0.01],
  ] as [number, number, number][]) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 0), speckMat);
    m.position.set(dx, rad * 0.6, dz);
    m.scale.set(1.2, 0.55, 1.1);
    dust.add(m);
  }
  outline(dust, 2.0);
  dust.position.set(0.02, FLOOR_Y + 0.014, -0.45);
  dust.visible = false;
  gTruck.add(dust);

  const dustBike = bikeRoad('#1E2C4D', {line: 2.3, shadow: false});
  dustBike.group.position.set(-0.56, FLOOR_Y + 0.01, -0.95);
  dustBike.group.rotation.y = 0.52;
  dustBike.group.visible = false;
  gTruck.add(dustBike.group);

  const padTruck = teamTruck('#1E2C4D', accent, 2.4);
  padTruck.group.position.set(-7.6, 0, -14.5);
  padTruck.group.rotation.y = 0.35;
  gTruck.add(padTruck.group);
  const padCar = car('suv', '#1E2C4D', {line: 2.2});
  padCar.group.position.set(8.6, 0, -16.2);
  padCar.group.rotation.y = -0.5;
  gTruck.add(padCar.group);
  const paddockMover = car('sedan', '#E2475B', {line: 2.2});
  gTruck.add(paddockMover.group);
  const rPad = prng(101);
  for (const [tx, tz, h, kind] of [
    [-13.5, -24, 6.4, 'broad'],
    [-6.2, -28, 7.2, 'tall'],
    [2.5, -31, 6.8, 'broad'],
    [11.8, -26, 7.5, 'broad'],
    [16.2, -18, 5.8, 'tall'],
    [-16.5, -11, 6.2, 'broad'],
  ] as const) {
    const tr = tree(b, h, Math.floor(rPad() * 999), kind);
    tr.position.set(tx, 0, tz);
    gTruck.add(tr);
  }
  // properly scaled distant cottages (fixed w, h, d!)
  for (const [hx, hz, ry, roof] of [[-24, -48, 0.25, '#C4553F'], [22, -52, -0.35, '#8A4E3B']] as const) {
    const hs = house(5.6, 3.6, 4.8, '#F3EBDD', roof);
    hs.position.set(hx, 0, hz);
    hs.rotation.y = ry;
    gTruck.add(hs);
  }

  // ================================================================ 2. DETAILED EUROPEAN COUNTRY RACE ROAD (0, -200)
  const gRoad = groups.road;
  const rStatic = new THREE.Group();
  const rb = new Batch();
  const rTex = raceRoadTex();
  rTex.repeat.set(1, 24);
  const roadSlab = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 220), toon('#ffffff', {map: rTex, shade: 'soft', rim: 0}));
  roadSlab.rotation.x = -Math.PI / 2;
  roadSlab.position.set(0, 0.025, -10);
  roadSlab.receiveShadow = true;
  roadSlab.userData.noOutline = true;
  gRoad.add(roadSlab);

  // raised granite kerbs & gravel verges running the full length of the road
  for (const s of [-1, 1]) {
    rb.box(kerbMat, 0.34, 0.14, 220, s * 4.55, 0.07, -10);
    rb.box(gravelMat, 1.35, 0.04, 220, s * 5.35, 0.02, -10);
    // red-and-white European road kilometre bollards every 12 m along both shoulders
    for (let kz = -64; kz <= 102; kz += 12) {
      if (Math.abs(kz) < 25) continue; // clear of finish crowd barriers
      rb.box(whiteMat, 0.14, 0.72, 0.14, s * 5.0, 0.36, kz);
      rb.box(redCab, 0.15, 0.16, 0.15, s * 5.0, 0.62, kz);
    }
  }
  // painted road stencil "PRO TOUR" on the slump stretch (local z = +54) & checkered finish at z = 0
  const roadMark = signPanel(
    5.6,
    1.8,
    (ctx, W, H) => {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(250,248,243,0.72)';
      ctx.font = `900 128px "${FONTS.tape}"`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('5 KM  ▲', W / 2, H / 2);
    },
    {W: 512, H: 160},
  );
  roadMark.mesh.material.transparent = true;
  roadMark.mesh.rotation.x = -Math.PI / 2;
  roadMark.mesh.position.set(0, 0.036, 56);
  gRoad.add(roadMark.mesh);

  const chk = signPanel(
    8.4,
    1.15,
    (ctx, W, H) => {
      const cols = 16;
      const rows = 2;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#FAF8F3' : '#242733';
          ctx.fillRect((c * W) / cols, (r * H) / rows, W / cols + 1, H / rows + 1);
        }
      }
    },
    {W: 512, H: 64},
  );
  chk.mesh.rotation.x = -Math.PI / 2;
  chk.mesh.position.set(0, 0.038, 0);
  gRoad.add(chk.mesh);

  // detailed steel-truss overhead FINISH gantry + twin side truss struts + overhead pennant poles
  for (const s of [-1, 1]) {
    rb.box(navy, 0.48, 5.6, 0.48, s * 4.8, 2.8, 0);
    rb.box(goldMat, 0.56, 0.22, 0.56, s * 4.8, 0.14, 0);
    rb.box(chrome, 0.1, 5.2, 0.1, s * 5.28, 2.6, 0);
    for (let y = 0.8; y < 4.6; y += 0.95) rb.box(chrome, 0.5, 0.07, 0.08, s * 5.04, y, 0, 0, 0, s * 0.65);
  }
  rb.box(navy, 10.6, 1.2, 0.58, 0, 4.95, 0);
  rb.box(goldMat, 10.68, 0.16, 0.64, 0, 4.32, 0);
  rb.box(goldMat, 10.68, 0.16, 0.64, 0, 5.58, 0);
  // colourful triangular pennants fluttering atop the FINISH gantry!
  const penCols = [goldMat, redCab, whiteMat, toon('#3E7BE0', {shade: 'crisp'})];
  for (let i = 0; i < 14; i++) {
    const px = -4.5 + i * 0.69;
    rb.add(penCols[i % penCols.length], new THREE.ConeGeometry(0.18, 0.44, 3), M(px, 5.82, 0.12, 0, 0, Math.PI));
  }
  // crisp race barriers lining both sides near finish
  for (let bz = -24; bz <= 24; bz += 2.6) {
    for (const s of [-1, 1]) {
      rb.box(s < 0 ? navy : whiteMat, 0.14, 0.94, 2.48, s * 4.6, 0.49, bz);
      rb.box(goldMat, 0.16, 0.18, 2.48, s * 4.6, 0.89, bz);
      rb.box(darkMetal, 0.46, 0.06, 0.08, s * 4.7, 0.04, bz - 1.0);
    }
  }
  // dry-stone countryside low walls with stone coping along slump road (local z = +28..+98)
  const stoneWallMat = toon('#9B978E', {shade: 'soft', rim: 0.35});
  const wallCapMat = toon('#B7B2A7', {shade: 'soft', rim: 0.45});
  for (const s of [-1, 1]) {
    rb.box(stoneWallMat, 0.52, 0.72, 72, s * 6.0, 0.36, 64);
    rb.box(wallCapMat, 0.6, 0.1, 72, s * 6.0, 0.75, 64);
    // roadside yellow cycling chevron signs on the slump stretch
    for (const sz of [38, 62, 82]) {
      rb.cyl(darkMetal, 0.035, 0.035, 1.55, s * 5.25, 0.78, sz, 8);
      rb.box(goldMat, 0.62, 0.48, 0.06, s * 5.25, 1.55, sz, s * -0.18);
    }
  }
  rb.build(rStatic);
  outline(rStatic, 2.5);
  shadows(rStatic, true, true);
  gRoad.add(rStatic);

  // FINISH banners on both faces + crisp barrier graphics
  for (const dir of [1, -1]) {
    const finSign = signPanel(
      9.8,
      0.98,
      (ctx, W, H) => {
        ctx.fillStyle = '#1E2C4D';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#FFD23F';
        ctx.font = `900 76px "${FONTS.tape}"`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★  STAGE FINISH  ★', W / 2, H / 2 + 2);
      },
      {W: 768, H: 96, emissive: 0.22},
    );
    finSign.mesh.position.set(0, 4.95, dir * 0.31);
    if (dir < 0) finSign.mesh.rotation.y = Math.PI;
    gRoad.add(finSign.mesh);
  }
  // printed barrier boards near finish
  const barSign = signPanel(
    2.4,
    0.58,
    (ctx, W, H) => {
      ctx.fillStyle = '#1E2C4D';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#FFD23F';
      ctx.font = `900 44px "${FONTS.tape}"`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('PRO CYCLING TOUR', W / 2, H / 2 + 2);
    },
    {W: 320, H: 80},
  );
  for (const bz of [-8, -2.6, 2.6, 8]) {
    for (const s of [-1, 1]) {
      const m = barSign.mesh.clone();
      m.position.set(s * 4.5, 0.48, bz);
      m.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2;
      gRoad.add(m);
    }
  }

  // countryside fences, autumn trees, bushes, rocks & properly scaled cottages!
  const rRd = prng(202);
  for (const fz of [-44, -34, 34, 48, 72, 86]) {
    for (const s of [-1, 1]) {
      const fn = fence(9.5, '#E4D8C2', 1.9);
      fn.position.set(s * 6.8, 0, fz);
      fn.rotation.y = Math.PI / 2;
      gRoad.add(fn);
    }
  }
  for (let i = 0; i < 34; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -72 + i * 5.2;
    const x = side * (9.2 + rRd() * 9.0);
    const tr = tree(b, 5.4 + rRd() * 3.4, 300 + i, i % 3 === 0 ? 'tall' : 'broad');
    tr.position.set(x, 0, z);
    gRoad.add(tr);
    if (i % 2 === 0) {
      const bu = bush(b, 0.85 + rRd() * 0.55, 500 + i);
      bu.position.set(side * (7.2 + rRd() * 2.2), 0, z + 1.8);
      gRoad.add(bu);
    }
    if (i % 5 === 0) {
      const rk = rock(b, 0.55 + rRd() * 0.35, 700 + i);
      rk.position.set(side * (6.9 + rRd() * 1.4), 0, z - 1.2);
      gRoad.add(rk);
    }
  }
  // properly scaled European cottages (fixed 5.6 x 3.6 x 4.8 m!)
  for (const [hx, hz, ry, roof] of [
    [-19, -32, 0.35, '#C4553F'],
    [21, -24, -0.45, '#8A4E3B'],
    [-21, 48, 0.25, '#C4553F'],
    [20, 74, -0.35, '#9A543E'],
  ] as const) {
    const hs = house(5.6, 3.6, 4.8, '#F3EBDD', roof);
    hs.position.set(hx, 0, hz);
    hs.rotation.y = ry;
    gRoad.add(hs);
  }
  const roadConfetti = new ConfettiCloud(85, 8.6, 7.0, 5.4, 211);
  roadConfetti.group.position.set(0, 0, -0.5);
  gRoad.add(roadConfetti.group);
  // team follow car with two spare bikes racked on its roof!
  const roadSupportCar = car('sedan', '#2E78C9', {line: 2.3});
  for (const bx of [-0.36, 0.36]) {
    const rb2 = bikeRoad('#D9434F', {line: 1.6, shadow: false});
    rb2.group.scale.setScalar(0.84);
    rb2.group.position.set(bx, 1.48, 0.15);
    roadSupportCar.group.add(rb2.group);
  }
  gRoad.add(roadSupportCar.group);

  // ================================================================ 3. EUROPEAN BIKE SHOP — VELO ATELIER (120, 0)
  const gShop = groups.shop;
  const sStatic = new THREE.Group();
  const sb = new Batch();
  const shopCob = cobbleTex('#8C8B94', '#706F7A', false);
  shopCob.repeat.set(9, 8);
  const shopGround = new THREE.Mesh(new THREE.PlaneGeometry(54, 46), toon('#ffffff', {map: shopCob, shade: 'soft', rim: 0}));
  shopGround.rotation.x = -Math.PI / 2;
  shopGround.position.set(0, 0.02, 2);
  shopGround.receiveShadow = true;
  shopGround.userData.noOutline = true;
  gShop.add(shopGround);

  sb.box(toon('#CCC6BC', {shade: 'soft'}), 36, 0.14, 3.8, 0, 0.07, -2.5);
  const shopGreen = toon('#234A42', {shade: 'crisp', rim: 0.6});
  sb.box(creamWall, 9.2, 5.6, 5.2, 0, 5.4, -7.2);
  sb.box(toon('#664C42', {shade: 'soft'}), 9.5, 0.55, 5.6, 0, 8.3, -7.2);
  sb.box(shopGreen, 0.55, 3.1, 0.45, -4.25, 1.65, -4.65);
  sb.box(shopGreen, 0.42, 3.1, 0.45, -0.2, 1.65, -4.65);
  sb.box(shopGreen, 0.55, 3.1, 0.45, 4.25, 1.65, -4.65);
  sb.box(shopGreen, 9.2, 0.72, 0.55, 0, 3.18, -4.62);
  sb.box(goldMat, 9.28, 0.08, 0.6, 0, 2.8, -4.62);
  sb.box(shopGreen, 3.6, 0.65, 0.45, -2.2, 0.42, -4.65);
  sb.box(warmWood, 8.4, 0.12, 4.4, 0, 0.14, -7.0);
  sb.box(toon('#EADBC6', {shade: 'soft', emissive: '#9B866B', emissiveIntensity: 0.35}), 8.4, 3.1, 0.15, 0, 1.7, -9.1);
  sb.box(ceilMat, 8.4, 0.12, 4.4, 0, 3.15, -7.0);
  sb.box(whiteMat, 1.75, 0.24, 0.72, -2.15, 0.26, -5.65);
  // sidewalk A-frame chalkboard outside display window
  sb.box(shopGreen, 0.62, 0.85, 0.05, -3.55, 0.54, -3.2, 0.22, -0.14);
  sb.box(shopGreen, 0.62, 0.85, 0.05, -3.55, 0.54, -3.45, 0.22, 0.14);
  for (const wx of [-2.4, 0, 2.4]) {
    sb.box(glassMat, 1.15, 1.45, 0.12, wx, 5.2, -4.58);
    sb.box(shopGreen, 0.36, 1.5, 0.12, wx - 0.76, 5.2, -4.56);
    sb.box(shopGreen, 0.36, 1.5, 0.12, wx + 0.76, 5.2, -4.56);
    sb.box(potMat, 1.2, 0.22, 0.26, wx, 4.38, -4.46);
    sb.add(leafGreen, new THREE.IcosahedronGeometry(0.18, 1), M(wx - 0.28, 4.58, -4.44));
    sb.add(foliageA, new THREE.IcosahedronGeometry(0.17, 1), M(wx + 0.24, 4.58, -4.44));
  }
  sb.box(toon('#E6C9A8', {shade: 'soft'}), 8.4, 7.6, 5.2, -9.2, 3.8, -7.2);
  sb.box(toon('#B84B3E', {shade: 'crisp'}), 5.6, 0.16, 1.85, -8.4, 2.75, -3.75, 0, 0.25);
  sb.cyl(darkMetal, 0.04, 0.04, 0.65, -7.2, 0.45, -2.5, 10);
  sb.cyl(whiteMat, 0.44, 0.44, 0.05, -7.2, 0.78, -2.5, 18);
  sb.box(darkWood, 0.38, 0.05, 0.38, -6.35, 0.46, -2.4);
  sb.box(darkWood, 0.38, 0.42, 0.05, -6.35, 0.68, -2.22);
  sb.box(toon('#D9D3C7', {shade: 'soft'}), 8.4, 7.2, 5.2, 9.2, 3.6, -7.2);
  addPottedPlant(sb, -0.35, 0.14, -4.15, 1.15);
  addPottedPlant(sb, 3.55, 0.14, -4.15, 1.15);
  sb.cyl(darkMetal, 0.06, 0.09, 3.6, 5.4, 1.8, -1.0, 10);
  sb.box(glow('#FFE8B0', 0.8), 0.26, 0.38, 0.26, 5.4, 3.72, -1.0);
  sb.build(sStatic);
  outline(sStatic, 2.4);
  shadows(sStatic, true, true);
  gShop.add(sStatic);

  const winGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(3.5, 2.05),
    toon('#DCEBF7', {shade: 'crisp', transparent: true, opacity: 0.22, streaks: 0.45}),
  );
  winGlass.position.set(-2.22, 1.76, -4.6);
  winGlass.userData.noOutline = true;
  gShop.add(winGlass);

  // compact centered VELO ATELIER fascia so every letter stays cleanly inside the 9:16 frame!
  const shopSign = signPanel(
    6.4,
    0.58,
    (ctx, W, H) => {
      ctx.fillStyle = '#234A42';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#FFD23F';
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, W - 16, H - 16);
      ctx.fillStyle = '#FFD23F';
      ctx.font = `900 46px "${FONTS.tape}"`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('VELO ATELIER  •  PRO BIKES', W / 2, H / 2 + 2);
    },
    {W: 768, H: 72, emissive: 0.18},
  );
  shopSign.mesh.position.set(0, 3.18, -4.32);
  gShop.add(shopSign.mesh);

  const cafeSign = signPanel(
    4.6,
    0.52,
    (ctx, W, H) => {
      ctx.fillStyle = '#B84B3E';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#FAF8F3';
      ctx.font = `900 48px "${FONTS.tape}"`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('CAFE  •  BAKERY', W / 2, H / 2 + 2);
    },
    {W: 512, H: 64, emissive: 0.14},
  );
  cafeSign.mesh.position.set(-8.4, 3.22, -4.55);
  gShop.add(cafeSign.mesh);

  const dispBike1 = bikeRoad('#D9434F', {line: 2.2, shadow: false});
  dispBike1.group.position.set(-2.2, 0.39, -5.65);
  dispBike1.group.rotation.y = Math.PI / 2 - 0.18;
  gShop.add(dispBike1.group);
  const dispBike2 = bikeRoad('#F4F1EA', {line: 2.0, shadow: false});
  dispBike2.group.position.set(-1.6, 0.18, -7.2);
  dispBike2.group.rotation.y = Math.PI / 2 + 0.25;
  gShop.add(dispBike2.group);
  const shopParked = car('hatch', '#3B7A8C', {line: 2.2});
  shopParked.group.position.set(-8.8, 0, 1.4);
  shopParked.group.rotation.y = Math.PI / 2;
  gShop.add(shopParked.group);
  const shopMover = car('sedan', '#F4F1EA', {line: 2.2});
  gShop.add(shopMover.group);
  const shopTree = tree(b, 5.8, 444, 'broad');
  shopTree.position.set(7.6, 0, -1.2);
  gShop.add(shopTree);

  // ================================================================ 4. PERFORMANCE LAB & DIAGRAM WALL (240, 0)
  const gLab = groups.lab;
  const lStatic = new THREE.Group();
  const lb = new Batch();
  // Warm textured honey-oak plank floor resting cleanly at y = 0.02 (world.ground sunk to -2 indoors!)
  const labFloorTex = oakPlankTex('#D8B589', '#B99265');
  labFloorTex.repeat.set(4, 4);
  const labFloor = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 11.2), toon('#ffffff', {map: labFloorTex, shade: 'soft', rim: 0}));
  labFloor.rotation.x = -Math.PI / 2;
  labFloor.position.set(0, 0.02, 0.5);
  labFloor.receiveShadow = true;
  labFloor.userData.noOutline = true;
  gLab.add(labFloor);

  // baseboard moulding + studio walls + ceiling
  lb.box(creamWall, 12.2, 4.2, 0.18, 0, 2.1, -4.4);
  lb.box(navy, 12.0, 0.14, 0.05, 0, 0.09, -4.29);
  lb.box(creamWall, 0.18, 4.2, 11, 5.8, 2.1, 0.5);
  lb.box(creamWall, 0.18, 1.15, 11, -5.8, 0.58, 0.5);
  lb.box(creamWall, 0.18, 0.9, 11, -5.8, 3.75, 0.5);
  lb.box(creamWall, 0.18, 2.2, 2.6, -5.8, 2.2, -3.1);
  lb.box(ceilMat, 12.2, 0.14, 11, 0, 4.2, 0.5);
  // framed whiteboard border on back wall
  lb.box(navy, 3.16, 1.9, 0.08, 0, 1.62, -4.28);
  lb.box(chrome, 3.2, 0.07, 0.18, 0, 0.68, -4.2);
  // trophy cabinet on right (nearly empty in 2003)
  lb.box(darkWood, 1.35, 2.15, 0.55, 3.4, 1.08, -3.95);
  lb.box(warmWood, 1.15, 0.05, 0.42, 3.4, 0.72, -3.92);
  lb.box(warmWood, 1.15, 0.05, 0.42, 3.4, 1.35, -3.92);
  lb.cyl(goldMat, 0.08, 0.05, 0.22, 3.25, 1.49, -3.9, 14);
  // strategy worktable + mug + notebook
  lb.box(warmWood, 1.8, 0.06, 0.9, -2.5, 0.56, -1.6);
  for (const sx of [-0.78, 0.78]) for (const sz of [-0.36, 0.36]) lb.cyl(darkMetal, 0.03, 0.03, 0.55, -2.5 + sx, 0.28, -1.6 + sz, 8);
  lb.cyl(whiteMat, 0.055, 0.05, 0.11, -2.1, 0.64, -1.45, 12);
  lb.box(navy, 0.28, 0.03, 0.22, -2.7, 0.61, -1.55, 0.18);
  // hanging spare wheel on left wall + plants
  lb.add(darkMetal, new THREE.TorusGeometry(0.28, 0.025, 10, 28), M(-2.4, 2.2, -4.22));
  addPottedPlant(lb, -3.6, 0.02, -3.7, 1.4);
  addPottedPlant(lb, 2.25, 0.02, -3.85, 1.05);
  lb.build(lStatic);
  outline(lStatic, 2.4);
  shadows(lStatic, true, true);
  gLab.add(lStatic);

  // Giant MARGINAL GAINS +1% whiteboard diagram with crisp unobstructed text!
  const boardArt = signPanel(
    2.98,
    1.74,
    (ctx, W, H) => {
      ctx.fillStyle = '#FAF8F3';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(30,44,77,0.08)';
      ctx.lineWidth = 2;
      for (let x = 0; x < W; x += 36) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = 0; y < H; y += 36) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      ctx.fillStyle = '#1E2C4D';
      ctx.font = `900 42px "${FONTS.tape}"`;
      ctx.fillText('MARGINAL GAINS  •  +1% EVERYWHERE', 34, 54);
      // clean schematic bicycle
      ctx.strokeStyle = '#1E2C4D';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(260, 275, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(465, 275, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(260, 275);
      ctx.lineTo(360, 275);
      ctx.lineTo(445, 192);
      ctx.lineTo(306, 192);
      ctx.closePath();
      ctx.moveTo(360, 275);
      ctx.lineTo(300, 166);
      ctx.moveTo(465, 275);
      ctx.lineTo(436, 166);
      ctx.lineTo(476, 166);
      ctx.stroke();
      // 5 callout pills cleanly inset so outer LEDs sit BESIDE them with zero text overlap!
      const labels: [number, number, string][] = [
        [152, 132, '+1% SEAT'],
        [566, 132, '+1% GEL'],
        [572, 246, '+1% TIRES'],
        [152, 360, '+1% PILLOW'],
        [566, 360, '+1% TRUCK'],
      ];
      ctx.font = `800 28px "${FONTS.tape}"`;
      for (const [lx, ly, txt] of labels) {
        ctx.fillStyle = '#FFD23F';
        ctx.fillRect(lx - 74, ly - 22, 148, 42);
        ctx.strokeStyle = '#1E2C4D';
        ctx.lineWidth = 4;
        ctx.strokeRect(lx - 74, ly - 22, 148, 42);
        ctx.fillStyle = '#1E2C4D';
        ctx.textAlign = 'center';
        ctx.fillText(txt, lx, ly + 8);
      }
    },
    {W: 720, H: 420, emissive: 0.28},
  );
  boardArt.mesh.position.set(0, 1.62, -4.22);
  gLab.add(boardArt.mesh);

  // 5 interactive 3D glowing +1% pins positioned BESIDE each callout pill (never over text!)
  const labNodes: THREE.Mesh[] = [];
  const nodeCoords: [number, number][] = [[-1.3, 1.94], [1.3, 1.94], [1.32, 1.48], [-1.3, 1.02], [1.3, 1.02]];
  for (const [nx, ny] of nodeCoords) {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.052, 0.04, 18),
      toon('#FFD23F', {shade: 'crisp', emissive: '#FFD23F', emissiveIntensity: 0, cache: false}),
    );
    m.rotation.x = Math.PI / 2;
    m.position.set(nx, ny, -4.19);
    outline(m, 1.8);
    gLab.add(m);
    labNodes.push(m);
  }
  const setLabNodes = (count: number, s: number) => {
    labNodes.forEach((m, i) => {
      const on = i < count;
      const mat = m.material as THREE.MeshToonMaterial;
      mat.emissiveIntensity = on ? 1.15 + 0.25 * Math.sin(s * 6 - i) : 0;
      m.scale.setScalar(on ? 1.12 : 0.72);
    });
  };
  const labBike = bikeRoad('#1E2C4D', {line: 2.1});
  labBike.group.position.set(-2.45, 0.03, -3.45);
  labBike.group.rotation.y = Math.PI / 2 - 0.35;
  gLab.add(labBike.group);
  const labTree = tree(b, 6.2, 555, 'broad');
  labTree.position.set(-9.6, 0, -2.2);
  gLab.add(labTree);

  // ================================================================ 5. HOTEL ROOM (360, 0)
  const gHotel = groups.hotel;
  const hStatic = new THREE.Group();
  const hb = new Batch();
  const sageWall = toon('#D9DFD4', {shade: 'soft', rim: 0.2});
  const duvetMat = toon('#FAF8F3', {shade: 'soft', rim: 0.4});
  // Warm parquet wood floor + woven bedroom rug!
  const hFloorTex = oakPlankTex('#CC9E6B', '#A87D4E');
  hFloorTex.repeat.set(4, 4);
  const hFloor = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 8.6), toon('#ffffff', {map: hFloorTex, shade: 'soft', rim: 0}));
  hFloor.rotation.x = -Math.PI / 2;
  hFloor.position.set(0, 0.02, 0.2);
  hFloor.receiveShadow = true;
  hFloor.userData.noOutline = true;
  gHotel.add(hFloor);
  // woven cream-and-navy area rug in front of bed
  hb.box(toon('#EFE8D8', {shade: 'soft', rim: 0.1}), 2.6, 0.025, 1.55, -0.7, 0.03, -0.45);
  hb.box(navy, 2.7, 0.02, 1.65, -0.7, 0.024, -0.45);

  hb.box(ceilMat, 8.4, 0.14, 8.2, 0, 3.2, 0.2);
  hb.box(creamWall, 5.2, 3.2, 0.18, -1.4, 1.6, -3.4);
  hb.box(creamWall, 1.5, 3.2, 0.18, 3.4, 1.6, -3.4);
  hb.box(creamWall, 1.5, 0.8, 0.18, 1.95, 2.8, -3.4);
  hb.box(sageWall, 5.2, 0.95, 0.22, -1.4, 0.48, -3.38);
  // lit hotel corridor behind doorway (never a solid wall!)
  hb.box(toon('#7D3846', {shade: 'soft'}), 3.2, 0.04, 3.6, 2.0, 0.03, -5.2);
  hb.box(toon('#EFE5D4', {shade: 'soft', emissive: '#A89476', emissiveIntensity: 0.42}), 3.4, 3.2, 0.16, 2.0, 1.6, -6.9);
  hb.box(toon('#EFE5D4', {shade: 'soft', emissive: '#8E7D65', emissiveIntensity: 0.3}), 0.16, 3.2, 3.6, 0.4, 1.6, -5.2);
  hb.box(toon('#EFE5D4', {shade: 'soft', emissive: '#8E7D65', emissiveIntensity: 0.3}), 0.16, 3.2, 3.6, 3.6, 1.6, -5.2);
  hb.box(creamWall, 0.18, 3.2, 8.2, 4.0, 1.6, 0.2);
  hb.box(creamWall, 0.18, 0.95, 8.2, -4.0, 0.48, 0.2);
  hb.box(creamWall, 0.18, 0.65, 8.2, -4.0, 2.88, 0.2);
  hb.box(creamWall, 0.18, 1.8, 2.2, -4.0, 1.8, -2.5);
  hb.box(creamWall, 0.18, 1.8, 2.6, -4.0, 1.8, 2.5);
  hb.box(toon('#F6EFE2', {shade: 'soft', rim: 0.6}), 0.12, 2.35, 0.55, -3.86, 1.75, -1.2);
  hb.box(toon('#F6EFE2', {shade: 'soft', rim: 0.6}), 0.12, 2.35, 0.55, -3.86, 1.75, 0.95);
  hb.box(darkWood, 2.25, 1.15, 0.12, -1.15, 0.58, -3.22);
  hb.box(darkWood, 2.2, 0.24, 2.15, -1.15, 0.14, -2.12);
  hb.box(duvetMat, 2.12, 0.24, 2.08, -1.15, 0.38, -2.1);
  hb.box(navy, 2.15, 0.05, 0.56, -1.15, 0.51, -1.35);
  hb.box(goldMat, 2.16, 0.055, 0.08, -1.15, 0.515, -1.62);
  for (const nx of [-2.68, 0.38]) {
    hb.box(darkWood, 0.56, 0.48, 0.48, nx, 0.24, -2.95);
    hb.cyl(chrome, 0.06, 0.08, 0.18, nx, 0.57, -2.95, 12);
    hb.cyl(toon('#FFF0CC', {shade: 'soft', emissive: '#FFD68A', emissiveIntensity: 0.7}), 0.12, 0.18, 0.22, nx, 0.74, -2.95, 14);
  }
  addPottedPlant(hb, -3.45, 0.02, -2.6, 1.15);
  hb.build(hStatic);
  outline(hStatic, 2.4);
  shadows(hStatic, true, true);
  gHotel.add(hStatic);

  const hArt = signPanel(
    1.15,
    0.72,
    (ctx, W, H) => {
      ctx.fillStyle = '#FFE2B4';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#5678A8';
      ctx.beginPath();
      ctx.moveTo(0, H);
      ctx.lineTo(W * 0.35, H * 0.32);
      ctx.lineTo(W * 0.65, H * 0.66);
      ctx.lineTo(W * 0.85, H * 0.25);
      ctx.lineTo(W, H * 0.58);
      ctx.lineTo(W, H);
      ctx.fill();
      ctx.strokeStyle = '#6B4A34';
      ctx.lineWidth = 18;
      ctx.strokeRect(0, 0, W, H);
    },
    {W: 320, H: 200},
  );
  hArt.mesh.position.set(-1.15, 1.85, -3.28);
  gHotel.add(hArt.mesh);

  const roomSign = signPanel(
    0.46,
    0.24,
    (ctx, W, H) => {
      ctx.fillStyle = '#1E2C4D';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#FFD23F';
      ctx.font = `900 44px "${FONTS.tape}"`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ROOM 204', W / 2, H / 2 + 2);
    },
    {W: 256, H: 128, emissive: 0.15},
  );
  roomSign.mesh.position.set(0.98, 1.65, -3.29);
  gHotel.add(roomSign.mesh);

  const testPillow1 = hotelPillow({fabric: '#F5EFE4', trim: '#C8553D', tag: '#C8553D'});
  testPillow1.position.set(-1.75, 0.5, -2.75);
  testPillow1.rotation.y = 0.15;
  const testPillow2 = hotelPillow({fabric: '#EEF3F7', trim: '#3B7A8C', tag: '#3B7A8C'});
  testPillow2.position.set(-1.72, 0.65, -2.73);
  testPillow2.rotation.y = -0.1;
  const heroPillow = hotelPillow({fabric: '#FAF9F5', trim: '#1E2C4D', tag: accent, line: 2.5});
  heroPillow.position.set(-0.78, 0.51, -2.55);
  gHotel.add(testPillow1, testPillow2, heroPillow);

  const bagRoll = luggage('roller', '#1E2C4D');
  bagRoll.position.set(1.1, 0.02, -1.7);
  bagRoll.rotation.y = -0.4;
  const bagDuf = luggage('duffel', '#D9434F');
  bagDuf.position.set(0.35, 0.02, -1.15);
  bagDuf.rotation.y = 0.55;
  gHotel.add(bagRoll, bagDuf);
  const hTree = tree(b, 6.2, 666, 'broad');
  hTree.position.set(-7.8, 0, -0.4);
  gHotel.add(hTree);

  // ================================================================ 6. WASH STATION (480, 0)
  const gWash = groups.wash;
  const wStatic = new THREE.Group();
  const wb = new Batch();
  // Clean bright ceramic checker-tile floor (world.ground sunk to -2 so zero green bleed!)
  const wFloorTex = tileFloorTex('#E8EFF1', '#D5E0E4');
  wFloorTex.repeat.set(6, 5);
  const wFloor = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 8.0), toon('#ffffff', {map: wFloorTex, shade: 'soft', rim: 0}));
  wFloor.rotation.x = -Math.PI / 2;
  wFloor.position.set(0, 0.02, 0.3);
  wFloor.receiveShadow = true;
  wFloor.userData.noOutline = true;
  gWash.add(wFloor);

  const tileWall = signPanel(
    7.8,
    3.2,
    (ctx, W, H) => {
      ctx.fillStyle = '#EAF1F2';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#C5D4D8';
      ctx.lineWidth = 3;
      for (let y = 0; y < H; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
        const off = ((y / 32) % 2) * 32;
        for (let x = off; x < W; x += 64) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + 32);
          ctx.stroke();
        }
      }
    },
    {W: 768, H: 320},
  );
  tileWall.mesh.position.set(0, 1.6, -3.05);
  gWash.add(tileWall.mesh);

  wb.box(ceilMat, 8.2, 0.14, 7.6, 0, 3.2, 0.3);
  wb.box(toon('#DCE6E8', {shade: 'soft'}), 0.18, 3.2, 7.6, 3.9, 1.6, 0.3);
  wb.box(toon('#DCE6E8', {shade: 'soft'}), 0.18, 3.2, 2.2, -3.9, 1.6, -2.0);
  wb.box(toon('#DCE6E8', {shade: 'soft'}), 0.18, 3.2, 2.8, -3.9, 1.6, 2.3);
  wb.box(toon('#DCE6E8', {shade: 'soft'}), 0.18, 0.85, 2.0, -3.9, 2.78, 0.0);
  wb.box(toon('#E8E4DC', {shade: 'soft', emissive: '#948C7E', emissiveIntensity: 0.38}), 0.16, 3.2, 5.0, -6.2, 1.6, 0.0);
  wb.box(navy, 0.55, 1.85, 0.55, -5.8, 0.94, -0.8);
  wb.box(navy, 0.55, 1.85, 0.55, -5.8, 0.94, -0.15);

  wb.box(navy, 3.4, 0.62, 0.78, 0, 0.33, -2.65);
  wb.box(whiteMat, 3.5, 0.08, 0.86, 0, 0.67, -2.64);
  for (const sx of [-0.82, 0.82]) {
    wb.box(toon('#B9D6E2', {shade: 'crisp'}), 0.68, 0.04, 0.44, sx, 0.715, -2.62);
    wb.cyl(chrome, 0.024, 0.028, 0.24, sx, 0.83, -2.92, 10);
    wb.box(chrome, 0.036, 0.036, 0.18, sx, 0.94, -2.84);
    wb.cyl(toon('#5CC6EC', {shade: 'crisp', rim: 0.8}), 0.055, 0.06, 0.16, sx + 0.46, 0.79, -2.84, 12);
    wb.cyl(whiteMat, 0.018, 0.018, 0.07, sx + 0.46, 0.9, -2.84, 8);
  }
  wb.box(navy, 2.45, 1.1, 0.06, -0.15, 1.64, -3.02);
  wb.box(toon('#C6E2F0', {shade: 'crisp', streaks: 0.55, rim: 0.2}), 2.3, 0.96, 0.05, -0.15, 1.64, -2.99);
  addPottedPlant(wb, -1.95, 0.02, -2.62, 1.0);
  wb.build(wStatic);
  outline(wStatic, 2.3);
  shadows(wStatic, true, true);
  gWash.add(wStatic);

  // HAND HYGIENE poster pulled slightly inward so all 4 steps sit cleanly inside 9:16 frame!
  const hygPoster = signPanel(
    0.88,
    1.15,
    (ctx, W, H) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#2B8E94';
      ctx.fillRect(0, 0, W, 88);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 40px "${FONTS.tape}"`;
      ctx.textAlign = 'center';
      ctx.fillText('HAND HYGIENE', W / 2, 56);
      ctx.fillStyle = '#1E2C4D';
      ctx.font = `800 32px "${FONTS.tape}"`;
      ctx.fillText('20 SEC  •  FEWER COLDS', W / 2, 134);
      for (let i = 0; i < 4; i++) {
        const cx = i % 2 === 0 ? 96 : 224;
        const cy = i < 2 ? 225 : 345;
        ctx.fillStyle = '#DDF3F5';
        ctx.beginPath();
        ctx.arc(cx, cy, 44, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#2B8E94';
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.fillStyle = '#1E2C4D';
        ctx.font = `900 36px "${FONTS.tape}"`;
        ctx.fillText(String(i + 1), cx, cy + 12);
      }
    },
    {W: 320, H: 420, emissive: 0.2},
  );
  hygPoster.mesh.position.set(1.68, 1.64, -2.99);
  gWash.add(hygPoster.mesh);

  const bubbleMat = toon('#E0F7FF', {shade: 'crisp', transparent: true, opacity: 0.82, rim: 1.0, highlight: 0.5});
  const bubbles: {m: THREE.Mesh; x0: number; z0: number; ph: number; r: number}[] = [];
  const rBub = prng(409);
  for (let i = 0; i < 20; i++) {
    const rad = 0.028 + rBub() * 0.042;
    const m = new THREE.Mesh(new THREE.SphereGeometry(rad, 12, 10), bubbleMat);
    m.userData.noOutline = true;
    m.visible = false;
    gWash.add(m);
    bubbles.push({m, x0: (rBub() - 0.5) * 1.9, z0: -2.55 + (rBub() - 0.5) * 0.45, ph: rBub() * 1.4, r: rad});
  }
  const setBubbles = (t0: number, s: number) => {
    const dt = s - t0;
    for (const bp of bubbles) {
      const a = dt - bp.ph * 0.35;
      bp.m.visible = a > 0;
      if (a <= 0) continue;
      const cycle = (a * 0.62) % 1;
      bp.m.position.set(bp.x0 + Math.sin(a * 3.2 + bp.ph) * 0.08, 0.84 + cycle * 1.25, bp.z0);
      const sc = Math.sin(cycle * Math.PI);
      bp.m.scale.setScalar(Math.max(0.01, sc));
    }
  };

  // ================================================================ 7. 3D COMPOUNDING CHART PLINTH (600, 0)
  const gChart = groups.chart;
  const cStatic = new THREE.Group();
  const cb = new Batch();
  const cPadTex = cobbleTex('#C4C0B6', '#ABA69B', false);
  cPadTex.repeat.set(5, 5);
  const cPad = new THREE.Mesh(new THREE.CircleGeometry(14.5, 40), toon('#ffffff', {map: cPadTex, shade: 'soft', rim: 0}));
  cPad.rotation.x = -Math.PI / 2;
  cPad.position.y = 0.025;
  cPad.receiveShadow = true;
  cPad.userData.noOutline = true;
  gChart.add(cPad);

  cb.box(navy, 6.8, 0.38, 2.8, 0, 0.19, 0);
  cb.box(warmWood, 6.5, 0.08, 2.5, 0, 0.41, 0);
  cb.box(goldMat, 6.86, 0.07, 2.86, 0, 0.06, 0);
  cb.box(whiteMat, 14, 0.95, 0.25, 0, 0.48, -5.8);
  cb.box(goldMat, 14.05, 0.12, 0.28, 0, 0.98, -5.8);
  cb.build(cStatic);
  outline(cStatic, 2.5);
  shadows(cStatic, true, true);
  gChart.add(cStatic);

  const axisSign = signPanel(
    6.4,
    0.34,
    (ctx, W, H) => {
      ctx.fillStyle = '#1E2C4D';
      ctx.fillRect(0, 0, W, H);
      ctx.font = `800 36px "${FONTS.tape}"`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const [f, t] of [[0.12, '1996'], [0.38, '2000'], [0.54, '2003'], [0.76, '2008'], [0.92, '2012']] as [number, string][]) {
        ctx.fillStyle = t === '2003' || t === '2008' || t === '2012' ? '#FFD23F' : '#CBD3E0';
        ctx.fillText(t, f * W, H / 2 + 1);
      }
    },
    {W: 768, H: 48, emissive: 0.2},
  );
  axisSign.mesh.position.set(0, 0.22, 1.42);
  gChart.add(axisSign.mesh);

  const BASE_H = [0.26, 0.28, 0.25, 0.29, 0.3, 0.42, 0.62, 0.92, 1.34, 1.88, 2.55, 3.35];
  const chartBars: {m: THREE.Mesh; maxH: number; x: number; isRise: boolean}[] = [];
  for (let i = 0; i < BASE_H.length; i++) {
    const x = -2.75 + i * 0.5;
    const isRise = i >= 5;
    const mat = toon(isRise ? (i >= 9 ? '#FFD23F' : '#7CF0A6') : '#667085', {shade: 'crisp', rim: 0.85, highlight: 0.22});
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1, 0.72), mat);
    outline(m, 2.2);
    shadows(m, true, true);
    m.position.set(x, 0.45, 0);
    gChart.add(m);
    chartBars.push({m, maxH: BASE_H[i], x, isRise});
  }
  const curvePts: THREE.Vector3[] = BASE_H.map((h, i) => V(-2.75 + i * 0.5, 0.55 + h, 0.44));
  const curveLine = new THREE.CatmullRomCurve3(curvePts);
  const ribbonMesh = new THREE.Mesh(
    new THREE.TubeGeometry(curveLine, 48, 0.055, 10, false),
    toon('#FFD23F', {shade: 'crisp', emissive: '#FFD23F', emissiveIntensity: 0.65}),
  );
  outline(ribbonMesh, 1.8);
  gChart.add(ribbonMesh);

  const setCurve = (u: number, s: number) => {
    chartBars.forEach((cbItem, i) => {
      const h = cbItem.isRise
        ? 0.3 + (cbItem.maxH - 0.3) * Math.min(1, Math.max(0, u * 1.45 - (i - 5) * 0.09))
        : cbItem.maxH;
      const bounce = cbItem.isRise && u > 0.1 ? 1 + 0.025 * Math.sin(s * 5 - i * 0.6) : 1;
      const hh = Math.max(0.18, h * bounce);
      cbItem.m.scale.set(1, hh, 1);
      cbItem.m.position.y = 0.45 + hh / 2;
    });
    ribbonMesh.visible = u > 0.15;
    ribbonMesh.scale.set(1, Math.min(1, Math.max(0.05, (u - 0.15) / 0.85)), 1);
  };
  const chBike = bikeRoad('#1E2C4D', {line: 2.0});
  chBike.group.position.set(-4.1, 0.025, 1.2);
  chBike.group.rotation.y = 0.5;
  gChart.add(chBike.group);
  for (const [tx, tz, h] of [[-7.2, -9.5, 6.2], [-2.5, -11.5, 7.0], [3.6, -10.8, 6.6], [8.2, -8.8, 5.8]]) {
    const tr = tree(b, h, 800 + Math.abs(Math.round(tx * 10)), 'broad');
    tr.position.set(tx, 0, tz);
    gChart.add(tr);
  }

  // ================================================================ 8. BANKED WOODEN VELODROME (720, 0)
  const gVelo = groups.velo;
  const vStatic = new THREE.Group();
  const vb = new Batch();
  const VELO_R_IN = 15.5;
  const VELO_W = 6.2;
  const VELO_BANK = (32 * Math.PI) / 180;

  const trackTex = canvasTexture(512, 256, ctx => {
    ctx.fillStyle = '#E5B87B';
    ctx.fillRect(0, 0, 512, 256);
    for (let y = 0; y < 256; y += 8) {
      ctx.fillStyle = y % 16 === 0 ? 'rgba(130,80,32,0.12)' : 'rgba(255,235,195,0.12)';
      ctx.fillRect(0, y, 512, 4);
    }
    ctx.fillStyle = '#4A8BC2';
    ctx.fillRect(0, 0, 512, 34);
    ctx.fillStyle = '#1E1A2B';
    ctx.fillRect(0, 48, 512, 8);
    ctx.fillStyle = '#D93B4E';
    ctx.fillRect(0, 88, 512, 8);
    ctx.fillStyle = '#2E6CB8';
    ctx.fillRect(0, 152, 512, 8);
  });
  trackTex.tex.wrapS = THREE.RepeatWrapping;
  trackTex.tex.repeat.set(16, 1);

  const SEGS = 64;
  const a0 = -Math.PI * 0.65;
  const a1 = Math.PI * 0.65;
  const tPos: number[] = [];
  const tUv: number[] = [];
  const tIdx: number[] = [];
  for (let i = 0; i <= SEGS; i++) {
    const u = i / SEGS;
    const th = a0 + (a1 - a0) * u;
    const cs = Math.cos(th);
    const sn = Math.sin(th);
    const r0 = VELO_R_IN;
    const r1 = VELO_R_IN + VELO_W * Math.cos(VELO_BANK);
    const y1 = VELO_W * Math.sin(VELO_BANK);
    tPos.push(cs * r0, 0.04, sn * r0, cs * r1, 0.04 + y1, sn * r1);
    tUv.push(u, 0, u, 1);
    if (i < SEGS) {
      const k = i * 2;
      tIdx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
  const tGeo = new THREE.BufferGeometry();
  tGeo.setAttribute('position', new THREE.Float32BufferAttribute(tPos, 3));
  tGeo.setAttribute('uv', new THREE.Float32BufferAttribute(tUv, 2));
  tGeo.setIndex(tIdx);
  tGeo.computeVertexNormals();
  const trackMesh = new THREE.Mesh(tGeo, toon('#ffffff', {map: trackTex.tex, shade: 'soft', rim: 0.25, side: THREE.DoubleSide}));
  trackMesh.receiveShadow = true;
  trackMesh.userData.noOutline = true;
  gVelo.add(trackMesh);

  const infield = new THREE.Mesh(new THREE.CircleGeometry(VELO_R_IN + 0.6, 56), toon('#4E6787', {shade: 'soft', rim: 0}));
  infield.rotation.x = -Math.PI / 2;
  infield.position.y = 0.02;
  infield.receiveShadow = true;
  infield.userData.noOutline = true;
  gVelo.add(infield);

  // seamless continuous tiered arena bowl (overlapped chord widths 4.1 m -> ZERO gaps between sectors!)
  const rOut = VELO_R_IN + VELO_W * Math.cos(VELO_BANK);
  const yOut = VELO_W * Math.sin(VELO_BANK);
  const standColors = [navy, toon('#2B4B7C', {shade: 'crisp'}), toon('#385B94', {shade: 'crisp'})];
  for (let i = 0; i < 28; i++) {
    const th = a0 + ((a1 - a0) * (i + 0.5)) / 28;
    const yaw = -th;
    vb.box(navy, 0.28, 1.0, 3.6, Math.cos(th) * (rOut + 0.2), yOut + 0.5, Math.sin(th) * (rOut + 0.2), yaw);
    vb.box(goldMat, 0.32, 0.16, 3.6, Math.cos(th) * (rOut + 0.2), yOut + 1.02, Math.sin(th) * (rOut + 0.2), yaw);
    for (let tier = 0; tier < 3; tier++) {
      const rt = rOut + 1.45 + tier * 1.42;
      const yt = yOut + 0.92 + tier * 0.92;
      vb.box(standColors[tier], 1.48, 0.96, 4.1, Math.cos(th) * rt, yt, Math.sin(th) * rt, yaw);
    }
    if (i % 4 === 0) {
      const rc = rOut + 5.7;
      vb.box(whiteMat, 0.48, 9.5, 0.48, Math.cos(th) * rc, yOut + 5.4, Math.sin(th) * rc, yaw);
      vb.box(whiteMat, 14.5, 0.58, 0.48, Math.cos(th) * (rc - 6.6), yOut + 9.6, Math.sin(th) * (rc - 6.6), yaw, 0, -0.14);
    }
  }
  vb.build(vStatic);
  outline(vStatic, 2.2);
  shadows(vStatic, true, true);
  gVelo.add(vStatic);

  const vBanner = signPanel(
    11.2,
    1.32,
    (ctx, W, H) => {
      ctx.fillStyle = '#1E2C4D';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#FFD23F';
      ctx.fillRect(0, 0, W, 14);
      ctx.fillRect(0, H - 14, W, 14);
      ctx.font = `900 72px "${FONTS.tape}"`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('2008 VELODROME  •  TRACK FINALS', W / 2, H / 2 + 2);
    },
    {W: 960, H: 112, emissive: 0.35},
  );
  vBanner.mesh.position.set(17.8, yOut + 5.2, -16.8);
  vBanner.mesh.rotation.y = -Math.PI * 0.25;
  gVelo.add(vBanner.mesh);

  const trackPoint = (theta: number, lane: number) => {
    const w = 1.2 + lane * 3.8;
    const r = VELO_R_IN + w * Math.cos(VELO_BANK);
    const y = 0.06 + w * Math.sin(VELO_BANK);
    const pos = V(REGIONS.velo.x + Math.cos(theta) * r, y, REGIONS.velo.z + Math.sin(theta) * r);
    return {pos, yaw: -theta, bank: VELO_BANK * 0.72};
  };

  // ================================================================ 9. PARISIAN BOULEVARD — CHAMPS-ELYSEES (840, 0)
  const gParis = groups.paris;
  const pStatic = new THREE.Group();
  const pb = new Batch();
  const pCob = cobbleTex('#868590', '#6B6A76', true);
  pCob.repeat.set(2, 24);
  const pRoad = new THREE.Mesh(new THREE.PlaneGeometry(16, 175), toon('#ffffff', {map: pCob, shade: 'soft', rim: 0}));
  pRoad.rotation.x = -Math.PI / 2;
  pRoad.position.set(0, 0.025, -62);
  pRoad.receiveShadow = true;
  pRoad.userData.noOutline = true;
  gParis.add(pRoad);

  const stoneMat = toon('#DFD5C3', {shade: 'soft', rim: 0.4});
  const corniceMat = toon('#C8BFA8', {shade: 'soft', rim: 0.4});
  const mansardMat = toon('#4B5266', {shade: 'crisp', rim: 0.4});
  for (const s of [-1, 1]) {
    // granite kerb + wide limestone Champs-Elysees promenade
    pb.box(kerbMat, 0.36, 0.18, 175, s * 8.05, 0.09, -62);
    pb.box(stoneMat, 9.5, 0.16, 175, s * 12.8, 0.08, -62);
    for (let bz = -105; bz <= 20; bz += 3.2) {
      pb.box(navy, 0.14, 0.94, 3.05, s * 7.82, 0.49, bz);
      pb.box(goldMat, 0.16, 0.18, 3.05, s * 7.82, 0.89, bz);
    }
    // Haussmann facades with wrought-iron balconies, cornices & mansard roofs
    for (let bz = -115; bz <= 10; bz += 16) {
      pb.box(stoneMat, 8.0, 12.5, 15.2, s * 19.6, 6.25, bz);
      pb.box(mansardMat, 7.2, 2.8, 15.0, s * 19.8, 13.8, bz);
      pb.box(corniceMat, 8.4, 0.38, 15.4, s * 19.6, 12.4, bz);
      pb.box(corniceMat, 8.3, 0.22, 15.3, s * 19.6, 3.4, bz);
      // continuous dark wrought-iron balcony rails on 2nd & 4th floors
      for (const by of [6.4, 9.6]) pb.box(darkMetal, 0.42, 0.45, 14.8, s * 15.45, by, bz);
    }
    // ornate Parisian streetlamps + gold avenue flags every 12 m
    for (let lz = -108; lz <= 12; lz += 12) {
      pb.cyl(darkMetal, 0.08, 0.14, 4.65, s * 8.6, 2.32, lz, 10);
      pb.box(darkMetal, 0.88, 0.08, 0.08, s * 8.2, 4.48, lz);
      pb.box(goldMat, 0.04, 0.95, 0.42, s * 8.6, 3.35, lz + 0.28);
    }
  }
  // overhead PARIS finish gantry at local z = -22
  pb.box(goldMat, 0.55, 6.0, 0.55, -8.1, 3.0, -22);
  pb.box(goldMat, 0.55, 6.0, 0.55, 8.1, 3.0, -22);
  pb.box(navy, 16.8, 1.35, 0.62, 0, 5.45, -22);
  pb.box(goldMat, 16.9, 0.18, 0.68, 0, 4.72, -22);
  pb.box(goldMat, 16.9, 0.18, 0.68, 0, 6.18, -22);

  // Monumental stone Triumphal Arch with sculpted keystone, relief panels & open central vault!
  const archZ = -126;
  pb.box(stoneMat, 6.6, 15.6, 7.6, -7.8, 7.8, archZ);
  pb.box(stoneMat, 6.6, 15.6, 7.6, 7.8, 7.8, archZ);
  pb.box(corniceMat, 7.1, 0.7, 8.1, -7.8, 9.6, archZ); // pier impost bands
  pb.box(corniceMat, 7.1, 0.7, 8.1, 7.8, 9.6, archZ);
  pb.box(stoneMat, 22.4, 8.2, 7.8, 0, 19.2, archZ);
  pb.box(corniceMat, 23.6, 0.95, 8.5, 0, 15.4, archZ);
  pb.box(corniceMat, 23.4, 1.15, 8.3, 0, 23.4, archZ);
  // arched corner spandrels softening the top of the vault opening
  pb.box(stoneMat, 2.2, 2.2, 7.4, -3.9, 14.3, archZ, 0, 0, 0.78);
  pb.box(stoneMat, 2.2, 2.2, 7.4, 3.9, 14.3, archZ, 0, 0, 0.78);
  pb.build(pStatic);
  outline(pStatic, 2.4);
  shadows(pStatic, true, true);
  gParis.add(pStatic);

  const pChk = chk.mesh.clone();
  pChk.scale.set(1.9, 1, 1);
  pChk.position.set(0, 0.038, -22);
  gParis.add(pChk);
  // Centered compact lettering so PARIS • CHAMPS-ÉLYSÉES fits cleanly inside the 9:16 portrait crop!
  const parisBanner = signPanel(
    15.8,
    1.15,
    (ctx, W, H) => {
      ctx.fillStyle = '#1E2C4D';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#FFD23F';
      ctx.font = `900 72px "${FONTS.tape}"`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('PARIS  •  CHAMPS-ÉLYSÉES', W / 2, H / 2 + 2);
    },
    {W: 1024, H: 96, emissive: 0.28},
  );
  parisBanner.mesh.position.set(0, 5.45, -21.65);
  gParis.add(parisBanner.mesh);

  const lampGlobeMat = toon('#FFF3D6', {shade: 'crisp', emissive: '#FFCC78', emissiveIntensity: 0.2, cache: false});
  const winGlowMat = toon('#FFE09A', {shade: 'soft', emissive: '#FFBE62', emissiveIntensity: 0.1, cache: false});
  for (const s of [-1, 1]) {
    for (let lz = -108; lz <= 12; lz += 12) {
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), lampGlobeMat);
      globe.position.set(s * 7.85, 4.38, lz);
      globe.userData.noOutline = true;
      gParis.add(globe);
    }
    for (let bz = -105; bz <= 10; bz += 16) {
      for (const wy of [4.2, 7.4, 10.4]) {
        for (const dz of [-4.5, -1.5, 1.5, 4.5]) {
          const w = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.65), winGlowMat);
          w.position.set(s * 15.52, wy, bz + dz);
          w.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2;
          w.userData.noOutline = true;
          gParis.add(w);
        }
      }
    }
  }
  for (const s of [-1, 1]) {
    for (let tz = -106; tz <= 8; tz += 11) {
      const tr = tree(b, 6.2 + ((Math.abs(tz) * 7) % 3) * 0.5, 900 + Math.abs(tz) + (s > 0 ? 50 : 0), 'broad');
      tr.position.set(s * 11.2, 0, tz);
      gParis.add(tr);
    }
  }
  const parisConfetti = new ConfettiCloud(95, 14.0, 14.0, 6.2, 919);
  parisConfetti.group.position.set(0, 0, -21);
  gParis.add(parisConfetti.group);
  const parisSupportCar = car('sedan', '#1E2C4D', {line: 2.2});
  for (const bx of [-0.36, 0.36]) {
    const rackBike = bikeRoad('#FFD23F', {line: 1.6, shadow: false});
    rackBike.group.scale.setScalar(0.85);
    rackBike.group.position.set(bx, 1.48, 0.15);
    parisSupportCar.group.add(rackBike.group);
  }
  gParis.add(parisSupportCar.group);

  const setParisDusk = (v: number) => {
    lampGlobeMat.emissiveIntensity = 0.2 + v * 2.8;
    winGlowMat.emissiveIntensity = 0.08 + v * 1.6;
    parisSupportCar.setLights(v);
  };

  // ================================================================ API
  // Outdoor grass sets keep world.ground at y = 0; indoor & fully paved urban/arena sets sink
  // world.ground to y = -2 so green terrain can NEVER bleed or z-fight through any floor!
  const GRASS_ON: Record<RegionName, boolean> = {
    truck: true,
    road: true,
    shop: false,
    lab: false,
    hotel: false,
    wash: false,
    chart: true,
    velo: false,
    paris: false,
  };

  const only = (name: RegionName) => {
    for (const k of Object.keys(groups) as RegionName[]) groups[k].visible = k === name;
    const isGrass = GRASS_ON[name];
    world.ground.position.y = isGrass ? 0 : -2.0;
    if (world.grass) {
      world.grass.mesh.visible = isGrass;
      for (let i = 0; i < 4; i++) {
        world.grass.mask(i, 0, 0, 0, 0);
        world.grass.clearCircle(i, 0, 0, 0);
      }
      if (name === 'truck') {
        world.grass.mask(0, -21, -27, 21, 7);
      } else if (name === 'road') {
        world.grass.mask(0, -6.2, -320, 6.2, -95);
      } else if (name === 'chart') {
        world.grass.clearCircle(0, REGIONS.chart.x, REGIONS.chart.z, 14.5);
      }
    }
  };

  const update = (s: number, lights: number) => {
    const px = -24 + ((s * 6.5 + 14) % 48);
    paddockMover.group.position.set(px, 0, -21.2);
    paddockMover.group.rotation.y = -Math.PI / 2;
    paddockMover.roll(s * 6.5);
    paddockMover.setLights(lights);
    const sx = 24 - ((s * 5.8 + 8) % 48);
    shopMover.group.position.set(sx, 0, 4.8);
    shopMover.group.rotation.y = Math.PI / 2;
    shopMover.roll(s * 5.8);
    shopMover.setLights(lights);
    roadConfetti.update(s, 5.4);
    parisConfetti.update(s, 6.2);
  };

  return {
    groups,
    only,
    update,
    truck: {floorY: FLOOR_Y, setPaint, standBike, spareSaddle, gelBottle: truckGel, cloth, dust, dustBike},
    road: {confetti: roadConfetti, supportCar: roadSupportCar},
    lab: {nodes: labNodes, setNodes: setLabNodes},
    hotel: {heroPillow},
    wash: {setBubbles},
    chart: {setCurve, barsTop: () => V(REGIONS.chart.x + 2.75, 3.85, REGIONS.chart.z)},
    velo: {trackPoint},
    paris: {confetti: parisConfetti, supportCar: parisSupportCar, setDusk: setParisDusk},
  };
}
