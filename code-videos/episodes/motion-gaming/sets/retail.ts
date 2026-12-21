// Set C: Retail, Thrift, Garage Sale & Rainy Alley
//  - storeExt (X = 720): Game store storefront + sidewalk + queue + camping tents (S14, S28, S37)
//  - storeInt (X = 840): Retail interior aisles: normal / empty / shovelware / wiiu (S36, S53, S66, S72)
//  - thrift   (X = 960): Dusty thrift-store shelf + bargain bin + "$5" Kinect (S10, S80)
//  - garage   (X = 1080): Sunny driveway garage-sale table + "$20" Wii box bin (S70)
//  - alley    (X = 1200): Moody rainy brick alley + steel dumpster + empty Wii box + rain (S9)
import * as THREE from 'three';
import {Biome} from '@kit/theme';
import {car} from '@kit/world/models';
import {bush, fence, house, place, rbox, tree} from '@kit/world/props';
import {glow, outline, prng, shadows, toon} from '@kit/world/toon';
import {CYAN, consoleBox, gameBox, kinectBar, wiimote} from '../models';
import {brickTex, buildBoxRoom, pottedPlant, priceTag, signPlane, tileTex} from '../helpers';
import {
  blueprintPoster,
  cardboardBox,
  ceilingLightStrip,
  chartPoster,
  deskLamp,
  flowerTuft,
  garageDoorTex,
  lightBeam,
  pegboardTex,
  pottedPalm,
  sidewalkLamp,
  skylinePanel,
  slatWallTex,
  trashBin,
  wallClock,
} from '../dressing';

export const STORE_EXT_X = 720;
export const STORE_INT_X = 840;
export const THRIFT_X = 960;
export const GARAGE_X = 1080;
export const ALLEY_X = 1200;

export function buildRetailSets(b: Biome) {
  // ---------------- 1. STOREFRONT EXTERIOR (X = 720)
  const storeExt = new THREE.Group();
  storeExt.position.x = STORE_EXT_X;
  storeExt.visible = false;
  const sw = rbox(28, 0.14, 7.5, toon('#A9A6AD', {shade: 'soft', rim: 0}), 0.02);
  sw.position.set(0, -0.05, 0); // top y = 0.02
  sw.receiveShadow = true;
  sw.userData.noOutline = true;
  const road = new THREE.Mesh(new THREE.BoxGeometry(36, 0.08, 10), toon('#565B68', {shade: 'soft', rim: 0}));
  road.position.set(0, -0.08, 8.5);
  road.userData.noOutline = true;
  storeExt.add(sw, road);
  const bt = brickTex(15);
  bt.repeat.set(5, 2);
  const bldg = rbox(16, 5.2, 6, toon('#ffffff', {map: bt, shade: 'soft', rim: 0.2}), 0.04);
  bldg.position.set(0, 2.6, -6.2);
  const fascia = rbox(16.4, 1.15, 0.35, toon('#222838', {shade: 'crisp', rim: 0.5}), 0.03);
  fascia.position.set(0, 4.35, -3.15);
  const winGlass = rbox(8.8, 2.65, 0.14, toon('#F6DFAF', {shade: 'soft', emissive: '#FFD98E', emissiveIntensity: 0.42}), 0.02);
  winGlass.position.set(-1.6, 1.75, -3.18);
  // Crisp storefront window mullions & colorful promotional game-launch posters!
  const mulMat = toon('#2A3040', {shade: 'crisp'});
  for (const mx of [-4.2, -1.6, 1.0]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.68, 0.18), mulMat);
    m.position.set(mx, 1.75, -3.14);
    storeExt.add(m);
  }
  const wp1 = signPlane(1.65, 1.85, 'NEW!', {bg: '#2A4E8A', fg: '#FFE066', border: '#FFFFFF', sub: 'CONSOLES IN STOCK', font: 72, emissive: 0.55});
  wp1.position.set(-5.05, 1.82, -3.08);
  const wp2 = signPlane(1.65, 1.85, 'LAUNCH', {bg: '#1D6F8A', fg: '#FFFFFF', border: CYAN, sub: 'MIDNIGHT EVENT', font: 62, emissive: 0.55});
  wp2.position.set(-2.9, 1.82, -3.08);
  const wp3 = signPlane(1.65, 1.85, 'GAMES', {bg: '#B3263A', fg: '#FFFFFF', border: '#FFE066', sub: 'PLAY TODAY', font: 64, emissive: 0.55});
  wp3.position.set(-0.3, 1.82, -3.08);
  const wp4 = signPlane(1.45, 1.85, 'OPEN', {bg: '#243B55', fg: '#5CE1E6', border: '#FFFFFF', sub: 'GAME WORLD', font: 64, emissive: 0.55});
  wp4.position.set(1.9, 1.82, -3.08);
  storeExt.add(wp1, wp2, wp3, wp4);
  const door = rbox(2.1, 2.65, 0.14, toon('#4A688A', {shade: 'crisp', emissive: '#88C4E8', emissiveIntensity: 0.32}), 0.02);
  door.position.set(4.5, 1.35, -3.18);
  // Neighboring muted side buildings so no empty void at edges
  const nbL = rbox(9, 6.4, 6, toon('#9B8F85', {shade: 'soft', rim: 0.2}), 0.04);
  nbL.position.set(-12.6, 3.2, -6.4);
  const nbR = rbox(9, 5.8, 6, toon('#7D8898', {shade: 'soft', rim: 0.2}), 0.04);
  nbR.position.set(12.6, 2.9, -6.4);
  storeExt.add(outline(shadows(bldg), 2.0), outline(shadows(fascia), 2.0), outline(winGlass, 1.8), outline(door, 1.8), outline(nbL, 1.8), outline(nbR, 1.8));
  const storeSign = signPlane(8.6, 0.88, 'GAME WORLD · LAUNCH NIGHT', {
    bg: '#161B26',
    fg: '#FFFFFF',
    border: CYAN,
    font: 66,
    emissive: 0.85,
  });
  storeSign.position.set(0, 4.35, -2.95);
  storeExt.add(storeSign);
  const parked = car('hatch', '#D95D4E', {line: 2.0});
  parked.group.position.set(-6.5, -0.02, 5.2);
  parked.group.rotation.y = Math.PI / 2;
  storeExt.add(parked.group);
  // Striped projecting awning, glowing streetlamps, sidewalk planters, trash bin, A-frame sign, yellow curb & lit neighbor windows!
  for (let i = 0; i < 9; i++) {
    const aw = rbox(1.18, 0.14, 1.35, toon(i % 2 === 0 ? '#1E3A5F' : '#F7F3EA', {shade: 'crisp', rim: 0.5}), 0.02);
    aw.position.set(-6.2 + i * 1.18, 3.45, -2.55);
    aw.rotation.x = 0.28;
    storeExt.add(outline(aw, 1.4));
  }
  storeExt.add(place(sidewalkLamp(3.8, true), -7.2, 2.4));
  storeExt.add(place(sidewalkLamp(3.8, true), 7.2, 2.4));
  storeExt.add(place(outline(shadows(trashBin('#2E3A4D')), 1.8), 6.2, -2.1));
  const aFrame = signPlane(0.78, 1.05, 'LAUNCH!', {bg: '#1E2433', fg: '#FFE066', border: '#F7F3EA', sub: 'DOORS OPEN', font: 62});
  aFrame.position.set(2.95, 0.62, -1.55);
  aFrame.rotation.y = -0.25;
  storeExt.add(aFrame);
  for (const px of [-7.4, 2.7, 6.9]) {
    const box = rbox(0.82, 0.42, 0.82, toon('#6B4A32', {shade: 'crisp'}), 0.02);
    box.position.set(px, 0.23, -2.55);
    storeExt.add(outline(box, 1.5), place(bush(b, 0.55, Math.round(px + 20)), px, -2.55, 0, 0.35));
  }
  const curb = new THREE.Mesh(new THREE.BoxGeometry(28, 0.08, 0.22), toon('#E8C547', {shade: 'soft'}));
  curb.position.set(0, 0.03, 3.68);
  curb.userData.noOutline = true;
  storeExt.add(curb);
  // Lit upper-story windows on flanking neighbor buildings
  for (const nx of [-12.6, 12.6]) {
    for (const wy of [2.2, 4.1]) {
      for (const wx of [-2.2, 0, 2.2]) {
        const w = new THREE.Mesh(
          new THREE.PlaneGeometry(1.15, 1.25),
          toon('#FFE5A8', {shade: 'soft', emissive: '#FFD27D', emissiveIntensity: 0.45}),
        );
        w.position.set(nx + wx, wy, -3.36);
        w.userData.noOutline = true;
        storeExt.add(w);
      }
    }
  }
  const parked2 = car('sedan', '#3A6EA5', {line: 2.0});
  parked2.group.position.set(7.5, -0.02, 5.4);
  parked2.group.rotation.y = -Math.PI / 2;
  storeExt.add(parked2.group, place(tree(b, 6.8, 141, 'broad'), -16.5, -3.5));
  // Toggleable colorful camping tents for S37!
  const tents = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const col = ['#E86A42', '#3B8A75', '#E8B838'][i];
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.15, 4), toon(col, {shade: 'crisp', rim: 0.7}));
    t.rotation.y = Math.PI / 4;
    t.position.set(-4.2 + i * 2.35, 0.58, -1.25);
    tents.add(t);
  }
  tents.visible = false;
  storeExt.add(outline(shadows(tents), 2.0));

  // ---------------- 2. RETAIL STORE INTERIOR (X = 840)
  const storeInt = new THREE.Group();
  storeInt.position.x = STORE_INT_X;
  storeInt.visible = false;
  const sTex = tileTex('#DCD8CF', 'rgba(72,72,78,0.14)', 64);
  sTex.repeat.set(6, 5);
  storeInt.add(buildBoxRoom(13, 4.0, 10, '#E6E3DC', sTex, '#DCD8CF', '#F4F3EF').group);
  const rack = new THREE.Group();
  const metal = toon('#3A4150', {shade: 'crisp', rim: 0.5});
  const pTex = pegboardTex();
  pTex.repeat.set(3, 2);
  const backPanel = rbox(5.6, 2.55, 0.14, toon('#ffffff', {map: pTex, shade: 'soft'}), 0.02);
  backPanel.position.set(0, 1.32, -2.55);
  rack.add(backPanel);
  for (let sy = 0; sy < 4; sy++) {
    const sh = rbox(5.4, 0.08, 0.62, metal, 0.01);
    sh.position.set(0, 0.35 + sy * 0.62, -2.28);
    // Crisp cyan/yellow price-strip rail along every shelf edge!
    const rail = new THREE.Mesh(new THREE.BoxGeometry(5.36, 0.045, 0.02), toon(sy === 1 ? CYAN : '#E8B84B', {shade: 'soft'}));
    rail.position.set(0, 0.35 + sy * 0.62, -1.96);
    rail.userData.noOutline = true;
    rack.add(sh, rail);
    for (let tx = -2.2; tx <= 2.2; tx += 0.72) {
      const pt = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.042), toon('#FFFFFF', {shade: 'soft'}));
      pt.position.set(tx, 0.35 + sy * 0.62, -1.945);
      pt.userData.noOutline = true;
      rack.add(pt);
    }
  }
  for (const sx of [-2.75, 2.75]) {
    const post = rbox(0.14, 2.6, 0.68, metal, 0.01);
    post.position.set(sx, 1.32, -2.28);
    rack.add(post);
  }
  // Flanking side shelves packed with colorful games + promo wall posters + hanging aisle signs + shopping baskets + ceiling lights!
  const flankCols = ['#E84855', '#3B84D1', '#52B788', '#F4C95D', '#9B5DE5'];
  for (const fx of [-4.25, 4.25]) {
    const fr = rbox(2.2, 2.45, 0.55, toon('#D8D4CA', {shade: 'soft'}), 0.02);
    fr.position.set(fx, 1.24, -2.35);
    rack.add(fr);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 6; c++) {
        const gb = rbox(0.24, 0.34, 0.08, toon(flankCols[(r + c) % 5], {shade: 'crisp'}), 0.01);
        gb.position.set(fx - 0.72 + c * 0.29, 0.65 + r * 0.62, -2.02);
        rack.add(gb);
      }
    }
  }
  const bskStack = rbox(0.55, 0.48, 0.42, toon('#D62839', {shade: 'crisp'}), 0.03);
  bskStack.position.set(-3.15, 0.26, -1.25);
  rack.add(bskStack, place(pottedPlant(0.85, 55), 3.25, -1.35));
  rack.add(place(chartPoster(0.95, 1.22, 'sale'), -4.25, -4.8, 0, 2.45));
  rack.add(place(blueprintPoster(0.95, 1.22, 'console'), 4.25, -4.8, 0, 2.45));
  storeInt.add(outline(shadows(rack), 2.0));
  const inlay = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 0.48), toon('#3B5972', {shade: 'soft'}));
  inlay.rotation.x = -Math.PI / 2;
  inlay.position.set(0, 0.028, -0.65);
  inlay.userData.noOutline = true;
  storeInt.add(inlay);
  storeInt.add(place(signPlane(1.85, 0.44, 'ACCESSORIES', {bg: '#2A4E8A', fg: '#FFFFFF', border: '#FFE066', font: 58}), -3.95, -2.15, 0, 2.86));
  storeInt.add(place(signPlane(1.85, 0.44, 'PRE-OWNED', {bg: '#2E7D6B', fg: '#FFFFFF', border: '#5CE1E6', font: 58}), 3.95, -2.15, 0, 2.86));
  storeInt.add(place(ceilingLightStrip(2.4, 0.34, 0.8), -2.2, -1.2, 0, 3.95));
  storeInt.add(place(ceilingLightStrip(2.4, 0.34, 0.8), 2.2, -1.2, 0, 3.95));
  const aisleSign = signPlane(3.8, 0.48, 'NEW RELEASES · GAMES', {bg: '#1D2536', fg: '#FFFFFF', border: CYAN, font: 58});
  aisleSign.position.set(0, 2.86, -2.42);
  storeInt.add(aisleSign);

  // Shovelware crammed boxes (S53)
  const shovelGroup = new THREE.Group();
  const rng = prng(53);
  const titles = ['PARTY!', 'CARNIVAL', 'SPORTS 2', 'PETS', 'COOK', 'DANCE 9', 'FISHING', 'GOLF', 'BOWL', 'SKIING', 'FITNESS'];
  const sCols = ['#E84855', '#F4A261', '#E9C46A', '#2A9D8F', '#457B9D', '#9B5DE5', '#F15BB5', '#70C1B3'];
  for (let row = 0; row < 4; row++) {
    for (let c = 0; c < 18; c++) {
      const gb = gameBox(titles[Math.floor(rng() * titles.length)], sCols[Math.floor(rng() * sCols.length)]);
      gb.position.set(-2.38 + c * 0.275, 0.51 + row * 0.62, -2.18 + (rng() - 0.5) * 0.08);
      gb.rotation.z = (rng() - 0.5) * 0.14;
      shovelGroup.add(gb);
    }
  }
  shovelGroup.visible = false;
  storeInt.add(shovelGroup);

  // Sparse 2-game shelf (S66: just SPORTS & FIT, rest empty!)
  const twoGameGroup = new THREE.Group();
  const gSports = gameBox('SPORTS', '#2E86C1', '#F4F5F8', 0.22, 0.30, 0.035);
  gSports.position.set(-2.1, 1.78, -2.15);
  const gFit = gameBox('FIT', '#48B89F', '#F4F5F8', 0.22, 0.30, 0.035);
  gFit.position.set(-1.76, 1.78, -2.15);
  twoGameGroup.add(outline(gSports, 1.6), outline(gFit, 1.6));
  twoGameGroup.visible = false;
  storeInt.add(twoGameGroup);

  // Fully stocked Wii U + Wii retail bay (S72) — hidden on S36 so "OUT OF STOCK" stays visibly empty!
  const wiiuShelfGroup = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    // Row 0: Basic white & Deluxe black Wii U boxes
    const delux = i % 2 === 1;
    const bx0 = consoleBox('WII U', delux ? '#1F2533' : '#F5F7FA', '#20B2E3', 0.52, 0.36, 0.20, 1.7);
    bx0.position.set(-2.0 + i * 0.80, 0.57, -2.22);
    wiiuShelfGroup.add(bx0);
    // Row 1: Crisp white Wii U boxes
    const bx1 = consoleBox('WII U', '#F5F7FA', '#20B2E3', 0.48, 0.34, 0.18, 1.7);
    bx1.position.set(-1.95 + i * 0.78, 1.18, -2.22);
    wiiuShelfGroup.add(bx1);
    // Row 3: Wii U & classic Wii boxes side-by-side (reinforcing the confusing shelf look!)
    const isOld = i % 3 === 0;
    const bx3 = consoleBox(isOld ? 'WII' : 'WII U', '#F5F7FA', isOld ? CYAN : '#20B2E3', 0.48, 0.34, 0.18, 1.7);
    bx3.position.set(-1.95 + i * 0.78, 2.42, -2.22);
    wiiuShelfGroup.add(bx3);
  }
  // Row 2: Packed launch-day Wii U game cases + crisp shelf-talker banner
  const wuTitles = ['LAND', 'BROS U', 'SPORTS', 'FIT U', 'PARTY', 'KART', 'RACING', 'QUEST'];
  const wuCols = ['#20B2E3', '#E84855', '#3B84D1', '#48B89F', '#F4C95D', '#9B5DE5'];
  for (let c = 0; c < 14; c++) {
    const gb = gameBox(wuTitles[c % wuTitles.length], wuCols[c % wuCols.length], '#20B2E3');
    gb.position.set(-2.22 + c * 0.34, 1.77, -2.18);
    wiiuShelfGroup.add(gb);
  }
  const wuTalker = signPlane(1.85, 0.24, 'NEW! WII U · GAMES', {bg: '#20B2E3', fg: '#FFFFFF', border: '#101828', font: 64});
  wuTalker.position.set(1.55, 1.54, -1.94);
  wiiuShelfGroup.add(wuTalker);
  wiiuShelfGroup.visible = false;
  storeInt.add(wiiuShelfGroup);

  // ---------------- 3. THRIFT STORE SHELF (X = 960, S10 & S80)
  const thrift = new THREE.Group();
  thrift.position.x = THRIFT_X;
  thrift.visible = false;
  thrift.add(buildBoxRoom(11, 3.8, 9, '#CFC5B2', tileTex('#B8B0A0', 'rgba(60,55,48,0.16)', 64), '#B8B0A0', '#DBD2C2').group);
  const tShelf = new THREE.Group();
  const wood = toon('#6E5035', {shade: 'crisp', rim: 0.4});
  for (let i = 0; i < 3; i++) {
    const p = rbox(4.2, 0.08, 0.65, wood, 0.01);
    p.position.set(0, 0.45 + i * 0.68, -2.2);
    tShelf.add(p);
  }
  for (const x of [-2.05, 2.05]) {
    const s = rbox(0.10, 2.25, 0.65, wood, 0.01);
    s.position.set(x, 1.15, -2.2);
    tShelf.add(s);
  }
  // Warm wood-slat backing + dense vintage thrift-store clutter (retro TV, lamps, board games, vinyl crate, vases, boxes, clock!)
  const slTex = slatWallTex('#6B4F37', '#2E2015');
  slTex.repeat.set(6, 3);
  const tWall = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 3.6), toon('#ffffff', {map: slTex, shade: 'soft'}));
  tWall.position.set(0, 1.8, -2.65);
  tWall.userData.noOutline = true;
  thrift.add(tWall);
  const clutterCols = ['#7C6A5B', '#5B6B62', '#8B7D6B', '#665A6E', '#B35B44', '#C49A45', '#466A82'];
  for (let i = 0; i < 6; i++) {
    const bk = rbox(0.17, 0.26 + (i % 3) * 0.06, 0.24, toon(clutterCols[i % 7], {shade: 'soft'}), 0.01);
    bk.position.set(-1.68 + i * 0.19, 1.30, -2.22);
    tShelf.add(bk);
  }
  // Top shelf: retro chunky CRT box, ceramic vases, yellow vintage desk lamp, stacked board games
  const crt = rbox(0.54, 0.44, 0.42, toon('#4B4E58', {shade: 'crisp'}), 0.04);
  crt.position.set(-1.62, 2.07, -2.22);
  const crtScr = rbox(0.38, 0.30, 0.04, toon('#2A3338', {shade: 'soft'}), 0.03);
  crtScr.position.set(-1.64, 2.09, -2.00);
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.36, 14), toon('#4A8B8C', {shade: 'crisp'}));
  vase.position.set(1.42, 2.03, -2.20);
  const tLamp = deskLamp('#E0A82E');
  tLamp.position.set(0.88, 1.85, -2.20);
  for (let i = 0; i < 3; i++) {
    const bg = rbox(0.56, 0.10, 0.38, toon(clutterCols[(i + 4) % 7], {shade: 'crisp'}), 0.01);
    bg.position.set(0.05, 1.90 + i * 0.105, -2.24);
    bg.rotation.y = (i - 1) * 0.1;
    tShelf.add(bg);
  }
  // Middle & bottom shelf: coiled cable, VHS stack, taped cardboard boxes, vinyl crate
  const cable = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 8, 20), toon('#1E222B', {shade: 'crisp'}));
  cable.rotation.x = Math.PI / 2;
  cable.position.set(-0.62, 1.19, -2.14);
  for (let i = 0; i < 4; i++) {
    const vhs = rbox(0.28, 0.055, 0.22, toon(i % 2 ? '#2B2F3A' : '#6B3438', {shade: 'crisp'}), 0.005);
    vhs.position.set(1.38, 1.20 + i * 0.058, -2.20);
    tShelf.add(vhs);
  }
  tShelf.add(crt, crtScr, vase, tLamp, cable);
  tShelf.add(place(cardboardBox(0.68, 0.44, 0.48, 'AS-IS'), -1.25, -2.22, 0.08, 0.49));
  tShelf.add(place(cardboardBox(0.62, 0.40, 0.44, 'CABLES'), -0.45, -2.22, -0.05, 0.49));
  tShelf.add(place(wallClock(0.24, 5, 50), -2.85, -2.60, 0, 2.25));
  const tBin = rbox(1.5, 0.42, 0.68, toon('#B98E62', {shade: 'crisp'}), 0.02);
  tBin.position.set(0.85, 0.24, -1.35);
  tShelf.add(tBin);
  thrift.add(outline(shadows(tShelf), 2.0));
  thrift.add(place(signPlane(0.62, 0.22, '2 FOR $5', {bg: '#E84855', fg: '#FFFFFF', border: '#FFE066', font: 64}), -1.25, -1.92, -0.08, 1.05));
  const tBeam = lightBeam(0.5, 2.8, 3.2, '#FFE0A6', 0.16);
  tBeam.position.set(0.1, 1.95, -2.0);
  thrift.add(tBeam);
  const tKinect = kinectBar({line: 2.2, led: 0, shadow: true});
  tKinect.group.position.set(0.05, 1.18, -2.14);
  tKinect.group.scale.setScalar(1.45);
  thrift.add(tKinect.group);
  const tag5 = priceTag('$5', '#FFE066', '#B3263A', 0.34, 0.22);
  tag5.position.set(0.58, 1.32, -1.96);
  tag5.rotation.z = -0.14;
  thrift.add(tag5);
  const tBanner = signPlane(2.8, 0.48, 'THRIFT · CLEARANCE', {bg: '#5B4636', fg: '#FFF6E0', border: '#E8B84B', font: 60});
  tBanner.position.set(0, 2.52, -2.42);
  thrift.add(tBanner);

  // ---------------- 4. GARAGE SALE (X = 1080, S70)
  const garage = new THREE.Group();
  garage.position.x = GARAGE_X;
  garage.visible = false;
  const gDrive = new THREE.Mesh(new THREE.BoxGeometry(28, 0.1, 24), toon('#9E9B94', {shade: 'soft', rim: 0}));
  gDrive.position.set(0, -0.04, -2);
  gDrive.receiveShadow = true;
  gDrive.userData.noOutline = true;
  garage.add(gDrive);
  // Crisp panelled garage door with frosted top glass windows + fence + bushes + stacked boxes + vintage lamp + parked SUV!
  const gDoor = rbox(7.2, 3.2, 0.2, toon('#ffffff', {map: garageDoorTex(), shade: 'soft'}), 0.02);
  gDoor.position.set(0, 1.62, -5.2);
  const gWall = rbox(14, 4.4, 0.4, toon('#CFC5B4', {shade: 'soft'}), 0.02);
  gWall.position.set(0, 2.2, -5.55);
  const gEave = rbox(14.4, 0.28, 0.68, toon('#5A463B', {shade: 'crisp'}), 0.02);
  gEave.position.set(0, 4.45, -5.35);
  const gTbl = rbox(2.9, 0.08, 1.05, toon('#D8D3C8', {shade: 'crisp'}), 0.02);
  gTbl.position.set(0, 0.78, -1.5);
  // Folding table legs + garage-sale companion clutter (lamp, stack of books, mug, toys box, stacked cardboard boxes!)
  const gExtras = new THREE.Group();
  for (const lx of [-1.25, 1.25]) {
    for (const lz of [-1.85, -1.15]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.76, 8), toon('#464B58', {shade: 'crisp'}));
      leg.position.set(lx, 0.39, lz);
      gExtras.add(leg);
    }
  }
  gExtras.add(place(deskLamp('#C84B3C'), -1.02, -1.58, 0.35, 0.82));
  ['#3B6EA5', '#E8B84B', '#4D7D5C'].forEach((bc, i) => {
    const bk = rbox(0.32, 0.06, 0.24, toon(bc, {shade: 'crisp'}), 0.008);
    bk.position.set(0.95, 0.85 + i * 0.062, -1.58);
    bk.rotation.y = (i - 1) * 0.14;
    gExtras.add(bk);
  });
  const gMug = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.11, 12), toon('#5CE1E6', {shade: 'crisp'}));
  gMug.position.set(-0.68, 0.875, -1.28);
  gExtras.add(gMug);
  gExtras.add(place(cardboardBox(0.75, 0.52, 0.55, 'BOOKS'), -2.15, -1.85, 0.22, 0.02));
  gExtras.add(place(cardboardBox(0.62, 0.44, 0.48, 'TOYS'), -2.08, -1.88, -0.14, 0.54));
  gExtras.add(place(cardboardBox(0.78, 0.48, 0.56, 'MISC $1'), 2.15, -2.05, -0.18, 0.02));
  // Colorful festive bunting across garage door eave
  const bCols = ['#E84855', '#FFE066', '#5CE1E6', '#6BCB77', '#F4A261'];
  for (let i = 0; i < 11; i++) {
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 3), toon(bCols[i % 5], {shade: 'crisp'}));
    fl.rotation.x = Math.PI;
    fl.position.set(-3.4 + i * 0.68, 3.25 - Math.sin((i / 10) * Math.PI) * 0.35, -4.95);
    gExtras.add(fl);
  }
  const gBin = rbox(0.88, 0.36, 0.62, toon('#B88B5E', {shade: 'crisp'}), 0.02);
  gBin.position.set(0, 0.99, -1.5);
  garage.add(
    outline(shadows(gDoor), 1.8),
    outline(shadows(gWall), 1.8),
    outline(gEave, 1.6),
    outline(shadows(gTbl), 2.0),
    outline(shadows(gBin), 2.0),
    outline(shadows(gExtras), 1.8),
  );
  garage.add(
    place(tree(b, 6.2, 70, 'broad'), -5.2, -4.5),
    place(tree(b, 5.8, 71, 'tall'), 5.4, -4.2),
    place(bush(b, 0.95, 72), -4.1, -4.4),
    place(bush(b, 0.95, 73), 4.1, -4.4),
    place(flowerTuft(74), -3.7, -3.8),
    place(flowerTuft(75), 3.7, -3.8),
    place(fence(8, '#F2EBDC', 1.2), -9.5, -4.2),
    place(house(6.8, 3.8, 4.8, '#E0E6EC', '#526072'), 10.5, -6.5, -0.1),
  );
  const gSuv = car('suv', '#466A82', {line: 1.9});
  gSuv.group.position.set(4.35, 0.02, -1.2);
  gSuv.group.rotation.y = Math.PI - 0.12;
  garage.add(gSuv.group);
  const gBox = consoleBox('WII', '#EAECEF', '#5CE1E6', 0.62, 0.44, 0.22, 2.0);
  gBox.position.set(-0.08, 1.24, -1.5);
  gBox.rotation.set(-0.14, 0.08, -0.08);
  const gRem = wiimote({line: 1.8, led: 0, strap: true});
  gRem.group.position.set(0.32, 1.06, -1.35);
  gRem.group.rotation.set(0.4, -0.5, 0.6);
  const tag20 = priceTag('$20', '#FFF8DC', '#1E2433', 0.38, 0.26);
  tag20.position.set(0.48, 0.98, -1.16);
  tag20.rotation.z = 0.08;
  const gSign = signPlane(2.6, 0.62, 'GARAGE SALE · SAT', {bg: '#FFE066', fg: '#1E2433', border: '#1E2433', font: 60});
  gSign.position.set(0, 2.25, -4.98);
  garage.add(gBox, gRem.group, tag20, gSign);

  // ---------------- 5. RAINY BRICK ALLEY + DUMPSTER (X = 1200, S9)
  const alley = new THREE.Group();
  alley.position.x = ALLEY_X;
  alley.visible = false;
  const aFloor = new THREE.Mesh(new THREE.BoxGeometry(16, 0.1, 20), toon('#363B48', {shade: 'soft', rim: 0}));
  aFloor.position.set(0, -0.04, -2);
  aFloor.receiveShadow = true;
  aFloor.userData.noOutline = true;
  const abTex = brickTex(9, ['#4A3D47', '#534550', '#41363F'], '#2A2229');
  abTex.repeat.set(4, 2);
  const aBack = rbox(14, 6.2, 0.4, toon('#ffffff', {map: abTex, shade: 'soft'}), 0.02);
  aBack.position.set(0, 3.1, -4.5);
  const dump = new THREE.Group();
  const dBody = rbox(2.35, 1.32, 1.28, toon('#2E5246', {shade: 'crisp', rim: 0.65}), 0.03);
  dBody.position.y = 0.72;
  const dLid = rbox(2.42, 0.12, 1.34, toon('#1F242E', {shade: 'crisp', rim: 0.55}), 0.02);
  dLid.position.set(0, 1.62, -0.45);
  dLid.rotation.x = -0.82;
  dump.add(dBody, dLid);
  dump.position.set(0, 0.02, -1.8);
  alley.add(aFloor, outline(shadows(aBack), 1.8), outline(shadows(dump), 2.1));
  // Rich rainy-alley dressing: drainpipe, conduit box, warm glowing wall sconce + amber light shaft, fire escape, soggy boxes, trash can, puddles & flyer!
  const aDress = new THREE.Group();
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 6.2, 10), toon('#2A303C', {shade: 'crisp', rim: 0.7}));
  pipe.position.set(-2.35, 3.1, -4.22);
  const jBox = rbox(0.38, 0.48, 0.16, toon('#484F5E', {shade: 'crisp'}), 0.02);
  jBox.position.set(1.95, 2.15, -4.22);
  // Fire escape balcony rail overhead
  const fe = rbox(4.8, 0.08, 0.95, toon('#1F232C', {shade: 'crisp', rim: 0.6}), 0.01);
  fe.position.set(-0.6, 3.35, -3.85);
  const feRail = rbox(4.8, 0.06, 0.06, toon('#1F232C', {shade: 'crisp'}), 0.01);
  feRail.position.set(-0.6, 4.05, -3.40);
  aDress.add(pipe, jBox, fe, feRail);
  aDress.add(place(cardboardBox(0.68, 0.46, 0.48), -1.78, -2.05, 0.18, 0.02));
  aDress.add(place(cardboardBox(0.55, 0.36, 0.42), -1.72, -2.10, -0.12, 0.48));
  aDress.add(place(trashBin('#565D6C'), 1.72, -2.05, 0, 0.02));
  alley.add(outline(shadows(aDress), 1.9));
  // Warm amber glowing bulkhead alley lamp + soft volumetric shaft cutting across the cool rainy dusk!
  const sconce = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), glow('#FFD07A', 2.4));
  sconce.position.set(1.25, 2.75, -4.18);
  sconce.userData.noOutline = true;
  const aBeam = lightBeam(0.35, 3.4, 3.4, '#FFD282', 0.11);
  (aBeam.material as THREE.MeshToonMaterial).emissiveIntensity = 0.45;
  aBeam.position.set(0.65, 1.35, -3.05);
  aBeam.rotation.z = -0.32;
  const flyer = signPlane(0.68, 0.92, 'NO PARKING', {bg: '#D9C9A8', fg: '#8E2430', border: '#2A2520', font: 60, emissive: 0.2});
  flyer.position.set(-1.35, 2.15, -4.24);
  flyer.rotation.z = 0.05;
  // Reflective wet rain puddles on dark asphalt
  const pudMat = toon('#6C8AB0', {shade: 'soft', transparent: true, opacity: 0.48, emissive: '#5678A2', emissiveIntensity: 0.32});
  const pud = new THREE.Mesh(new THREE.CircleGeometry(1.15, 24), pudMat);
  pud.rotation.x = -Math.PI / 2;
  pud.scale.set(1.6, 0.72, 1);
  pud.position.set(-0.4, 0.03, -0.35);
  pud.userData.noOutline = true;
  // Subtle distant glowing twilight city skyline framing the far right
  const aSky = skylinePanel(6.5, 5.2, 91, true);
  aSky.position.set(8.2, 2.8, -5.8);
  aSky.rotation.y = -0.45;
  alley.add(sconce, aBeam, flyer, pud, aSky);
  const emptyWii = consoleBox('WII', '#D8DCE2', '#649BB0', 0.64, 0.44, 0.24, 2.2);
  emptyWii.position.set(0.15, 1.60, -1.65);
  emptyWii.rotation.set(0.20, -0.34, 0.24);
  alley.add(emptyWii);
  // 110 razor-thin cel-shaded rain streaks kept safely away from camera lens (z = -3.8..+0.15)!
  const rain = new THREE.Group();
  const rMat = toon('#B8D8F0', {shade: 'soft', transparent: true, opacity: 0.42, emissive: '#9CC8EB', emissiveIntensity: 0.45});
  const rRng = prng(99);
  for (let i = 0; i < 110; i++) {
    const drop = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.68, 0.006), rMat);
    drop.position.set((rRng() - 0.5) * 9.0, rRng() * 4.6, -3.8 + rRng() * 3.95);
    drop.rotation.z = 0.09;
    drop.userData.noOutline = true;
    rain.add(drop);
  }
  alley.add(rain);
  const updateRain = (t: number) => {
    rain.children.forEach((c, i) => {
      c.position.y = ((((i * 0.73 - t * 6.5) % 4.5) + 4.5) % 4.5);
    });
  };

  return {
    storeExt,
    tents,
    storeInt,
    shovelGroup,
    twoGameGroup,
    wiiuShelfGroup,
    thrift,
    garage,
    alley,
    updateRain,
  };
}

export type RetailSets = ReturnType<typeof buildRetailSets>;
