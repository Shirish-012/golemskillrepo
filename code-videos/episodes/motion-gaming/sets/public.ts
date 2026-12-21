// Set B: Public & Outdoor Environments
//  - lounge (X = 120): Retirement home lounge + bowling league banner (S4, S38, S92, S96)
//  - rehab  (X = 240): Bright physical therapy rehab clinic + parallel bars + Balance Board (S5, S39)
//  - waitrm (X = 360): Waiting room with row chairs + poster + magazine table (S61)
//  - park   (X = 480): Sunlit park path + trees + bench + glowing AR floating ring (S89)
//  - porch  (X = 600): Suburban house front porch + lawn + driveway + Sculta sedan (S34)
import * as THREE from 'three';
import {Biome} from '@kit/theme';
import {car} from '@kit/world/models';
import {bush, fence, house as propHouse, place, rbox, rock, tree} from '@kit/world/props';
import {glow, outline, shadows, toon} from '@kit/world/toon';
import {balanceBoard, consoleWii, flatTv} from '../models';
import {
  buildBoxRoom,
  buildChair,
  buildSofa,
  mullionWin,
  pottedPlant,
  signPlane,
  tileTex,
  wallPoster,
  woodPlankTex,
} from '../helpers';
import {
  ceilingLightStrip,
  chartPoster,
  corkBoard,
  deskLamp,
  floorShadowStripes,
  flowerTuft,
  gardenWindowBackdrop,
  pottedPalm,
  sidewalkLamp,
  trashBin,
  trophy,
  wallClock,
  waterCooler,
} from '../dressing';

export const LOUNGE_X = 120;
export const REHAB_X = 240;
export const WAIT_X = 360;
export const PARK_X = 480;
export const PORCH_X = 600;

export function buildPublicSets(b: Biome) {
  // ---------------- 1. RETIREMENT HOME LOUNGE (X = 120)
  const lounge = new THREE.Group();
  lounge.position.x = LOUNGE_X;
  lounge.visible = false;
  const lTex = woodPlankTex(33, ['#B58E63', '#A98258', '#BD966B']);
  lTex.repeat.set(7, 5);
  const lRoom = buildBoxRoom(14, 4.2, 11, '#E9DFCA', lTex, '#B58E63', '#F2E9D8');
  lounge.add(lRoom.group);
  const lFurn = new THREE.Group();
  const oak = toon('#7A5434', {shade: 'crisp', rim: 0.55});
  const lCred = rbox(3.4, 0.58, 0.72, oak, 0.03);
  lCred.position.set(1.6, 0.31, -4.8);
  lFurn.add(lCred);
  const lTv = flatTv('bowling', 2.2);
  lTv.group.position.set(1.4, 0.60, -4.8);
  lTv.group.scale.setScalar(1.22);
  lounge.add(lTv.group);
  const lWii = consoleWii({line: 2.0, led: 2.5});
  lWii.group.position.set(3.05, 0.60, -4.65);
  lounge.add(lWii.group);
  // Cheerful bowling-league banner strung along the back wall
  const banner = signPlane(3.6, 0.72, 'SUNNYBROOK BOWLING LEAGUE', {
    bg: '#2E7D6B',
    fg: '#FFF9EC',
    border: '#F4D35E',
    sub: 'FRIDAY NIGHT TOURNAMENT',
    font: 52,
    emissive: 0.52,
  });
  banner.position.set(-1.8, 3.28, -5.32);
  lounge.add(banner);
  // Warm sunlit garden window with lush painted outdoor garden view + trophy cabinet + clock + leaderboard!
  const lWinBg = gardenWindowBackdrop(2.75, 1.95, 12);
  lWinBg.position.set(-2.2, 1.85, -5.36);
  lounge.add(lWinBg);
  const lWin = mullionWin(2.8, 2.0, 3, 2, '#F4EFE4', '#FFEBC2');
  lWin.position.set(-2.2, 1.85, -5.29);
  lounge.add(lWin);
  lounge.add(place(floorShadowStripes(9, 6, 0.14), -1.0, -2.0, 0, 0.04));
  // Striped bowling-lane runner mat on floor
  const runner = rbox(1.8, 0.025, 4.2, toon('#D9B47A', {shade: 'soft'}), 0.01);
  runner.position.set(-0.6, 0.032, -2.2);
  lounge.add(outline(runner, 1.2));
  // Oak trophy cabinet packed with gleaming golden bowling trophies + Hall of Fame leaderboard + clock + corkboard!
  const cab = rbox(1.05, 1.95, 0.45, oak, 0.02);
  cab.position.set(-0.18, 0.99, -5.08);
  const cabIn = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 1.52), toon('#3A2618', {shade: 'soft'}));
  cabIn.position.set(-0.18, 1.05, -4.84);
  cabIn.userData.noOutline = true;
  lFurn.add(cab, cabIn);
  for (let row = 0; row < 2; row++) {
    const sh = rbox(0.88, 0.04, 0.36, oak, 0.008);
    sh.position.set(-0.18, 0.85 + row * 0.56, -5.02);
    lFurn.add(sh);
    for (const tx of [-0.42, -0.18, 0.06]) {
      const tr = trophy(0.92 + (row === 1 && tx === -0.18 ? 0.25 : 0));
      tr.position.set(tx, 0.87 + row * 0.56, -4.96);
      lFurn.add(tr);
    }
  }
  const hof = chartPoster(0.82, 1.02, 'scores');
  hof.position.set(-4.35, 2.05, -5.32);
  const lCork = corkBoard(1.15, 0.78, 19);
  lCork.position.set(3.45, 2.65, -5.32);
  const lClk = wallClock(0.24, 3, 45);
  lClk.position.set(1.4, 3.12, -5.32);
  const lSideTbl = rbox(0.62, 0.50, 0.62, oak, 0.02);
  lSideTbl.position.set(-5.05, 0.27, -3.5);
  const lLamp = deskLamp('#C87D55');
  lLamp.position.set(-5.05, 0.52, -3.5);
  lFurn.add(hof, lCork, lClk, lSideTbl, lLamp);
  lounge.add(place(ceilingLightStrip(2.2, 0.35, 0.7), -1.8, -2.5, 0, 4.16));
  lounge.add(place(ceilingLightStrip(2.2, 0.35, 0.7), 2.2, -2.5, 0, 4.16));
  for (let i = 0; i < 3; i++) {
    const ch = buildChair('#C87D55', '#5C3C24');
    ch.position.set(-4.4 + i * 0.9, 0.02, -3.5);
    ch.rotation.y = 0.35;
    lFurn.add(ch);
  }
  const lSofa = buildSofa('#6E8B74', '#7C9B82', 2.2);
  lSofa.position.set(4.6, 0.02, -1.8);
  lSofa.rotation.y = -1.25;
  lFurn.add(lSofa);
  const lp1 = pottedPlant(1.15, 21);
  lp1.position.set(-5.2, 0.02, -4.4);
  const lp2 = pottedPlant(1.0, 22);
  lp2.position.set(4.2, 0.02, -4.6);
  lFurn.add(lp1, lp2);
  const lArt = wallPoster(0.75, 0.95, 2);
  lArt.position.set(4.2, 2.1, -5.32);
  lFurn.add(lArt);
  // Colorful festive bunting pennants across the lounge ceiling
  const buntCols = ['#F4D35E', '#E85D4A', '#5CE1E6', '#2E7D6B', '#F4A261'];
  for (let i = 0; i < 11; i++) {
    const bx = -4.5 + i * 0.9;
    const by = 3.65 - Math.sin((i / 10) * Math.PI) * 0.35;
    const flag = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 3), toon(buntCols[i % buntCols.length], {shade: 'crisp'}));
    flag.rotation.x = Math.PI;
    flag.position.set(bx, by, -4.2);
    lFurn.add(flag);
  }
  lounge.add(outline(shadows(lFurn), 1.9));

  // Floating golden celebration confetti dots (shown on S4/S38/S96 strike cheer!)
  const confetti = new THREE.Group();
  const cCols = ['#FFD23F', '#5CE1E6', '#FF6B6B', '#6BCB77', '#FFFFFF'];
  for (let i = 0; i < 24; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.08), toon(cCols[i % cCols.length], {shade: 'soft', side: THREE.DoubleSide}));
    m.position.set(((i * 0.73) % 5.4) - 2.7, 1.0 + ((i * 0.47) % 2.4), -1.8 + ((i * 0.61) % 3.2));
    m.rotation.set(i, i * 0.7, i * 1.1);
    m.userData.noOutline = true;
    confetti.add(m);
  }
  confetti.visible = false;
  lounge.add(confetti);

  // ---------------- 2. REHAB CLINIC (X = 240)
  const rehab = new THREE.Group();
  rehab.position.x = REHAB_X;
  rehab.visible = false;
  const rTex = tileTex('#E4EAEB', 'rgba(80,108,118,0.14)', 64);
  rTex.repeat.set(6, 5);
  const rRoom = buildBoxRoom(13, 4.1, 10, '#DDE9E8', rTex, '#E4EAEB', '#F2F7F6');
  rehab.add(rRoom.group);
  const rFurn = new THREE.Group();
  // Soft mint-teal wainscoting stripe along back wall
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(12.6, 1.05, 0.06), toon('#78B7B2', {shade: 'soft'}));
  stripe.position.set(0, 0.62, -4.84);
  stripe.userData.noOutline = true;
  rehab.add(stripe);
  const rSign = signPlane(3.2, 0.62, 'PHYSICAL THERAPY · ROOM 4', {
    bg: '#234E52',
    fg: '#FFFFFF',
    border: '#81E6D9',
    font: 56,
    emissive: 0.55,
  });
  rSign.position.set(-1.6, 3.05, -4.82);
  rehab.add(rSign);
  const rWinBg = gardenWindowBackdrop(2.75, 1.85, 24);
  rWinBg.position.set(-2.4, 1.95, -4.84);
  rehab.add(rWinBg);
  const rWin = mullionWin(2.8, 1.9, 3, 2, '#F4F7F8', '#E2F6FF');
  rWin.position.set(-2.4, 1.95, -4.77);
  rehab.add(rWin);
  rehab.add(place(floorShadowStripes(9, 6, 0.13), -1.0, -1.8, 0, 0.04));
  // Wooden Swedish stall-bars ladder + stretching chart + corkboard + wall clock + treatment table + water cooler + yoga mats!
  const wood = toon('#9E734B', {shade: 'crisp', rim: 0.5});
  for (const sx of [-0.55, 0.45]) {
    const rail = rbox(0.08, 2.45, 0.12, wood, 0.01);
    rail.position.set(sx, 1.25, -4.78);
    rFurn.add(rail);
  }
  for (let ry = 0.35; ry <= 2.35; ry += 0.25) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.0, 8), wood);
    rung.rotation.z = Math.PI / 2;
    rung.position.set(-0.05, ry, -4.76);
    rFurn.add(rung);
  }
  const rChart = chartPoster(0.84, 1.04, 'stretch');
  rChart.position.set(1.05, 1.95, -4.80);
  const rCork = corkBoard(1.05, 0.72, 27);
  rCork.position.set(-4.65, 2.05, -4.80);
  const rClk = wallClock(0.24, 10, 10);
  rClk.position.set(2.4, 2.95, -4.80);
  // White glass-fronted medical supply cabinet + treatment plinth bed with crisp folded towel
  const mCab = rbox(1.15, 2.15, 0.48, toon('#F4F7F8', {shade: 'crisp'}), 0.02);
  mCab.position.set(4.55, 1.09, -4.52);
  const mGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.15), toon('#B8DCE8', {shade: 'soft'}));
  mGlass.position.set(4.55, 1.48, -4.27);
  mGlass.userData.noOutline = true;
  const plinthBed = rbox(1.85, 0.56, 0.78, toon('#3AA69B', {shade: 'soft', rim: 0.6}), 0.04);
  plinthBed.position.set(-3.35, 0.30, -3.55);
  const towel = rbox(0.45, 0.08, 0.52, toon('#FFFFFF', {shade: 'crisp'}), 0.02);
  towel.position.set(-3.85, 0.62, -3.55);
  // Stacked colorful rolled yoga mats in right corner
  ['#E85D68', '#5CE1E6', '#F4C95D'].forEach((mc, i) => {
    const ym = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.72, 12), toon(mc, {shade: 'soft'}));
    ym.position.set(3.85 + i * 0.16, 0.38, -4.35);
    ym.rotation.z = (i - 1) * 0.08;
    rFurn.add(ym);
  });
  const rCool = waterCooler();
  rCool.position.set(-4.95, 0.02, -3.1);
  rFurn.add(rChart, rCork, rClk, mCab, mGlass, plinthBed, towel, rCool);
  rehab.add(place(ceilingLightStrip(2.0, 0.32, 0.78), -1.2, -2.0, 0, 4.06));
  rehab.add(place(ceilingLightStrip(2.0, 0.32, 0.78), 2.2, -2.0, 0, 4.06));
  // Chrome parallel rehab bars (wide & hip-height so they frame characters without cutting across faces!)
  const chrome = toon('#C8D2DC', {shade: 'crisp', rim: 0.9, highlight: 0.45});
  for (const bz of [-1.45, 0.52]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 3.4, 12), chrome);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(-0.2, 0.72, bz);
    rFurn.add(rail);
    for (const bx of [-1.65, 1.25]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.72, 10), chrome);
      post.position.set(bx, 0.36, bz);
      rFurn.add(post);
    }
  }
  const rCred = rbox(2.2, 0.65, 0.62, toon('#F2F5F7', {shade: 'crisp'}), 0.03);
  rCred.position.set(2.4, 0.34, -4.3);
  rFurn.add(rCred);
  const rTv = flatTv('fitness', 2.1);
  rTv.group.position.set(2.4, 0.67, -4.3);
  rehab.add(rTv.group);
  const rBoard = balanceBoard({line: 2.2, shadow: true});
  rBoard.position.set(-0.2, 0.04, -0.55);
  rBoard.scale.setScalar(1.25);
  rehab.add(rBoard);
  const rMat = rbox(2.1, 0.05, 1.1, toon('#4FA8B5', {shade: 'soft'}), 0.02);
  rMat.position.set(3.2, 0.045, -1.5);
  const rBall = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 14), toon('#5CE1E6', {shade: 'soft', rim: 0.85}));
  rBall.position.set(3.8, 0.38, -2.6);
  const rp = pottedPlant(0.95, 25);
  rp.position.set(-4.5, 0.02, -3.9);
  rFurn.add(rMat, rBall, rp);
  rehab.add(outline(shadows(rFurn), 1.9));

  // ---------------- 3. WAITING ROOM (X = 360)
  const waitrm = new THREE.Group();
  waitrm.position.x = WAIT_X;
  waitrm.visible = false;
  const wTex = tileTex('#DFDDD6', 'rgba(72,70,66,0.12)', 64);
  wTex.repeat.set(5, 4);
  const wRoom = buildBoxRoom(11, 3.8, 9, '#E6E2D8', wTex, '#DFDDD6', '#F4F1EA');
  waitrm.add(wRoom.group);
  const wFurn = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const ch = buildChair(i === 1 ? '#3B6E8C' : '#587B8E', '#3A404D');
    ch.position.set(-1.8 + i * 0.92, 0.02, -1.2);
    ch.rotation.y = Math.PI; // face +Z toward camera so seated mom is clearly visible!
    wFurn.add(ch);
  }
  const wSide = rbox(0.65, 0.48, 0.65, toon('#8A6342', {shade: 'crisp'}), 0.02);
  wSide.position.set(2.1, 0.26, -1.2);
  // Colorful stacked magazines on side table + desk lamp + sunlit window + reception window + clock + water cooler + palm!
  ['#E84855', '#5CE1E6', '#F4D35E'].forEach((mc, i) => {
    const mag = rbox(0.26, 0.025, 0.32, toon(mc, {shade: 'crisp'}), 0.004);
    mag.position.set(2.02 + i * 0.03, 0.515 + i * 0.025, -1.15);
    mag.rotation.y = (i - 1) * 0.22;
    wFurn.add(mag);
  });
  const wWinBg = gardenWindowBackdrop(2.15, 1.65, 31);
  wWinBg.position.set(-3.15, 1.95, -4.34);
  waitrm.add(wWinBg);
  const wWin = mullionWin(2.2, 1.7, 2, 2, '#F4EFE4', '#FFF2D6');
  wWin.position.set(-3.15, 1.95, -4.28);
  waitrm.add(wWin);
  waitrm.add(place(floorShadowStripes(8, 5, 0.14), -1.4, -1.8, 0, 0.04));
  const wRecWin = signPlane(1.85, 0.95, 'CHECK IN', {bg: '#243B55', fg: '#FFFFFF', border: '#5CE1E6', sub: 'RECEPTION DESK', font: 58});
  wRecWin.position.set(2.35, 1.65, -4.30);
  waitrm.add(wRecWin);
  const wClk = wallClock(0.22, 2, 30);
  wClk.position.set(-0.55, 2.95, -4.30);
  const wCool = waterCooler();
  wCool.position.set(3.55, 0.02, -3.55);
  const wPalm = pottedPalm(1.1);
  wPalm.position.set(-3.65, 0.02, -3.15);
  const wCork = corkBoard(0.95, 0.65, 35);
  wCork.position.set(-0.55, 2.02, -4.30);
  wFurn.add(wSide, wClk, wCool, wPalm, wCork, wallPoster(0.85, 1.05, 1).translateX(-1.65).translateY(2.0).translateZ(-4.3));
  waitrm.add(place(ceilingLightStrip(1.8, 0.3, 0.7), 0, -2.0, 0, 3.76));
  const wPlant = pottedPlant(1.05, 28);
  wPlant.position.set(2.9, 0.02, -3.4);
  wFurn.add(wPlant);
  const wSign = signPlane(2.2, 0.52, 'PLEASE HAVE A SEAT', {bg: '#2A3B4C', fg: '#FFFFFF', border: '#5CE1E6', font: 56});
  wSign.position.set(2.2, 2.55, -4.3);
  waitrm.add(wSign);
  waitrm.add(outline(shadows(wFurn), 1.9));

  // ---------------- 4. SUNLIT PARK PATH (X = 480)
  const park = new THREE.Group();
  park.position.x = PARK_X;
  park.visible = false;
  const pGrass = new THREE.Mesh(new THREE.BoxGeometry(36, 0.1, 36), toon(b.ground, {shade: 'soft', rim: 0}));
  pGrass.position.set(0, -0.04, -6);
  pGrass.receiveShadow = true;
  pGrass.userData.noOutline = true;
  const pPath = rbox(2.8, 0.04, 34, toon('#CFC5B2', {shade: 'soft', rim: 0}), 0.01);
  pPath.position.set(0, 0.025, -6);
  pPath.receiveShadow = true;
  pPath.userData.noOutline = true;
  park.add(pGrass, pPath);
  const pTrees: [number, number, number, 'broad' | 'tall' | 'pine'][] = [
    [-4.8, -4.5, 6.4, 'broad'],
    [5.2, -6.2, 7.1, 'tall'],
    [-6.5, -11.5, 7.8, 'broad'],
    [4.4, -12.8, 6.2, 'broad'],
    [-3.2, -16.5, 8.2, 'tall'],
    [0.8, -19.5, 7.4, 'pine'],
    [8.2, -14.0, 8.5, 'broad'],
    [-9.2, -7.8, 7.0, 'pine'],
  ];
  pTrees.forEach(([x, z, s, k], i) => park.add(place(tree(b, s, 90 + i * 7, k), x, z)));
  // Stone path kerb edging, ornate park lampposts, bushes, flower tufts, rocks, trash bin, signpost & distant houses!
  const kerbMat = toon('#A8A298', {shade: 'crisp', rim: 0.4});
  for (const kx of [-1.48, 1.48]) {
    const k = rbox(0.18, 0.12, 34, kerbMat, 0.02);
    k.position.set(kx, 0.06, -6);
    park.add(outline(k, 1.4));
  }
  park.add(place(sidewalkLamp(3.3, false), -2.15, -3.2));
  park.add(place(sidewalkLamp(3.3, false), 2.15, -9.8));
  park.add(place(sidewalkLamp(3.3, false), -2.15, -15.5));
  for (const [bx, bz, bs] of [[-2.9, -1.8, 0.85], [3.1, -1.5, 0.9], [-3.4, -7.2, 1.1], [3.4, -6.8, 0.95], [-2.5, -12.0, 1.05], [2.8, -14.5, 1.1]]) {
    park.add(place(bush(b, bs, Math.round(bx * 10 + bz)), bx, bz));
    park.add(place(flowerTuft(Math.round(bx * 13 + bz)), bx * 0.72, bz + 0.55));
  }
  park.add(place(rock(b, 0.45, 44), -2.4, -5.0));
  park.add(place(outline(shadows(trashBin('#3A5A46')), 1.8), 3.35, -3.1));
  const pSignPost = new THREE.Group();
  const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.85, 8), toon('#6E4B2E', {shade: 'crisp'}));
  sp.position.y = 0.92;
  const sb = signPlane(1.15, 0.34, 'WILLOW PARK', {bg: '#2E5E44', fg: '#FFF8E8', border: '#E8C55A', font: 60});
  sb.position.set(0.28, 1.62, 0.08);
  pSignPost.add(outline(sp, 1.6), sb);
  pSignPost.position.set(-2.35, 0.02, -0.8);
  park.add(pSignPost);
  park.add(place(propHouse(6.0, 3.8, 4.6, '#E8DFCF', '#9E5A48'), -10.5, -22.5, 0.25));
  park.add(place(propHouse(5.8, 3.6, 4.4, '#DCE4E8', '#526072'), 9.5, -23.0, -0.22));
  const pBench = new THREE.Group();
  const pbSeat = rbox(1.75, 0.08, 0.52, toon('#8B5E34', {shade: 'crisp'}), 0.02);
  pbSeat.position.y = 0.44;
  const pbBack = rbox(1.75, 0.42, 0.07, toon('#8B5E34', {shade: 'crisp'}), 0.02);
  pbBack.position.set(0, 0.72, -0.22);
  for (const lx of [-0.68, 0.68]) {
    const leg = rbox(0.08, 0.44, 0.46, toon('#2F3542', {shade: 'crisp'}), 0.01);
    leg.position.set(lx, 0.22, 0);
    pBench.add(leg);
  }
  pBench.add(pbSeat, pbBack);
  pBench.position.set(2.4, 0.02, -3.5);
  pBench.rotation.y = -0.35;
  park.add(outline(shadows(pBench), 1.9));
  // Glowing translucent AR waypoint ring floating over the park path!
  const arRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.04, 12, 32), glow('#5CE1E6', 1.8));
  arRing.rotation.x = Math.PI / 2;
  arRing.position.set(0.35, 0.14, -2.4);
  arRing.userData.noOutline = true;
  const arGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), glow('#FFE066', 1.7));
  arGem.position.set(0.35, 1.35, -2.4);
  arGem.userData.noOutline = true;
  park.add(arRing, arGem);

  // ---------------- 5. SUBURBAN FRONT PORCH + SEDAN (X = 600, S34 ad homage)
  const porch = new THREE.Group();
  porch.position.x = PORCH_X;
  porch.visible = false;
  const sLawn = new THREE.Mesh(new THREE.BoxGeometry(34, 0.1, 28), toon(b.ground, {shade: 'soft', rim: 0}));
  sLawn.position.set(0, -0.04, -2);
  sLawn.receiveShadow = true;
  sLawn.userData.noOutline = true;
  const drive = rbox(3.8, 0.04, 16, toon('#92959F', {shade: 'soft', rim: 0}), 0.01);
  drive.position.set(-2.4, 0.025, 2.5);
  drive.userData.noOutline = true;
  const walk = rbox(1.5, 0.04, 7.5, toon('#C8C2B6', {shade: 'soft', rim: 0}), 0.01);
  walk.position.set(0.8, 0.026, 0.2);
  walk.userData.noOutline = true;
  porch.add(sLawn, drive, walk);

  const house = new THREE.Group();
  const hBody = rbox(8.8, 4.2, 5.2, toon('#E9E0CF', {shade: 'soft', rim: 0.35}), 0.04);
  hBody.position.set(1.2, 2.1, -6.2);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(6.9, 2.4, 4), toon('#5C463B', {shade: 'crisp', rim: 0.4}));
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.08, 1, 0.72);
  roof.position.set(1.2, 5.3, -6.2);
  const deck = rbox(5.4, 0.28, 2.1, toon('#9E7D5C', {shade: 'crisp'}), 0.02);
  deck.position.set(0.8, 0.16, -3.2);
  const door = rbox(1.15, 2.25, 0.12, toon('#2E6A73', {shade: 'crisp', rim: 0.6}), 0.02);
  door.position.set(0.8, 1.42, -3.56);
  const pRoof = rbox(5.7, 0.18, 2.35, toon('#F4EFE4', {shade: 'crisp'}), 0.02);
  pRoof.position.set(0.8, 3.05, -3.2);
  for (const px of [-1.6, 3.2]) {
    const col = rbox(0.18, 2.75, 0.18, toon('#F4EFE4', {shade: 'crisp'}), 0.01);
    col.position.set(px, 1.66, -2.35);
    house.add(col);
  }
  house.add(hBody, roof, deck, door, pRoof);
  porch.add(outline(shadows(house), 2.1));
  const hWin = mullionWin(1.5, 1.25, 2, 2, '#F4EFE4');
  hWin.position.set(3.4, 1.85, -3.52);
  porch.add(hWin);
  porch.add(place(tree(b, 6.8, 102, 'broad'), -6.2, -5.8));
  porch.add(place(tree(b, 6.2, 109, 'tall'), 6.6, -5.2));
  // White picket fence, mailbox, bushes, flowers, hanging porch lantern, welcome mat, house number & neighboring houses!
  porch.add(place(fence(4.2, '#F7F3EA', 1.1), 4.0, -0.8));
  porch.add(place(bush(b, 0.85, 111), -1.15, -2.1));
  porch.add(place(bush(b, 0.9, 112), 2.85, -2.1));
  porch.add(place(bush(b, 0.78, 113), 4.3, -2.2));
  porch.add(place(flowerTuft(114), -0.6, -1.75));
  porch.add(place(flowerTuft(115), 2.3, -1.75));
  const wMat = rbox(0.85, 0.03, 0.48, toon('#A87444', {shade: 'crisp'}), 0.01);
  wMat.position.set(0.8, 0.31, -2.65);
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), glow('#FFE4A8', 1.8));
  lantern.position.set(0.8, 2.75, -2.55);
  lantern.userData.noOutline = true;
  const hNum = signPlane(0.42, 0.24, '402', {bg: '#1E2538', fg: '#F4D35E', border: '#FFFFFF', font: 82});
  hNum.position.set(-0.15, 2.15, -3.52);
  const pFern = pottedPlant(0.65, 116);
  pFern.position.set(-0.65, 0.30, -2.45);
  const pFern2 = pottedPlant(0.65, 117);
  pFern2.position.set(2.25, 0.30, -2.45);
  porch.add(outline(wMat, 1.4), lantern, hNum, outline(shadows(pFern), 1.6), outline(shadows(pFern2), 1.6));
  porch.add(place(propHouse(7.2, 4.0, 5.0, '#DCE2E8', '#545F6E'), -10.8, -8.5, 0.08));
  porch.add(place(propHouse(7.2, 4.0, 5.0, '#E8D5C4', '#8E4B3E'), 11.4, -8.5, -0.08));
  const nSuv = car('suv', '#D9A74A', {line: 2.0});
  nSuv.group.position.set(8.6, 0.04, 1.2);
  nSuv.group.rotation.y = Math.PI;
  porch.add(nSuv.group);
  const sedan = car('sedan', '#3A4A63', {line: 2.2});
  sedan.group.position.set(-2.4, 0.04, 1.8);
  sedan.group.rotation.y = Math.PI;
  porch.add(sedan.group);

  return {lounge, lTv, confetti, rehab, rTv, waitrm, park, arRing, arGem, porch, sedan};
}

export type PublicSets = ReturnType<typeof buildPublicSets>;
