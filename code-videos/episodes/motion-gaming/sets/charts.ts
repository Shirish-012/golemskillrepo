// Set F (X = 2040): Golden-hour architectural 3D data plinth for S15 (PS2 vs GameCube),
// S44 (Wii vs PS3 vs Xbox 360), S67 (Wii peak-and-fall sales curve), and S74 (Wii vs Wii U).
import * as THREE from 'three';
import {rbox} from '@kit/world/props';
import {outline, shadows, toon} from '@kit/world/toon';
import {CYAN} from '../models';
import {pottedPlant, signPlane, tileTex} from '../helpers';
import {blueprintPoster, chartPoster, floorShadowStripes, pottedPalm} from '../dressing';

export const CHARTS_X = 2040;

interface BarSpec {
  group: THREE.Group;
  col: THREE.Mesh;
  mat: THREE.MeshToonMaterial;
  topTag: THREE.Mesh;
  botTag: THREE.Mesh;
}

export function buildChartsSet() {
  const root = new THREE.Group();
  root.position.x = CHARTS_X;
  root.visible = false;

  const ft = tileTex('#CFC5B4', 'rgba(72,62,52,0.16)', 64);
  ft.repeat.set(6, 5);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(24, 0.12, 18), toon('#ffffff', {map: ft, shade: 'soft', rim: 0}));
  floor.position.set(0, -0.04, 0);
  floor.receiveShadow = true;
  floor.userData.noOutline = true;
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 14),
    toon('#DCD2C0', {shade: 'soft', emissive: '#D0C2AC', emissiveIntensity: 0.22}),
  );
  back.position.set(0, 7, -5.2);
  back.userData.noOutline = true;
  root.add(floor, back);

  const arch = new THREE.Group();
  const ribMat = toon('#CBBFA9', {shade: 'soft', rim: 0.25});
  for (let rx = -8.4; rx <= 8.4; rx += 0.8) {
    const rib = rbox(0.24, 8.2, 0.22, ribMat, 0.04);
    rib.position.set(rx, 4.1, -5.05);
    arch.add(rib);
  }
  // Subtle horizontal reference grid rules behind bars
  const ruleMat = toon('#8E8272', {shade: 'soft', transparent: true, opacity: 0.45});
  for (let ry = 1; ry <= 4; ry++) {
    const ln = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.03, 0.04), ruleMat);
    ln.position.set(0, 0.35 + ry * 0.85, -1.2);
    ln.userData.noOutline = true;
    root.add(ln);
  }
  for (const px of [-4.2, 4.2]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 5.8, 18), toon('#B9AD98', {shade: 'crisp', rim: 0.45}));
    col.position.set(px * 1.18, 2.9, -3.5);
    arch.add(col);
    const pl = pottedPlant(0.95, px > 0 ? 3 : 6);
    pl.position.set(px, 0.02, -2.1);
    const pm = pottedPalm(1.15);
    pm.position.set(px * 1.38, 0.02, -1.2);
    arch.add(pl, pm);
  }
  const cTrack = rbox(12.2, 0.09, 0.12, toon('#272E3E', {shade: 'crisp'}), 0.01);
  cTrack.position.set(0, 4.55, -1.6);
  arch.add(cTrack);
  const cp1 = blueprintPoster(1.05, 1.32, 'console');
  cp1.position.set(-4.95, 2.55, -4.82);
  const cp2 = chartPoster(1.05, 1.32, 'data');
  cp2.position.set(4.95, 2.55, -4.82);
  arch.add(cp1, cp2);
  const cHalo = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.045, 8, 64), toon('#B9AD98', {shade: 'soft', transparent: true, opacity: 0.55}));
  cHalo.position.set(0, 2.15, -4.75);
  cHalo.userData.noOutline = true;
  const cShad = floorShadowStripes(14, 10, 0.13);
  cShad.position.set(0, 0.036, 0);
  root.add(cHalo, cShad);
  const plinth = rbox(6.4, 0.32, 1.8, toon('#272E3E', {shade: 'crisp', rim: 0.65}), 0.04);
  plinth.position.set(0, 0.18, 0);
  const plinthTop = rbox(6.55, 0.06, 1.92, toon('#ECE3D2', {shade: 'crisp', rim: 0.5}), 0.02);
  plinthTop.position.set(0, 0.37, 0);
  arch.add(plinth, plinthTop);
  root.add(outline(shadows(arch), 1.8));

  // Reusable 3-bar 3D chart rig
  const barsGroup = new THREE.Group();
  root.add(barsGroup);
  const bars: BarSpec[] = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    // Clone toon material so each bar gets its own independent color (toon() pools by params!)
    const mat = toon(CYAN, {shade: 'crisp', rim: 0.9, highlight: 0.25}).clone();
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.0, 0.72), mat);
    col.position.y = 0.5;
    outline(shadows(col), 2.3);
    const topTag = signPlane(1.18, 0.42, '100M', {bg: '#171C28', fg: '#FFFFFF', border: CYAN, font: 76, emissive: 0.78});
    topTag.position.set(0, 1.32, 0.4);
    const botTag = signPlane(1.38, 0.38, 'WII', {bg: '#232A3A', fg: '#F7F5F0', border: '#ECE3D2', font: 64, emissive: 0.7});
    botTag.position.set(0, -0.18, 0.98);
    g.add(col, topTag, botTag);
    barsGroup.add(g);
    bars.push({group: g, col, mat, topTag, botTag});
  }

  const updateSign = (mesh: THREE.Mesh, text: string, border: string, w: number, h: number, font: number) => {
    const fresh = signPlane(w, h, text, {bg: '#171C28', fg: '#FFFFFF', border, font, emissive: 0.78});
    mesh.material = fresh.material;
  };

  let lastConfigKey = '';
  const configureBars = (
    key: string,
    specs: {x: number; h: number; color: string; top: string; bot: string}[],
  ) => {
    barsGroup.visible = true;
    lineGroup.visible = false;
    const changed = key !== lastConfigKey;
    if (changed) lastConfigKey = key;
    bars.forEach((b, i) => {
      const s = specs[i];
      if (!s) {
        b.group.visible = false;
        return;
      }
      b.group.visible = true;
      b.group.position.set(s.x, 0.40, 0);
      const hh = Math.max(0.06, s.h);
      b.col.scale.y = hh;
      b.col.position.y = hh / 2;
      b.topTag.position.y = hh + 0.34;
      b.mat.color.set(s.color);
      if (changed) {
        updateSign(b.topTag, s.top, s.color, 1.18, 0.42, 76);
        updateSign(b.botTag, s.bot, s.color, 1.38, 0.38, 62);
      }
    });
  };

  // 3D peak-and-fall sales ribbon curve for S67 (2006 -> peak 2008/09 -> slide 2012)
  const lineGroup = new THREE.Group();
  lineGroup.position.set(0, 0.45, 0);
  lineGroup.visible = false;
  root.add(lineGroup);
  const pts: [number, number][] = [
    [-2.6, 0.32],
    [-1.7, 1.32],
    [-0.7, 2.42],
    [0.2, 2.18],
    [1.1, 1.35],
    [2.0, 0.72],
    [2.7, 0.34],
  ];
  const segMeshes: THREE.Mesh[] = [];
  const nodeMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 16, 12),
      toon(i <= 2 ? CYAN : '#E85D68', {shade: 'crisp', emissive: i === 2 ? CYAN : '#000000', emissiveIntensity: i === 2 ? 0.9 : 0}),
    );
    dot.position.set(x, y, 0);
    lineGroup.add(outline(shadows(dot), 2.0));
    nodeMeshes.push(dot);
    if (i > 0) {
      const [px, py] = pts[i - 1];
      const dx = x - px;
      const dy = y - py;
      const len = Math.hypot(dx, dy);
      // Pivot segment at (px, py) by translating geometry +len/2 so scaling X grows seamlessly from the dot!
      const geo = new THREE.BoxGeometry(len, 0.14, 0.18);
      geo.translate(len / 2, 0, 0);
      const seg = new THREE.Mesh(geo, toon(i <= 2 ? CYAN : '#E85D68', {shade: 'crisp', rim: 0.85}));
      seg.position.set(px, py, 0);
      seg.rotation.z = Math.atan2(dy, dx);
      lineGroup.add(outline(shadows(seg), 2.0));
      segMeshes.push(seg);
    }
  }
  const yrLabels: [string, number][] = [['2006', -2.6], ['PEAK', -0.7], ['2010', 1.1], ['2012', 2.7]];
  for (const [txt, x] of yrLabels) {
    const lb = signPlane(0.82, 0.30, txt, {bg: '#171C28', fg: '#FFFFFF', border: txt === 'PEAK' ? CYAN : '#8E96A6', font: 64});
    lb.position.set(x, -0.22, 0.95);
    lineGroup.add(lb);
  }

  const setLineProgress = (u: number) => {
    barsGroup.visible = false;
    lineGroup.visible = true;
    const n = segMeshes.length;
    for (let i = 0; i < n; i++) {
      const su = Math.max(0, Math.min(1, u * n - i));
      segMeshes[i].visible = su > 0.01;
      segMeshes[i].scale.x = Math.max(0.01, su);
    }
    for (let i = 0; i < nodeMeshes.length; i++) {
      nodeMeshes[i].visible = u * n >= i - 0.1;
    }
  };

  return {root, configureBars, setLineProgress};
}

export type ChartsSet = ReturnType<typeof buildChartsSet>;
