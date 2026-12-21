// Set D: Stages, News Desk, Boardroom, Gallery Studio & Neon VR Arena
//  - keynote (X = 1320): Press conference stage (TGS 2005, E3 2007, 2010, 2012, 2013, 2017)
//  - news    (X = 1440): TV news anchor studio desk (S24)
//  - boardrm (X = 1560): Dark dramatic boardroom SONY & MICROSOFT (S45)
//  - studio  (X = 1680): Architectural golden-hour gallery pedestal (S7, S16, S23, S26, S30, S31, S43, S58, S73, S82, S83, S88, S90)
//  - vrArena (X = 1800): Stylized neon rhythm VR stage with glowing sabers & flying blocks (S87)
import * as THREE from 'three';
import {rbox} from '@kit/world/props';
import {canvasTexture, glow, outline, prng, shadows, toon} from '@kit/world/toon';
import {
  CYAN,
  balanceBoard,
  blockyAvatar,
  console360,
  consoleBox,
  consoleGameCube,
  consolePs3,
  consoleWii,
  goldCoin,
  kinectBar,
  moveWand,
  smartphone,
  switchConsole,
  vrController,
  wiimote,
  wiiuPad,
} from '../models';
import {buildBoxRoom, nameplate, pottedPlant, signPlane, tileTex} from '../helpers';
import {
  blueprintPoster,
  ceilingLightStrip,
  chartPoster,
  floorShadowStripes,
  lightBeam,
  pottedPalm,
  skylinePanel,
  slatWallTex,
  wallClock,
  worldMapBackdrop,
} from '../dressing';

export const KEYNOTE_X = 1320;
export const NEWS_X = 1440;
export const BOARDRM_X = 1560;
export const STUDIO_X = 1680;
export const VR_X = 1800;

export function buildStageSets() {
  // ---------------- 1. KEYNOTE PRESS STAGE (X = 1320)
  const keynote = new THREE.Group();
  keynote.position.x = KEYNOTE_X;
  keynote.visible = false;
  const kFloor = new THREE.Mesh(new THREE.BoxGeometry(20, 0.14, 16), toon('#1D2230', {shade: 'crisp', rim: 0.25}));
  kFloor.position.set(0, -0.05, 0);
  kFloor.receiveShadow = true;
  kFloor.userData.noOutline = true;
  const kBack = new THREE.Mesh(new THREE.PlaneGeometry(24, 12), toon('#141824', {shade: 'soft', emissive: '#182034', emissiveIntensity: 0.28}));
  kBack.position.set(0, 5.5, -5.2);
  kBack.userData.noOutline = true;
  const riser = rbox(9.5, 0.42, 4.4, toon('#252C3E', {shade: 'crisp', rim: 0.75}), 0.03);
  riser.position.set(0, 0.23, -1.6);
  const rimStrip = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.06, 0.06), glow(CYAN, 2.0));
  rimStrip.position.set(0, 0.44, 0.62);
  rimStrip.userData.noOutline = true;
  const kFrame = rbox(8.4, 4.1, 0.18, toon('#2C3448', {shade: 'crisp', rim: 0.6}), 0.03);
  kFrame.position.set(0, 2.85, -4.65);
  keynote.add(kFloor, kBack, outline(shadows(riser), 2.1), rimStrip, outline(shadows(kFrame), 2.0));
  // Overhead steel lighting truss, glowing spotlight cans, angled volumetric light beams, side LED wings, speaker stacks & silhouette audience!
  const truss = rbox(12.8, 0.28, 0.28, toon('#2B3242', {shade: 'crisp', rim: 0.7}), 0.02);
  truss.position.set(0, 5.15, -2.2);
  const kRig = new THREE.Group();
  kRig.add(truss);
  const kBeams: THREE.Mesh[] = [];
  for (let i = -2; i <= 2; i++) {
    const sx = i * 2.35;
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.34, 12), toon('#1D222E', {shade: 'crisp'}));
    can.position.set(sx, 4.92, -2.2);
    can.rotation.z = -i * 0.16;
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.15, 12), glow('#E8F6FF', 2.6));
    lens.position.set(sx, 4.74, -2.18);
    lens.rotation.x = Math.PI / 2;
    lens.userData.noOutline = true;
    kRig.add(can, lens);
    if (i !== 0) {
      const bm = lightBeam(0.32, 2.5, 5.4, '#8CE8FF', 0.08);
      bm.position.set(sx * 0.58, 2.25, -2.2);
      bm.rotation.z = i * 0.22;
      keynote.add(bm);
      kBeams.push(bm);
    }
  }
  // Flanking speaker stacks & vertical glowing LED accent side-wings
  const kWings: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const spk = rbox(0.85, 1.85, 0.78, toon('#1B202C', {shade: 'crisp', rim: 0.65}), 0.03);
    spk.position.set(s * 4.55, 1.36, -3.55);
    kRig.add(spk);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.85, 0.08), glow(CYAN, 1.8).clone());
    wing.position.set(s * 4.68, 2.85, -4.45);
    wing.userData.noOutline = true;
    keynote.add(wing);
    kWings.push(wing);
    const wing2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.25, 0.08), glow(CYAN, 1.2).clone());
    wing2.position.set(s * 5.12, 2.85, -4.45);
    wing2.userData.noOutline = true;
    keynote.add(wing2);
    kWings.push(wing2);
  }
  // Foreground silhouette audience heads along lower edge (instant live-event atmosphere!)
  const audMat = toon('#121622', {shade: 'soft', rim: 0.45});
  for (let i = 0; i < 13; i++) {
    const ax = -4.2 + i * 0.7 + ((i * 19) % 5) * 0.06;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), audMat);
    head.position.set(ax, 0.78 + (i % 3) * 0.08, 1.50 + (i % 2) * 0.25);
    head.userData.noOutline = true;
    keynote.add(head);
    if (i === 3 || i === 8 || i === 10) {
      const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.11), glow('#D8F2FF', 1.2));
      ph.position.set(ax + 0.15, 0.98, 1.38);
      ph.userData.noOutline = true;
      keynote.add(ph);
    }
  }
  keynote.add(outline(kRig, 1.6));

  // Big dynamic keynote screen banner
  const kScreen = signPlane(7.9, 3.6, 'TOKYO GAME SHOW · 2005', {
    bg: '#101828',
    fg: '#FFFFFF',
    border: CYAN,
    sub: 'A NEW WAY TO PLAY',
    font: 64,
    emissive: 0.85,
  });
  kScreen.position.set(0, 2.85, -4.52);
  keynote.add(kScreen);
  const setKeynoteScreen = (title: string, sub: string, border = CYAN, bg = '#101828') => {
    const fresh = signPlane(7.9, 3.6, title, {bg, fg: '#FFFFFF', border, sub, font: 48, emissive: 0.85});
    kScreen.material = fresh.material;
    rimStrip.material.color.set(border).multiplyScalar(2.0);
    kWings.forEach(w => (w.material as THREE.MeshBasicMaterial).color.set(border).multiplyScalar(1.8));
    kBeams.forEach(b => (b.material as THREE.MeshToonMaterial).emissive.set(border));
  };

  // Toggleable keynote stage props
  const kBoard = balanceBoard({line: 2.2, shadow: true});
  kBoard.position.set(0, 0.46, -1.0);
  kBoard.scale.setScalar(1.25);
  kBoard.visible = false;
  const kPed = rbox(1.1, 0.85, 0.85, toon('#3A4560', {shade: 'crisp', rim: 0.85}), 0.03);
  kPed.position.set(0, 0.86, -1.2);
  kPed.visible = false;
  const kMove = moveWand('#FF4CA8', {line: 2.3, glow: 2.6});
  kMove.group.position.set(0, 1.32, -1.2);
  kMove.group.scale.setScalar(1.85);
  kMove.group.visible = false;
  const kKinect = kinectBar({line: 2.3, led: 2.4});
  kKinect.group.position.set(0, 1.32, -1.2);
  kKinect.group.scale.setScalar(1.85);
  kKinect.group.visible = false;
  const kWiiu = wiiuPad({line: 2.3});
  kWiiu.position.set(0, 1.48, -1.2);
  kWiiu.scale.setScalar(1.9);
  kWiiu.visible = false;
  const kXbone = consoleBox('XBOX ONE', '#1C2029', '#52E048', 0.78, 0.52, 0.34, 2.2);
  kXbone.position.set(-0.48, 1.56, -1.2);
  kXbone.visible = false;
  keynote.add(kBoard, outline(shadows(kPed), 2.0), kMove.group, kKinect.group, kWiiu, kXbone);

  // ---------------- 2. TV NEWS DESK (X = 1440, S24)
  const news = new THREE.Group();
  news.position.x = NEWS_X;
  news.visible = false;
  news.add(buildBoxRoom(12, 4.0, 9, '#1B2D4E', tileTex('#253A63', 'rgba(92,225,230,0.12)', 64), '#253A63', '#23365A').group);
  const nDesk = rbox(3.4, 0.88, 1.05, toon('#F0F2F6', {shade: 'crisp', rim: 0.7}), 0.04);
  nDesk.position.set(0, 0.46, -0.35);
  const nStrip = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.14, 0.06), glow('#E84855', 1.6));
  nStrip.position.set(0, 0.62, 0.20);
  nStrip.userData.noOutline = true;
  const nSign = signPlane(3.1, 0.48, 'EVENING TECH NEWS', {bg: '#B3263A', fg: '#FFFFFF', border: '#FFFFFF', font: 60, emissive: 0.72});
  nSign.position.set(0, 0.34, 0.20);
  const nOts = signPlane(1.9, 1.35, '"Wii"', {bg: '#142038', fg: '#FFFFFF', border: CYAN, sub: 'NEW CONSOLE NAME', font: 88, emissive: 0.8});
  nOts.position.set(1.55, 1.75, -2.6);
  const nPaper = rbox(0.42, 0.02, 0.30, toon('#FFFFFF', {shade: 'crisp'}), 0.004);
  nPaper.position.set(0, 0.915, -0.22);
  // Sweeping glowing world-map studio backdrop, flanking acoustic wood slats, mini left screen, desk mic & mug, overhead strip lights!
  const nMap = worldMapBackdrop(8.2, 3.1);
  nMap.position.set(0, 2.05, -4.25);
  const nSlat = slatWallTex('#3D4E6E', '#17233B');
  nSlat.repeat.set(2, 3);
  for (const sx of [-4.8, 4.8]) {
    const col = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 3.8), toon('#ffffff', {map: nSlat, shade: 'soft'}));
    col.position.set(sx, 1.9, -4.20);
    col.userData.noOutline = true;
    news.add(col);
  }
  const nLeft = signPlane(1.28, 0.86, 'LIVE', {bg: '#B3263A', fg: '#FFFFFF', border: '#FFFFFF', sub: 'TECH DESK · 2006', font: 72, emissive: 0.78});
  nLeft.position.set(-1.24, 1.85, -2.75);
  const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 8), toon('#1D212B', {shade: 'crisp'}));
  mic.position.set(-0.32, 1.02, -0.18);
  mic.rotation.z = -0.35;
  const nMug = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.11, 12), toon('#F7F5F0', {shade: 'crisp'}));
  nMug.position.set(0.45, 0.96, -0.20);
  news.add(nMap, nLeft, outline(shadows(nDesk), 2.1), nStrip, nSign, nOts, outline(nPaper, 1.4), outline(mic, 1.4), outline(nMug, 1.4));
  news.add(ceilingLightStrip(2.8, 0.28, 0.75).translateY(3.92).translateZ(-1.5));

  // ---------------- 3. DARK BOARDROOM (X = 1560, S45)
  const boardrm = new THREE.Group();
  boardrm.position.x = BOARDRM_X;
  boardrm.visible = false;
  boardrm.add(buildBoxRoom(13, 4.2, 10, '#222836', tileTex('#2E3444', 'rgba(255,255,255,0.06)', 64), '#2E3444', '#2A3040').group);
  const brTbl = rbox(4.8, 0.14, 2.0, toon('#1C2029', {shade: 'crisp', rim: 0.75}), 0.04);
  brTbl.position.set(0, 0.78, -1.2);
  const brBase = rbox(3.2, 0.72, 0.95, toon('#151820', {shade: 'crisp'}), 0.03);
  brBase.position.set(0, 0.38, -1.2);
  const brSony = signPlane(1.12, 0.36, 'SONY', {bg: '#171C28', fg: '#FFFFFF', border: '#E85D68', font: 76, emissive: 0.82});
  brSony.position.set(-1.35, 1.04, -1.05);
  const brMs = signPlane(1.12, 0.36, 'MICROSOFT', {bg: '#171C28', fg: '#FFFFFF', border: '#64E05A', font: 60, emissive: 0.82});
  brMs.position.set(1.35, 1.04, -1.05);
  const brScr = signPlane(5.2, 1.9, '101M+ SOLD', {bg: '#111622', fg: CYAN, border: CYAN, sub: 'COMPETITOR REPORT · WII', font: 76, emissive: 0.75});
  brScr.position.set(0, 2.55, -4.65);
  // Warm acoustic walnut wood-slat paneling + twin floor-to-ceiling twilight city-skyline glass windows + executive chairs + laptops + pendant lamp!
  const bSlat = slatWallTex('#4A3424', '#1E140D');
  bSlat.repeat.set(4, 3);
  const bPanel = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 3.8), toon('#ffffff', {map: bSlat, shade: 'soft'}));
  bPanel.position.set(0, 1.95, -4.82);
  bPanel.userData.noOutline = true;
  boardrm.add(bPanel);
  for (const wx of [-4.45, 4.45]) {
    const sky = skylinePanel(3.2, 3.4, wx > 0 ? 45 : 46, false);
    sky.position.set(wx, 2.0, -4.80);
    boardrm.add(sky);
    for (const mx of [-1.0, 0, 1.0]) {
      const mul = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.4, 0.08), toon('#1D222E', {shade: 'crisp'}));
      mul.position.set(wx + mx, 2.0, -4.74);
      boardrm.add(mul);
    }
  }
  const brDress = new THREE.Group();
  for (const cx of [-1.35, 1.35]) {
    const chBack = rbox(0.68, 1.15, 0.14, toon('#2B3140', {shade: 'crisp', rim: 0.7}), 0.05);
    chBack.position.set(cx, 1.05, -2.92);
    const lap = rbox(0.42, 0.03, 0.30, toon('#CFD5E0', {shade: 'crisp'}), 0.008);
    lap.position.set(cx, 0.87, -1.62);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.10, 12), toon('#FAF6EE', {shade: 'crisp'}));
    cup.position.set(cx * 0.65, 0.90, -1.45);
    brDress.add(chBack, lap, cup);
  }
  const brPalm = pottedPalm(1.1);
  brPalm.position.set(-4.2, 0.02, -3.5);
  brDress.add(brPalm);
  boardrm.add(outline(shadows(brTbl), 2.1), outline(shadows(brBase), 2.0), outline(shadows(brDress), 1.8), brSony, brMs, brScr);
  boardrm.add(ceilingLightStrip(3.6, 0.22, 0.75).translateY(3.85).translateZ(-1.2));

  // ---------------- 4. ARCHITECTURAL GALLERY STUDIO (X = 1680)
  const studio = new THREE.Group();
  studio.position.x = STUDIO_X;
  studio.visible = false;
  const stFloorTex = tileTex('#CFC5B4', 'rgba(72,62,52,0.16)', 64);
  stFloorTex.repeat.set(6, 5);
  const stFloor = new THREE.Mesh(new THREE.BoxGeometry(24, 0.12, 18), toon('#ffffff', {map: stFloorTex, shade: 'soft', rim: 0}));
  stFloor.position.set(0, -0.04, 0);
  stFloor.receiveShadow = true;
  stFloor.userData.noOutline = true;
  const stBack = new THREE.Mesh(
    new THREE.PlaneGeometry(32, 20),
    toon('#DCD2C0', {shade: 'soft', emissive: '#D0C2AC', emissiveIntensity: 0.22}).clone(),
  );
  stBack.position.set(0, 2.5, -5.2);
  stBack.userData.noOutline = true;
  studio.add(stFloor, stBack);

  const stArch = new THREE.Group();
  const ribMat = toon('#CBBFA9', {shade: 'soft', rim: 0.25});
  for (let rx = -8.4; rx <= 8.4; rx += 0.8) {
    const rib = rbox(0.24, 7.2, 0.22, ribMat, 0.04);
    rib.position.set(rx, 3.6, -5.05);
    stArch.add(rib);
  }
  const stBase = rbox(20, 0.28, 0.35, toon('#8F8372', {shade: 'crisp'}), 0.02);
  stBase.position.set(0, 0.16, -4.95);
  stArch.add(stBase);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(2.15, 48), toon('#F2E9D6', {shade: 'soft', emissive: '#F2E5C8', emissiveIntensity: 0.35}));
  halo.position.set(0, 1.85, -4.75);
  halo.userData.noOutline = true;
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(2.18, 0.055, 10, 56), toon('#364156', {shade: 'crisp', rim: 0.6}));
  haloRing.position.set(0, 1.85, -4.72);
  // Inner brass accent ring + overhead gallery track-light bar + 4 framed retro gaming blueprint posters + floor inlay + soft sunbeams!
  const haloInner = new THREE.Mesh(new THREE.TorusGeometry(1.94, 0.022, 8, 56), toon('#C99A3E', {shade: 'crisp', rim: 0.7}));
  haloInner.position.set(0, 1.85, -4.70);
  const trackBar = rbox(10.2, 0.09, 0.12, toon('#272E3E', {shade: 'crisp'}), 0.01);
  trackBar.position.set(0, 4.15, -1.8);
  stArch.add(trackBar);
  for (const tx of [-3.6, -1.8, 0, 1.8, 3.6]) {
    const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 0.22, 10), toon('#272E3E', {shade: 'crisp'}));
    hd.position.set(tx, 3.98, -1.8);
    stArch.add(hd);
  }
  const bp1 = blueprintPoster(0.92, 1.18, 'remote');
  bp1.position.set(-4.45, 2.35, -4.82);
  const bp2 = blueprintPoster(0.92, 1.18, 'console');
  bp2.position.set(4.45, 2.35, -4.82);
  const bp3 = blueprintPoster(0.86, 1.08, 'pad');
  bp3.position.set(-2.95, 2.75, -4.82);
  const bp4 = blueprintPoster(0.86, 1.08, 'switch');
  bp4.position.set(2.95, 2.75, -4.82);
  stArch.add(bp1, bp2, bp3, bp4);
  const stInlay = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.78, 48), toon('#9E8E78', {shade: 'soft', side: THREE.DoubleSide}));
  stInlay.rotation.x = -Math.PI / 2;
  stInlay.position.set(0, 0.03, 0);
  stInlay.userData.noOutline = true;
  const stShad = floorShadowStripes(12, 8, 0.12);
  stShad.position.set(0, 0.038, 0);
  studio.add(halo, haloRing, haloInner, stInlay, stShad);
  // Subtle dusk twilight skyline backdrop windows (visible ONLY in dark overlay mode so S11/S25/S58/S59/S64/S75 never float in a blank void!)
  const darkSky = skylinePanel(18, 9.5, 59, true);
  (darkSky.material as THREE.MeshToonMaterial).emissiveIntensity = 0.50;
  darkSky.position.set(0, 2.2, -5.08);
  darkSky.visible = false;
  const darkRing = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.04, 10, 56), glow(CYAN, 0.68));
  darkRing.position.set(0, 1.85, -4.72);
  darkRing.userData.noOutline = true;
  darkRing.visible = false;
  studio.add(darkSky, darkRing);
  for (const px of [-3.6, 3.6]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 5.2, 18), toon('#B9AD98', {shade: 'crisp', rim: 0.45}));
    col.position.set(px, 2.6, -3.4);
    stArch.add(col);
    const pl = pottedPlant(0.88, px > 0 ? 9 : 14);
    pl.position.set(px * 0.82, 0.02, -2.55);
    const pm = pottedPalm(1.1);
    pm.position.set(px * 1.38, 0.02, -1.65);
    stArch.add(pl, pm);
  }
  studio.add(outline(shadows(stArch), 1.6));

  const ped = new THREE.Group();
  const pedBox = rbox(2.95, 0.64, 1.12, toon('#272E3E', {shade: 'crisp', rim: 0.65}), 0.04);
  pedBox.position.set(0, 0.34, 0);
  const pedTop = rbox(3.08, 0.07, 1.24, toon('#ECE3D2', {shade: 'crisp', rim: 0.5}), 0.02);
  pedTop.position.set(0, 0.69, 0);
  ped.add(outline(shadows(pedBox), 2.1), outline(shadows(pedTop), 2.1));
  studio.add(ped);

  // Trio nameplates
  const trioPlates = new THREE.Group();
  const npPs3 = nameplate('PS3', 'SONY · 2006', '#E85D68');
  npPs3.position.set(-0.84, 0.34, 0.575);
  const npWii = nameplate('WII', 'NINTENDO · $249', CYAN);
  npWii.position.set(0.0, 0.34, 0.575);
  const np360 = nameplate('XBOX 360', 'MICROSOFT · 2005', '#74E86B');
  np360.position.set(0.84, 0.34, 0.575);
  trioPlates.add(npPs3, npWii, np360);
  studio.add(trioPlates);

  // Studio hero props (all hidden by default via clearStudio())
  const sPs3 = consolePs3({line: 2.3, shadow: true});
  const sWii = consoleWii({line: 2.3, led: 2.6, shadow: true});
  const s360 = console360({line: 2.3, shadow: true});
  const sGc = consoleGameCube({line: 2.3, shadow: true});
  const sRem = wiimote({line: 2.3, strap: true, led: 2.5});
  const sRem2 = wiimote({line: 2.3, strap: true, led: 0.5});
  const sSwitch = switchConsole({line: 2.3});
  const sVr = vrController({line: 2.3});
  const sWiiu = wiiuPad({line: 2.3});
  const sKinect = kinectBar({line: 2.2, led: 0});
  const sMove = moveWand('#FF52A8', {line: 2.2, glow: 0.6});
  const sPhone = smartphone('home', 1.85, 2.1);
  const sPhoneRace = smartphone('race', 2.0, 2.1);
  const sBlocky = blockyAvatar();
  const sWiiBox = consoleBox('WII', '#F5F7FA', CYAN, 0.92, 0.64, 0.32, 2.2);
  const coins: THREE.Group[] = [];
  for (let i = 0; i < 10; i++) {
    const c = goldCoin(0.14);
    c.visible = false;
    studio.add(c);
    coins.push(c);
  }
  // Exploded teardown cubes (S30 PS3 internals) + strap thick/thin comparison (S43)
  const parts: THREE.Mesh[] = [];
  const pCols = ['#457B59', '#3A4150', '#B58938', '#C8CFD8', '#2C3448'];
  for (let i = 0; i < 5; i++) {
    const m = rbox(0.32, 0.08 + (i % 2) * 0.08, 0.28, toon(pCols[i], {shade: 'crisp', rim: 0.7}), 0.01);
    m.visible = false;
    studio.add(outline(shadows(m), 1.8));
    parts.push(m);
  }
  // Thick replacement wrist strap loop (S43)
  const strapComp = new THREE.Group();
  const thinCord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.0, 10), toon('#E85D68', {shade: 'crisp'}));
  thinCord.position.set(-0.65, 1.35, 0);
  const thickCord = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 1.0, 12), toon(CYAN, {shade: 'crisp'}));
  thickCord.position.set(0.65, 1.35, 0);
  const lblOld = nameplate('OLD · 2006', 'THIN STRAP', '#E85D68');
  lblOld.position.set(-0.65, 0.34, 0.575);
  const lblNew = nameplate('REPLACEMENT', 'THICKER STRAP', CYAN);
  lblNew.position.set(0.65, 0.34, 0.575);
  strapComp.add(outline(thinCord, 1.8), outline(thickCord, 2.0), lblOld, lblNew);
  strapComp.visible = false;
  studio.add(strapComp);

  // Subtle translucent halo prop silhouettes for S23 (sword blade / tennis racket / steering wheel)
  const swordBlade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, 0.02), glow(CYAN, 1.4));
  swordBlade.visible = false;
  const racketHoop = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 10, 28), glow('#FFE066', 1.4));
  racketHoop.scale.set(0.85, 1.15, 1);
  racketHoop.visible = false;
  const wheelHoop = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 12, 32), toon('#F7F8FB', {shade: 'crisp', rim: 0.9}));
  wheelHoop.visible = false;
  studio.add(swordBlade, racketHoop, outline(wheelHoop, 2.0));

  const allStudioProps: THREE.Object3D[] = [
    sPs3, sWii.group, s360, sGc, sRem.group, sRem2.group, sSwitch.group, sVr, sWiiu,
    sKinect.group, sMove.group, sPhone, sPhoneRace, sBlocky, sWiiBox,
  ];
  allStudioProps.forEach(o => studio.add(o));

  const clearStudio = (showPed = true, dark = false) => {
    ped.visible = showPed;
    trioPlates.visible = false;
    strapComp.visible = false;
    swordBlade.visible = false;
    racketHoop.visible = false;
    wheelHoop.visible = false;
    allStudioProps.forEach(o => {
      o.visible = false;
      o.scale.setScalar(1);
      o.rotation.set(0, 0, 0);
    });
    coins.forEach(c => (c.visible = false));
    parts.forEach(p => (p.visible = false));
    stBack.material.color.set(dark ? '#141828' : '#DCD2C0');
    stBack.material.emissive.set(dark ? '#101628' : '#D0C2AC');
    stArch.visible = !dark;
    halo.visible = !dark;
    haloRing.visible = !dark;
    haloInner.visible = !dark;
    stInlay.visible = !dark;
    stShad.visible = !dark;
    stFloor.visible = !dark;
    darkSky.visible = dark;
    darkRing.visible = dark;
  };
  clearStudio();

  // ---------------- 5. NEON VR RHYTHM ARENA (X = 1800, S87)
  const vrArena = new THREE.Group();
  vrArena.position.x = VR_X;
  vrArena.visible = false;
  const {tex: vrGridTex} = canvasTexture(512, 512, ctx => {
    ctx.fillStyle = '#0F0D22';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(92, 225, 230, 0.38)';
    ctx.lineWidth = 4;
    for (let i = 0; i <= 512; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
  });
  vrGridTex.wrapS = vrGridTex.wrapT = THREE.RepeatWrapping;
  vrGridTex.repeat.set(6, 10);
  const vFloorMat = toon('#ffffff', {map: vrGridTex, shade: 'soft', emissive: '#ffffff', emissiveIntensity: 0.72});
  vFloorMat.emissiveMap = vrGridTex;
  const vFloor = new THREE.Mesh(new THREE.BoxGeometry(20, 0.1, 32), vFloorMat);
  vFloor.position.set(0, -0.04, -8);
  vFloor.userData.noOutline = true;
  const vBack = new THREE.Mesh(new THREE.PlaneGeometry(28, 16), toon('#0D0B1D', {shade: 'soft', emissive: '#120E2A', emissiveIntensity: 0.5}));
  vBack.position.set(0, 7, -16);
  vBack.userData.noOutline = true;
  vrArena.add(vFloor, vBack);
  // Flanking pulsing neon audio-equalizer towers + distant glowing stars!
  const eqTowers: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const col = (i + (s > 0 ? 1 : 0)) % 2 === 0 ? CYAN : '#FF4D94';
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.0, 0.42), glow(col, 1.9));
      bar.position.set(s * (3.1 + i * 0.65), 1.2, -5.5 - i * 1.4);
      bar.userData.noOutline = true;
      vrArena.add(bar);
      eqTowers.push(bar);
    }
  }
  const sRng = prng(87);
  for (let i = 0; i < 28; i++) {
    const st = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 4), glow(i % 2 ? '#FFFFFF' : CYAN, 1.8));
    st.position.set((sRng() - 0.5) * 14, 1.2 + sRng() * 5.2, -3 - sRng() * 12);
    st.userData.noOutline = true;
    vrArena.add(st);
  }
  // Glowing neon perspective arches & lane rails
  for (let i = 0; i < 6; i++) {
    const col = i % 2 === 0 ? CYAN : '#FF4D94';
    const arch = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.06, 8, 4, Math.PI), glow(col, 1.8));
    arch.position.set(0, 0.1, -2 - i * 2.4);
    arch.userData.noOutline = true;
    vrArena.add(arch);
  }
  const saberL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.55, 12), glow('#FF4D94', 2.4));
  saberL.position.set(-0.65, 1.15, 0.4);
  saberL.rotation.set(0.75, 0, -0.45);
  saberL.userData.noOutline = true;
  const saberR = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.55, 12), glow(CYAN, 2.4));
  saberR.position.set(0.65, 1.15, 0.4);
  saberR.rotation.set(0.75, 0, 0.45);
  saberR.userData.noOutline = true;
  vrArena.add(saberL, saberR);
  const vrBlocks: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const isCyan = i % 2 === 0;
    const blk = rbox(0.55, 0.55, 0.55, toon(isCyan ? CYAN : '#FF4D94', {shade: 'crisp', emissive: isCyan ? CYAN : '#FF4D94', emissiveIntensity: 1.25}), 0.06);
    blk.position.set(isCyan ? 0.65 : -0.65, 1.15 + (i % 3) * 0.42, -2.5 - i * 1.9);
    vrArena.add(outline(blk, 2.0));
    vrBlocks.push(blk);
  }
  const updateVr = (t: number) => {
    vrBlocks.forEach((b, i) => {
      const z = -((((-t * 5.2 + i * 2.1) % 14) + 14) % 14) - 0.6;
      b.position.z = z;
      b.visible = z < -0.75;
    });
    eqTowers.forEach((bar, i) => {
      const h = 1.2 + Math.abs(Math.sin(t * 5.5 + i * 1.1)) * 2.8;
      bar.scale.y = h;
      bar.position.y = h / 2;
    });
    saberL.rotation.z = -0.45 + Math.sin(t * 7) * 0.55;
    saberR.rotation.z = 0.45 - Math.cos(t * 7) * 0.55;
  };

  return {
    keynote, setKeynoteScreen, kBoard, kPed, kMove, kKinect, kWiiu, kXbone,
    news,
    boardrm,
    studio, ped, trioPlates, clearStudio,
    sPs3, sWii, s360, sGc, sRem, sRem2, sSwitch, sVr, sWiiu, sKinect, sMove, sPhone, sPhoneRace, sBlocky, sWiiBox,
    coins, parts, strapComp, swordBlade, racketHoop, wheelHoop,
    vrArena, updateVr,
  };
}

export type StageSets = ReturnType<typeof buildStageSets>;
