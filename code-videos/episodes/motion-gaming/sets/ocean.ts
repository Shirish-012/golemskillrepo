// Set E (X = 1920): Red Ocean vs Blue Ocean metaphor (S18 & S19).
// Circling Sculta sharks (SONY & MICROSOFT) with always-readable double-faced camera-facing tags,
// splash foam rings, organic wavy foam divider, glowing Wii sailboat, and gradient sea-mist horizon.
import * as THREE from 'three';
import {canvasTexture, glow, outline, prng, shadows, toon} from '@kit/world/toon';
import {CYAN, consoleWii, shark} from '../models';

export const OCEAN_X = 1920;

export function buildOceanSet() {
  const root = new THREE.Group();
  root.position.x = OCEAN_X;
  root.visible = false;

  const {tex: seaTex} = canvasTexture(1024, 1024, ctx => {
    const rg = ctx.createLinearGradient(0, 0, 0, 1024);
    rg.addColorStop(0, '#962834');
    rg.addColorStop(0.55, '#C83A44');
    rg.addColorStop(1, '#DC4A52');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, 520, 1024);

    const bg = ctx.createLinearGradient(0, 0, 0, 1024);
    bg.addColorStop(0, '#2B89B8');
    bg.addColorStop(0.55, '#33A7D4');
    bg.addColorStop(1, '#4AC2E6');
    ctx.fillStyle = bg;
    ctx.fillRect(504, 0, 520, 1024);

    const r = prng(77);
    for (let i = 0; i < 65; i++) {
      const x = 30 + r() * 440;
      const y = r() * 1024;
      const w = 36 + r() * 68;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 224, 220, 0.34)' : 'rgba(110, 18, 28, 0.30)';
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y);
      ctx.quadraticCurveTo(x, y - 10 - r() * 8, x + w / 2, y);
      ctx.quadraticCurveTo(x, y - 2, x - w / 2, y);
      ctx.fill();
    }
    for (let i = 0; i < 55; i++) {
      const x = 550 + r() * 440;
      const y = r() * 1024;
      const w = 52 + r() * 110;
      ctx.fillStyle = i % 4 === 0 ? 'rgba(255, 240, 196, 0.36)' : 'rgba(210, 248, 255, 0.28)';
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y, w, 6, 3);
      ctx.fill();
    }
    // Organic curving foam divider staying cleanly down the center
    ctx.strokeStyle = 'rgba(255, 248, 240, 0.92)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    for (let y = 0; y <= 1024; y += 16) {
      const x = 512 + Math.sin(y * 0.03) * 4.5 + Math.cos(y * 0.07) * 1.8;
      if (y === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.40)';
    ctx.lineWidth = 18;
    ctx.stroke();
  });
  const seaMat = toon('#ffffff', {map: seaTex, shade: 'soft', emissive: '#ffffff', emissiveIntensity: 0.32});
  seaMat.emissiveMap = seaTex;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(360, 360), seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, 0.15, -140);
  sea.userData.noOutline = true;
  root.add(sea);

  // Soft vertical-gradient sea-mist band so the ocean melts seamlessly into the painted sunset sky
  const {tex: mistTex} = canvasTexture(32, 256, ctx => {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.0, 'rgba(244, 212, 174, 0)');
    g.addColorStop(0.45, 'rgba(244, 212, 174, 0.55)');
    g.addColorStop(0.75, 'rgba(244, 212, 174, 0.96)');
    g.addColorStop(1.0, 'rgba(244, 212, 174, 1)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 256);
  });
  const mistMat = toon('#ffffff', {map: mistTex, shade: 'soft', transparent: true, emissive: '#F4D4AE', emissiveIntensity: 0.42});
  mistMat.emissiveMap = mistTex;
  mistMat.depthWrite = false;
  const mist = new THREE.Mesh(new THREE.PlaneGeometry(520, 34), mistMat);
  mist.position.set(0, 14, -185);
  mist.userData.noOutline = true;
  root.add(mist);

  const foamRing = (rad: number, col = '#FFEBE8') => {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(rad * 0.72, rad, 28),
      toon(col, {shade: 'soft', emissive: col, emissiveIntensity: 0.5, side: THREE.DoubleSide, transparent: true, opacity: 0.72}),
    );
    m.rotation.x = -Math.PI / 2;
    m.userData.noOutline = true;
    return m;
  };

  const sh1 = shark('#263044', 'SONY', 2.4);
  sh1.scale.setScalar(1.45);
  const r1 = foamRing(1.55);
  const sh2 = shark('#2C4B3B', 'MICROSOFT', 2.4);
  sh2.scale.setScalar(1.45);
  const r2 = foamRing(1.55);
  root.add(sh1, sh2, r1, r2);

  // Sunlit white sailboat carrying the glowing Wii across the calm Blue Ocean
  const boat = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 0.88, 0.52, 24), toon('#F7F8FB', {shade: 'crisp', rim: 0.9}));
  hull.scale.set(1.25, 1, 0.72);
  hull.position.y = 0.28;
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.37, 1.24, 0.14, 24), toon(CYAN, {shade: 'crisp', rim: 0.8}));
  stripe.scale.set(1.25, 1, 0.72);
  stripe.position.y = 0.44;
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.22, 0.06, 24), toon('#D9B98B', {shade: 'soft'}));
  deck.scale.set(1.22, 1, 0.68);
  deck.position.y = 0.55;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 3.1, 10), toon('#6E4B2E', {shade: 'crisp'}));
  mast.position.set(-0.25, 2.05, 0);
  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.quadraticCurveTo(1.15, 0.95, 1.85, 0.2);
  sailShape.quadraticCurveTo(0.85, 1.45, 0, 2.55);
  sailShape.closePath();
  const sail = new THREE.Mesh(
    new THREE.ExtrudeGeometry(sailShape, {depth: 0.04, bevelEnabled: false}),
    toon('#FFFDF8', {shade: 'soft', rim: 0.85, emissive: '#FFF5E0', emissiveIntensity: 0.18}),
  );
  sail.position.set(-0.18, 0.85, -0.02);
  boat.add(hull, stripe, deck, mast, sail);
  const wiiBoat = consoleWii({line: 2.0, led: 2.6});
  wiiBoat.group.scale.setScalar(2.4);
  wiiBoat.group.position.set(0.45, 0.58, 0.05);
  wiiBoat.group.rotation.y = -0.32;
  const boatWrap = new THREE.Group();
  boatWrap.add(outline(shadows(boat), 2.0), wiiBoat.group);
  boatWrap.position.set(5.4, 0.08, -4.4);
  // Crisp cyan triangle pennant atop the sailboat mast!
  const penShape = new THREE.Shape();
  penShape.moveTo(0, 0);
  penShape.lineTo(0.85, 0.16);
  penShape.lineTo(0, 0.34);
  penShape.closePath();
  const pen = new THREE.Mesh(new THREE.ShapeGeometry(penShape), toon(CYAN, {shade: 'soft', side: THREE.DoubleSide}));
  pen.position.set(-0.22, 3.35, 0);
  boatWrap.add(pen);
  const bRip1 = foamRing(2.2, '#E2FAFF');
  bRip1.position.set(5.4, 0.20, -4.4);
  const bRip2 = foamRing(3.1, '#B8F0FF');
  bRip2.position.set(5.4, 0.19, -4.4);
  root.add(boatWrap, bRip1, bRip2);

  // Distant sunlit coastal island + charming miniature striped lighthouse on the Blue Ocean horizon!
  const isl = new THREE.Group();
  const sand = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 5.4, 0.9, 20), toon('#E8CFA0', {shade: 'soft', rim: 0.5}));
  sand.position.y = 0.35;
  const hill = new THREE.Mesh(new THREE.SphereGeometry(3.1, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), toon('#5C874E', {shade: 'soft', rim: 0.7}));
  hill.scale.set(1.2, 0.65, 0.9);
  hill.position.set(-0.4, 0.65, 0);
  const lh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 2.2, 12), toon('#FAF7F0', {shade: 'crisp', rim: 0.8}));
  lh.position.set(1.8, 1.75, 0.2);
  const lhBand = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.39, 0.45, 12), toon('#E84855', {shade: 'crisp'}));
  lhBand.position.set(1.8, 1.85, 0.2);
  const lhGlow = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), glow('#FFE89E', 2.4));
  lhGlow.position.set(1.8, 3.0, 0.2);
  lhGlow.userData.noOutline = true;
  isl.add(sand, hill, lh, lhBand, lhGlow);
  isl.position.set(16.5, -0.1, -28.0);
  root.add(outline(shadows(isl), 1.6));

  // Stylized jagged dark-red wave crests on the Red Ocean side & tiny golden-sky seagulls!
  const crestMat = toon('#FFEBE8', {shade: 'soft', side: THREE.DoubleSide, transparent: true, opacity: 0.75});
  for (let i = 0; i < 8; i++) {
    const cr = new THREE.Mesh(new THREE.ConeGeometry(0.45 + (i % 3) * 0.2, 0.48, 4), crestMat);
    cr.position.set(-11.5 + (i % 4) * 2.6, 0.28, -1.5 - Math.floor(i / 4) * 5.8 - (i % 2) * 1.6);
    cr.rotation.z = 0.25;
    cr.userData.noOutline = true;
    root.add(cr);
  }
  const gulls: THREE.Group[] = [];
  const gMat = toon('#FFFDF8', {shade: 'soft'});
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group();
    const wl = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.14), gMat);
    wl.position.x = -0.22;
    wl.rotation.z = 0.28;
    const wr = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.14), gMat);
    wr.position.x = 0.22;
    wr.rotation.z = -0.28;
    g.add(wl, wr);
    g.position.set(4.5 + i * 2.6, 5.8 + (i % 3) * 0.9, -14 - i * 2.2);
    g.userData.noOutline = true;
    root.add(g);
    gulls.push(g);
  }

  const update = (t: number) => {
    const a1 = t * 1.15;
    sh1.position.set(-6.8 + Math.cos(a1) * 1.4, -0.08, -3.8 + Math.sin(a1) * 1.2);
    sh1.rotation.y = Math.atan2(-Math.sin(a1) * 1.4, Math.cos(a1) * 1.2);
    r1.position.set(sh1.position.x, 0.20, sh1.position.z);

    const a2 = a1 + Math.PI;
    sh2.position.set(-6.4 + Math.cos(a2) * 1.5, -0.08, -4.2 + Math.sin(a2) * 1.3);
    sh2.rotation.y = Math.atan2(-Math.sin(a2) * 1.5, Math.cos(a2) * 1.3);
    r2.position.set(sh2.position.x, 0.20, sh2.position.z);

    if (sh1.userData.tag) sh1.userData.tag.rotation.y = -sh1.rotation.y;
    if (sh2.userData.tag) sh2.userData.tag.rotation.y = -sh2.rotation.y;

    boatWrap.position.y = 0.08 + Math.sin(t * 2.1) * 0.06;
    boatWrap.rotation.z = Math.sin(t * 1.6) * 0.04;
    const s = 1 + Math.sin(t * 1.8) * 0.06;
    bRip2.scale.setScalar(s);
    gulls.forEach((g, i) => {
      g.position.y = 5.8 + (i % 3) * 0.9 + Math.sin(t * 3.5 + i) * 0.22;
      g.children[0].rotation.z = 0.18 + Math.sin(t * 7 + i) * 0.28;
      g.children[1].rotation.z = -0.18 - Math.sin(t * 7 + i) * 0.28;
    });
  };
  update(0);

  return {root, update};
}

export type OceanSet = ReturnType<typeof buildOceanSet>;
