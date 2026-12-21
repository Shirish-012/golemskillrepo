// Set A (X = 0): Richly dressed 16:9 GOLDEN HOUR living room used across ~22 shots
// (S1, S2, S6, S13, S20, S21, S33, S42, S49, S52, S54-S57, S62-S64, S69, S78, S81, S84, S85, S91, S93, S94).
import * as THREE from 'three';
import {Biome} from '@kit/theme';
import {bush, fence, house, place, rbox, tree} from '@kit/world/props';
import {canvasTexture, glow, outline, prng, shadows, toon} from '@kit/world/toon';
import {
  TvMode,
  balanceBoard,
  consolePs3,
  consoleWii,
  flatTv,
  kinectBar,
  moveWand,
  wiimote,
  wiiuPad,
} from '../models';
import {buildSofa, mullionWin, pottedPlant, signPlane, wallPoster, woodPlankTex} from '../helpers';
import {ceilingLightStrip, floorShadowStripes, lightBeam, trophy, wallClock} from '../dressing';

export function buildLivingSet(b: Biome) {
  const root = new THREE.Group();
  root.position.x = 0;

  const fTex = woodPlankTex(29);
  fTex.repeat.set(6, 5);
  const lrFloor = new THREE.Mesh(new THREE.BoxGeometry(12, 0.12, 10), toon('#ffffff', {map: fTex, shade: 'soft', rim: 0}));
  lrFloor.position.set(0, -0.04, 0); // top y = 0.02
  lrFloor.receiveShadow = true;
  lrFloor.userData.noOutline = true;
  root.add(lrFloor);

  // Single-texture woven area rug (zero z-fighting!)
  const {tex: rugTex} = canvasTexture(512, 340, ctx => {
    ctx.fillStyle = '#E0D6C3';
    ctx.fillRect(0, 0, 512, 340);
    ctx.strokeStyle = '#3B5972';
    ctx.lineWidth = 24;
    ctx.strokeRect(24, 24, 464, 292);
    ctx.strokeStyle = '#C97B4B';
    ctx.lineWidth = 5;
    ctx.strokeRect(48, 48, 416, 244);
    ctx.fillStyle = 'rgba(59, 89, 114, 0.08)';
    for (let x = 70; x < 450; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 148);
      ctx.lineTo(x + 20, 170);
      ctx.lineTo(x, 192);
      ctx.lineTo(x - 20, 170);
      ctx.closePath();
      ctx.fill();
    }
  });
  const rug = rbox(4.8, 0.026, 3.2, toon('#ffffff', {map: rugTex, shade: 'soft', rim: 0.1}), 0.012);
  rug.position.set(0.15, 0.034, 0.15); // top y = 0.047
  rug.receiveShadow = true;
  root.add(outline(rug, 1.4));

  // Walls, baseboard, crown molding, warm glowing ceiling (zero muddy brown!)
  const wallMat = toon('#E5D8C3', {shade: 'soft', rim: 0.12});
  const trimMat = toon('#F4EFE4', {shade: 'crisp', rim: 0.25});
  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(12.4, 10.4),
    toon('#EDE3D2', {shade: 'soft', emissive: '#D8CBB4', emissiveIntensity: 0.34}),
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, 4.1, 0);
  ceil.userData.noOutline = true;
  root.add(ceil);

  const bwR = new THREE.Mesh(new THREE.BoxGeometry(7.0, 4.1, 0.24), wallMat);
  bwR.position.set(2.5, 2.05, -3.5);
  const bwL = new THREE.Mesh(new THREE.BoxGeometry(1.8, 4.1, 0.24), wallMat);
  bwL.position.set(-5.1, 2.05, -3.5);
  const bwLo = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.05, 0.24), wallMat);
  bwLo.position.set(-2.6, 0.525, -3.5);
  const bwHi = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.95, 0.24), wallMat);
  bwHi.position.set(-2.6, 3.625, -3.5);
  const swL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.1, 10), wallMat);
  swL.position.set(-6.0, 2.05, 0);
  const swR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.1, 10), wallMat);
  swR.position.set(6.0, 2.05, 0);
  const baseboard = new THREE.Mesh(new THREE.BoxGeometry(12, 0.14, 0.05), trimMat);
  baseboard.position.set(0, 0.09, -3.36);
  const crownTrim = new THREE.Mesh(new THREE.BoxGeometry(12, 0.12, 0.08), trimMat);
  crownTrim.position.set(0, 4.02, -3.35);
  for (const m of [bwR, bwL, bwLo, bwHi, swL, swR, baseboard, crownTrim]) {
    m.receiveShadow = true;
    m.userData.noOutline = true;
    root.add(m);
  }

  // Sunlit picture window + trees outside + bronze curtain rod + floor-length pleated curtains
  const win = mullionWin(3.25, 2.15, 3, 2);
  win.position.set(-2.6, 2.1, -3.44);
  root.add(win);
  root.add(place(tree(b, 7.6, 51, 'broad'), -3.5, -9.2));
  root.add(place(tree(b, 6.4, 57, 'tall'), -0.8, -11.2));
  root.add(place(tree(b, 5.2, 63, 'broad'), -6.2, -12.0));
  root.add(place(bush(b, 0.95, 64), -2.2, -6.2));
  root.add(place(bush(b, 0.85, 65), -4.1, -6.6));
  root.add(place(fence(9.5, '#F2EBDC', 1.4), -2.8, -7.2));
  root.add(place(house(5.6, 3.4, 4.2, '#E8DCC8', '#A65D4B'), -5.4, -14.8, 0.18));
  // Subtle volumetric golden sun shafts + raking lavender window shadows across the floor!
  const beam = lightBeam(2.8, 4.6, 4.4, '#FFE5B4', 0.16);
  beam.position.set(-1.85, 1.95, -1.65);
  beam.rotation.set(0.55, 0, -0.32);
  root.add(beam);
  const fShad = floorShadowStripes(7.5, 5.5, 0.14);
  fShad.position.set(-1.1, 0.056, -0.4);
  root.add(fShad);

  const furn = new THREE.Group();
  const bronze = toon('#3A2E26', {shade: 'crisp', rim: 0.6});
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 4.15, 10), bronze);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(-2.6, 3.36, -3.22);
  furn.add(rod);
  for (const fx of [-4.68, -0.52]) {
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), bronze);
    fin.position.set(fx, 3.36, -3.22);
    furn.add(fin);
  }
  const curtMat = toon('#3A5A74', {shade: 'soft', rim: 0.5});
  const curtShade = toon('#2D4960', {shade: 'soft', rim: 0.4});
  for (const cx of [-4.32, -0.88]) {
    for (let p = -1; p <= 1; p++) {
      const pleat = rbox(0.18, 3.24, 0.10 + (p === 0 ? 0.05 : 0), p === 0 ? curtMat : curtShade, 0.05);
      pleat.position.set(cx + p * 0.13, 1.72, -3.24 + (p === 0 ? 0.02 : 0));
      furn.add(pleat);
    }
  }

  // Oak credenza with recessed dark cubby + two drawers
  const oak = toon('#7D5534', {shade: 'crisp', rim: 0.55});
  const oakDark = toon('#4E331E', {shade: 'crisp', rim: 0.45});
  const oakMid = toon('#6A472B', {shade: 'crisp', rim: 0.5});
  const cred = rbox(3.2, 0.58, 0.72, oak, 0.03);
  cred.position.set(1.35, 0.31, -2.92);
  const cubby = rbox(1.18, 0.30, 0.10, oakDark, 0.02);
  cubby.position.set(1.35, 0.31, -2.54);
  for (const dx of [0.22, 2.48]) {
    const dr = rbox(0.82, 0.34, 0.06, oakMid, 0.015);
    dr.position.set(dx, 0.31, -2.55);
    const pull = rbox(0.18, 0.028, 0.04, toon('#D8DDE6', {shade: 'crisp'}), 0.008);
    pull.position.set(dx, 0.33, -2.50);
    furn.add(dr, pull);
  }
  furn.add(cred, cubby);

  const tv = flatTv('tennis', 2.2);
  tv.group.position.set(1.15, 0.60, -2.95);
  root.add(tv.group);

  const sBar = rbox(0.46, 0.032, 0.055, toon('#C8CED8', {shade: 'crisp', rim: 0.6}), 0.008);
  sBar.position.set(1.15, 2.09, -2.90);
  furn.add(sBar);

  const wii = consoleWii({line: 2.0, led: 2.4, shadow: false});
  wii.group.position.set(2.58, 0.60, -2.82);
  wii.group.rotation.y = -0.25;
  root.add(wii.group);

  // Floating oak wall shelf above TV + sunset poster + recessed walnut bookcase
  const shelf = rbox(2.35, 0.08, 0.32, oak, 0.02);
  shelf.position.set(1.32, 2.42, -3.22);
  furn.add(shelf);
  ['#5CE1E6', '#F4F5F8', '#E85D4A', '#F2C230', '#4A6FA5', '#F4F5F8', '#52B788'].forEach((col, i) => {
    const bx = rbox(0.055, 0.28, 0.20, toon(col, {shade: 'crisp'}), 0.008);
    bx.position.set(0.38 + i * 0.082, 2.60, -3.22);
    furn.add(bx);
  });
  const miniPot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.14, 12), toon('#C8724F', {shade: 'crisp'}));
  miniPot.position.set(2.18, 2.53, -3.20);
  const miniLeaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 1), toon('#528850', {shade: 'soft', rim: 0.7}));
  miniLeaf.position.set(2.18, 2.68, -3.20);
  const miniFrame = wallPoster(0.34, 0.40, 1);
  miniFrame.position.set(1.55, 2.66, -3.26);
  miniFrame.rotation.x = -0.08;
  furn.add(miniPot, miniLeaf, miniFrame);

  const poster = wallPoster(0.64, 0.80, 0);
  poster.position.set(2.92, 1.88, -3.35);
  const poster2 = wallPoster(0.52, 0.64, 2);
  poster2.position.set(-0.08, 2.38, -3.35);
  const clock = wallClock(0.24, 4, 20);
  clock.position.set(2.92, 2.66, -3.34);
  // Subtle trailing ivy beads cascading over floating shelf + tiny golden trophy
  const tr = trophy(0.95);
  tr.position.set(1.06, 2.46, -3.22);
  for (let i = 0; i < 4; i++) {
    const iv = new THREE.Mesh(new THREE.SphereGeometry(0.052 - i * 0.006, 8, 6), toon('#4F824C', {shade: 'soft'}));
    iv.position.set(2.26 + Math.sin(i * 1.4) * 0.04, 2.50 - i * 0.085, -3.05);
    furn.add(iv);
  }
  // Cozy woven storage basket with rolled mustard blanket beside the credenza
  const bsk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.36, 16), toon('#C29866', {shade: 'crisp', rim: 0.5}));
  bsk.position.set(3.22, 0.20, -2.75);
  const blnk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.34, 12), toon('#E8B44C', {shade: 'soft'}));
  blnk.position.set(3.20, 0.38, -2.75);
  blnk.rotation.z = 0.25;
  // Light-switch plate + subtle horizontal dado molding along back wall
  const swPlate = rbox(0.09, 0.14, 0.02, trimMat, 0.005);
  swPlate.position.set(-0.62, 1.25, -3.36);
  const dado = new THREE.Mesh(new THREE.BoxGeometry(12, 0.06, 0.04), trimMat);
  dado.position.set(0, 1.05, -3.36);
  dado.userData.noOutline = true;
  root.add(dado);
  furn.add(poster, poster2, clock, tr, bsk, blnk, swPlate);
  root.add(place(ceilingLightStrip(1.6, 0.32, 0.65), 0.2, -1.6, 0, 4.06));

  const bkCase = rbox(1.48, 2.48, 0.48, oakDark, 0.03);
  bkCase.position.set(4.15, 1.26, -3.08);
  furn.add(bkCase);
  const bCols = ['#C94C42', '#3A6289', '#E0AE42', '#4D7D5C', '#7A5C8C', '#E87E45'];
  const bkBackMat = toon('#2D1E13', {shade: 'soft', rim: 0});
  const bkRng = prng(41);
  for (let row = 0; row < 4; row++) {
    const ry = 0.48 + row * 0.50;
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 0.39), bkBackMat);
    hole.position.set(4.15, ry, -2.832);
    hole.userData.noOutline = true;
    furn.add(hole);
    const plank = rbox(1.36, 0.05, 0.44, oak, 0.01);
    plank.position.set(4.15, ry - 0.21, -3.04);
    furn.add(plank);
    for (let bi = 0; bi < 7; bi++) {
      const bh = 0.28 + bkRng() * 0.09;
      const bk = rbox(0.13, bh, 0.28, toon(bCols[(row * 2 + bi) % bCols.length], {shade: 'crisp'}), 0.01);
      bk.position.set(3.64 + bi * 0.17, ry - 0.19 + bh / 2, -2.92);
      furn.add(bk);
    }
  }

  const ficus = pottedPlant(1.05, 12);
  ficus.position.set(-4.35, 0.02, -2.55);
  furn.add(ficus);

  root.add(outline(shadows(furn), 2.0));

  // Separate tiltable floor lamp (so S42 can knock it over!)
  const floorLamp = new THREE.Group();
  floorLamp.position.set(-0.46, 0.02, -2.86);
  const lPole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.030, 1.65, 10), toon('#353A46', {shade: 'crisp'}));
  lPole.position.y = 0.83;
  const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.05, 18), toon('#353A46', {shade: 'crisp'}));
  lBase.position.y = 0.025;
  const lShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.20, 0.32, 0.36, 20),
    toon('#FAF0D7', {shade: 'soft', emissive: '#FFD28A', emissiveIntensity: 0.36}),
  );
  lShade.position.y = 1.70;
  const lBulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), glow('#FFE4A8', 1.15));
  lBulb.position.y = 1.64;
  lBulb.userData.noOutline = true;
  floorLamp.add(lPole, lBase, lShade, lBulb);
  root.add(outline(shadows(floorLamp), 1.9));

  // Separate sofa & coffee table groups (hideable when action needs rug or reverse angle!)
  const sofa = buildSofa('#4B6B7C', '#567A8D', 2.45);
  sofa.position.set(2.95, 0.02, 0.35);
  sofa.rotation.y = -1.08;
  root.add(outline(shadows(sofa), 2.0));

  const coffee = new THREE.Group();
  const cTop = rbox(0.92, 0.06, 0.56, oak, 0.02);
  cTop.position.set(0, 0.36, 0);
  for (const [lx, lz] of [[-0.36, -0.20], [0.36, -0.20], [-0.36, 0.20], [0.36, 0.20]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.34, 8), oakDark);
    leg.position.set(lx, 0.19, lz);
    coffee.add(leg);
  }
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.11, 14), toon('#F6F2E9', {shade: 'crisp', rim: 0.7}));
  mug.position.set(-0.14, 0.445, -0.04);
  coffee.add(cTop, mug);
  coffee.position.set(1.55, 0.02, -0.05);
  coffee.rotation.y = -0.22;
  root.add(outline(shadows(coffee), 1.9));

  // Ceiling fan (visible in S42 fan-hit cut!)
  const fan = new THREE.Group();
  fan.position.set(0.2, 3.65, -0.8);
  const fStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.48, 10), bronze);
  fStem.position.y = 0.24;
  const fHub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.12, 16), bronze);
  const fBlades = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const bl = rbox(0.72, 0.022, 0.16, oak, 0.008);
    bl.position.set(Math.cos(a) * 0.44, 0, Math.sin(a) * 0.44);
    bl.rotation.y = -a;
    fBlades.add(bl);
  }
  fan.add(fStem, fHub, fBlades);
  root.add(outline(shadows(fan), 1.8));

  // ---- Toggleable shot-specific props inside the living room ----
  const carpetRemote = wiimote({line: 2.0, strap: true, led: 0.3});
  carpetRemote.group.position.set(0.15, 0.075, 0.25);
  carpetRemote.group.rotation.set(Math.PI / 2, 0.42, 0);
  carpetRemote.group.scale.setScalar(1.35);
  carpetRemote.group.visible = false;
  root.add(carpetRemote.group);

  const carpetRemote2 = wiimote({line: 1.9, strap: true, led: 0});
  carpetRemote2.group.position.set(-0.55, 0.075, -0.15);
  carpetRemote2.group.rotation.set(Math.PI / 2, -1.1, 0);
  carpetRemote2.group.scale.setScalar(1.3);
  carpetRemote2.group.visible = false;
  root.add(carpetRemote2.group);

  const ps3Cred = consolePs3({line: 2.0});
  ps3Cred.position.set(-0.18, 0.60, -2.82);
  ps3Cred.rotation.y = 0.22;
  ps3Cred.visible = false;
  root.add(ps3Cred);

  const kinectCred = kinectBar({line: 1.9, led: 2.2});
  kinectCred.group.position.set(1.15, 2.08, -2.86);
  kinectCred.group.visible = false;
  root.add(kinectCred.group);

  const boardRug = balanceBoard({line: 2.1, shadow: true});
  boardRug.position.set(-0.35, 0.05, 0.05);
  boardRug.visible = false;
  root.add(boardRug);

  const wiiuCred = wiiuPad({line: 2.0});
  wiiuCred.position.set(-0.08, 0.72, -2.76);
  wiiuCred.rotation.x = -0.35;
  wiiuCred.visible = false;
  root.add(wiiuCred);

  // Subtle gray dust bunnies & unplugged cord for S57 Wii gathering dust!
  const dustGroup = new THREE.Group();
  const dMat = toon('#B7B3AA', {shade: 'soft', transparent: true, opacity: 0.72});
  const dRng = prng(88);
  for (let i = 0; i < 14; i++) {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.025 + dRng() * 0.03, 0), dMat);
    puff.position.set(2.32 + dRng() * 0.56, 0.62 + (i % 3 === 0 ? 0.28 : 0.01), -2.98 + dRng() * 0.34);
    puff.userData.noOutline = true;
    dustGroup.add(puff);
  }
  dustGroup.visible = false;
  root.add(dustGroup);

  // Giant cardboard flat-screen HDTV box for S63 unboxing!
  const bigTvBox = new THREE.Group();
  const cb = rbox(2.15, 1.32, 0.32, toon('#C89F72', {shade: 'crisp', rim: 0.5}), 0.02);
  cb.position.y = 0.68;
  const label = signPlane(1.45, 0.52, 'NEW 55" HDTV', {bg: '#1E2538', fg: '#FFFFFF', border: '#5CE1E6', sub: '1080p FULL HD', font: 64});
  label.position.set(0, 0.72, 0.168);
  bigTvBox.add(outline(shadows(cb), 2.1), label);
  bigTvBox.position.set(0.15, 0.04, 0.15);
  bigTvBox.visible = false;
  root.add(bigTvBox);

  // True recessed 4-walled wooden junk drawer holding two dimmed PS Move wands + lived-in clutter (S81)!
  const openDrawer = new THREE.Group();
  const dwBase = rbox(1.24, 0.06, 0.88, oakDark, 0.01);
  dwBase.position.y = 0.03;
  const dwF = rbox(1.28, 0.28, 0.07, oak, 0.015);
  dwF.position.set(0, 0.15, 0.42);
  const dwHandle = rbox(0.28, 0.04, 0.06, toon('#D8DDE6', {shade: 'crisp', rim: 0.8}), 0.01);
  dwHandle.position.set(0, 0.17, 0.48);
  const dwB = rbox(1.24, 0.24, 0.06, oakMid, 0.01);
  dwB.position.set(0, 0.14, -0.41);
  const dwL = rbox(0.06, 0.24, 0.84, oakMid, 0.01);
  dwL.position.set(-0.59, 0.14, 0);
  const dwR = dwL.clone();
  dwR.position.x = 0.59;
  // Lived-in drawer clutter: printed manual booklet, coiled cable, AA batteries, yellow sticky note, pencil!
  const manual = rbox(0.24, 0.024, 0.30, toon('#F2EFE6', {shade: 'crisp'}), 0.005);
  manual.position.set(0.0, 0.075, -0.18);
  manual.rotation.y = 0.12;
  const manCover = signPlane(0.21, 0.27, 'MANUAL', {bg: '#23395B', fg: '#FFFFFF', border: '#5CE1E6', sub: 'QUICK START', font: 60});
  manCover.rotation.set(-Math.PI / 2, 0, 0.12);
  manCover.position.set(0.0, 0.090, -0.18);
  const sticky = rbox(0.14, 0.012, 0.14, toon('#FFE066', {shade: 'soft'}), 0.002);
  sticky.position.set(0.40, 0.072, 0.20);
  sticky.rotation.y = -0.28;
  const cable = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.014, 8, 22), toon('#262B36', {shade: 'crisp'}));
  cable.rotation.x = Math.PI / 2;
  cable.position.set(-0.42, 0.08, -0.22);
  const bat1 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.11, 10), toon('#E8A838', {shade: 'crisp'}));
  bat1.rotation.set(0, 0.4, Math.PI / 2);
  bat1.position.set(-0.08, 0.08, 0.16);
  const bat2 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.11, 10), toon('#2C3344', {shade: 'crisp'}));
  bat2.rotation.set(0, -0.5, Math.PI / 2);
  bat2.position.set(0.02, 0.08, 0.23);
  const pencil = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.30, 8), toon('#F2C230', {shade: 'crisp'}));
  pencil.rotation.set(0, 0.18, Math.PI / 2);
  pencil.position.set(-0.14, 0.074, 0.29);
  // Both PS Move wands tucked flat & antiparallel completely inside the recessed drawer (inner z = -0.38..+0.385, x = -0.56..+0.56)!
  const m1 = moveWand('#B48AE0', {line: 2.0, glow: 0.95});
  m1.group.position.set(-0.38, 0.12, 0.22);
  m1.group.rotation.set(-Math.PI / 2, 0, -0.38);
  m1.group.scale.setScalar(1.04);
  const m2 = moveWand('#68C8E0', {line: 2.0, glow: 0.88});
  m2.group.position.set(0.38, 0.12, -0.22);
  m2.group.rotation.set(Math.PI / 2, 0, 0.42);
  m2.group.scale.setScalar(1.04);
  const dwParts = new THREE.Group();
  dwParts.add(dwBase, dwF, dwHandle, dwB, dwL, dwR, manual, sticky, cable, bat1, bat2, pencil);
  openDrawer.add(outline(shadows(dwParts), 1.8), manCover, m1.group, m2.group);
  openDrawer.position.set(0.15, 0.05, 0.15);
  openDrawer.visible = false;
  root.add(openDrawer);

  // Hero flying remote + 4 crisp snap-burst spark shards (S1, S42, S91)
  const flyRemote = wiimote({line: 2.3, strap: true, led: 2.5});
  flyRemote.group.scale.setScalar(1.55);
  flyRemote.group.visible = false;
  root.add(flyRemote.group);
  const snapSparks = new THREE.Group();
  const sparkMat = glow('#FFF4C2', 1.6);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.11, 4), sparkMat);
    sp.position.set(Math.cos(a) * 0.11, Math.sin(a) * 0.11, 0);
    sp.rotation.z = a - Math.PI / 2;
    sp.userData.noOutline = true;
    snapSparks.add(sp);
  }
  snapSparks.visible = false;
  root.add(snapSparks);

  const resetProps = (mode: TvMode = 'tennis') => {
    tv.setMode(mode);
    tv.group.scale.setScalar(1);
    tv.group.position.set(1.15, 0.60, -2.95);
    wii.group.visible = true;
    wii.setLed(mode === 'off' ? 0 : 1);
    floorLamp.rotation.set(0, 0, 0);
    lShade.material.emissiveIntensity = 0.36;
    lBulb.visible = true;
    sofa.visible = true;
    sofa.position.set(2.95, 0.02, 0.35);
    sofa.rotation.y = -1.08;
    coffee.visible = true;
    fan.rotation.set(0, 0, 0);
    carpetRemote.group.visible = false;
    carpetRemote2.group.visible = false;
    ps3Cred.visible = false;
    kinectCred.group.visible = false;
    boardRug.visible = false;
    wiiuCred.visible = false;
    dustGroup.visible = false;
    bigTvBox.visible = false;
    openDrawer.visible = false;
    flyRemote.group.visible = false;
    snapSparks.visible = false;
  };

  return {
    root,
    tv,
    wii,
    floorLamp,
    lShade,
    lBulb,
    sofa,
    coffee,
    fan,
    fBlades,
    carpetRemote,
    carpetRemote2,
    ps3Cred,
    kinectCred,
    boardRug,
    wiiuCred,
    dustGroup,
    bigTvBox,
    openDrawer,
    flyRemote,
    snapSparks,
    resetProps,
  };
}

export type LivingSet = ReturnType<typeof buildLivingSet>;
