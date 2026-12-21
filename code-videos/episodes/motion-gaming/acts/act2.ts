// ACT 2: THE EXPLOSION | S28–S46
import {ThreadGenerator, spawn} from '@motion-canvas/core';
import {EpisodeCtx} from '../ctx';
import {V, clamp01, smooth} from '../helpers';
import {CYAN} from '../models';
import {CHARTS_X} from '../sets/charts';
import {LOUNGE_X, PORCH_X, REHAB_X} from '../sets/public';
import {STORE_EXT_X, STORE_INT_X} from '../sets/retail';
import {BOARDRM_X, KEYNOTE_X, STUDIO_X} from '../sets/stage';

export function* directAct2(c: EpisodeCtx): ThreadGenerator {
  const {k, cast, props, living, pub, retail, stage, charts} = c;
  const {rig} = k;

  // [S28] Launch night! People cheer & run out of store holding Wii boxes overhead!
  c.cut('storeExt', {mood: 'dusk', sunAzim: -120, fill: 0.72, fillOff: [-5, 5, 5], stage: 3.0, stagePos: [STORE_EXT_X + 2, 3.2, 2], stageCol: '#FFE5B4'});
  retail.tents.visible = false;
  c.showChar(cast.dad, STORE_EXT_X + 1.8, 0.25, 0.25, 'raise', 'happy', 0.02);
  props.trophyBox.visible = true;
  c.showChar(cast.crowd[3], STORE_EXT_X - 1.2, 0.1, 0.55, 'cheer', 'happy', 0.02);
  c.showChar(cast.crowd[4], STORE_EXT_X - 2.9, -0.2, 0.75, 'cheer', 'happy', 0.02);
  c.showChar(cast.crowd[5], STORE_EXT_X + 3.6, -0.1, -0.45, 'wave', 'happy', 0.02);
  c.overlay().show('actTag', {a: 'ACT 2 · THE EXPLOSION'});
  const t28 = c.now();
  c.runAnim((t) => {
    const dt = t - t28;
    cast.dad.root.position.z = -0.35 + dt * 0.42;
    cast.dad.root.position.y = 0.02 + Math.abs(Math.sin(t * 8)) * 0.09;
  });
  k.focus(() => cast.dad.faceCenter(), 4);
  rig.set({pos: V(STORE_EXT_X + 0.4, 1.85, 6.8), target: V(STORE_EXT_X + 0.6, 1.62, -0.5), mm: 24, roll: 0});
  yield* c.glide('s29', {pos: V(STORE_EXT_X + 0.85, 1.72, 5.4), target: V(STORE_EXT_X + 1.1, 1.48, 0.2), mm: 27, roll: 0});

  // [S29] Price graphic: PS3 $499–$599 vs Wii $249!
  c.cut('studio', {mood: 'golden', sunAzim: -115, fill: 0.7});
  stage.clearStudio(false, false);
  c.overlay().show('price', {a: 'PlayStation 3', b: '$499–$599', c: 'Nintendo Wii', d: '$249', colorA: '#E85D68', colorB: CYAN});
  yield* c.wait('s30');

  // [S30] PS3 exploded-parts animated teardown — gold coins draining away!
  c.cut('studio', {mood: 'dusk', sunAzim: -115, fill: 0.85, fillOff: [-5, 4, 4]});
  stage.clearStudio(true, false);
  stage.sPs3.visible = true;
  stage.sPs3.scale.setScalar(1.85);
  stage.sPs3.position.set(0, 0.82, 0);
  stage.parts.forEach(p => (p.visible = true));
  stage.coins.forEach(cn => (cn.visible = true));
  const t30 = c.now();
  c.runAnim((t) => {
    const dt = t - t30;
    const ex = smooth(dt / 1.4);
    stage.sPs3.rotation.y = 0.25 + dt * 0.45;
    stage.parts.forEach((p, i) => {
      const a = (i / 5) * Math.PI * 2 + dt * 0.6;
      p.position.set(Math.cos(a) * ex * 1.15, 1.35 + Math.sin(a * 2) * ex * 0.45, Math.sin(a) * ex * 0.55);
      p.rotation.set(dt + i, dt * 1.3, i);
    });
    stage.coins.forEach((cn, i) => {
      const u = (dt * 0.7 + i * 0.1) % 1;
      cn.position.set((i % 2 === 0 ? -1 : 1) * (0.25 + u * 1.9), 1.45 - u * 1.1, 0.35);
      cn.rotation.y = t * 6 + i;
    });
  });
  c.showBoard('  LOSS  ', 'sony · per ps3 at launch');
  k.focus(() => V(STUDIO_X, 1.35, 0), 4.5);
  rig.set({pos: V(STUDIO_X, 1.65, 4.1), target: V(STUDIO_X, 1.32, 0), mm: 33, roll: 0});
  yield* c.glide('s31', {pos: V(STUDIO_X, 1.72, 3.65), target: V(STUDIO_X, 1.35, 0), mm: 35, roll: 0});

  // [S31] Wii box with gold coins flowing UP & IN (profit on every unit!)
  c.cut('studio', {mood: 'golden', sunAzim: -112, fill: 0.60});
  stage.clearStudio(true, false);
  stage.sWiiBox.visible = true;
  stage.sWiiBox.position.set(0, 1.05, 0);
  stage.coins.forEach(cn => (cn.visible = true));
  const t31 = c.now();
  c.runAnim((t) => {
    const dt = t - t31;
    stage.sWiiBox.rotation.y = -0.25 + Math.sin(dt * 1.8) * 0.2;
    stage.coins.forEach((cn, i) => {
      const u = (dt * 0.85 + i * 0.1) % 1;
      const sx = (i % 2 === 0 ? -1 : 1) * 2.1 * (1 - u);
      cn.position.set(sx, 0.95 + Math.sin(u * Math.PI) * 1.1, -0.18);
      cn.rotation.y = t * 7 + i;
    });
  });
  c.showBoard(' PROFIT ', 'nintendo · on every wii');
  k.focus(() => V(STUDIO_X, 1.15, 0), 4.5);
  rig.set({pos: V(STUDIO_X, 1.48, 3.65), target: V(STUDIO_X, 1.15, 0), mm: 34, roll: 0});
  yield* c.glide('s32', {pos: V(STUDIO_X, 1.44, 3.1), target: V(STUDIO_X, 1.15, 0), mm: 38, roll: 0});

  // [S32] Host Mascot + crisp Wii Sports tennis TV screen in golden-hour living room!
  c.cut('living', {mood: 'golden', sunAzim: -112, fill: 0.95, lamp: 2.6});
  living.resetProps('tennis');
  c.showChar(cast.host, -1.25, -0.25, 0.30, 'present', 'happy', 0.048);
  props.hostRemote.group.visible = true;
  k.focus(() => cast.host.faceCenter(), 4);
  rig.set({pos: V(-0.1, 1.28, 3.55), target: V(0.18, 1.12, -1.2), mm: 27, roll: 0});
  yield* c.glide('s33', {pos: V(0.55, 1.38, 1.65), target: V(1.12, 1.42, -2.95), mm: 35, roll: 0});

  // [S33] Whole family swinging wildly in the living room!
  c.cut('living', {mood: 'golden', sunAzim: -112, fill: 0.95, lamp: 2.6});
  living.resetProps('tennis');
  living.coffee.visible = false;
  c.showChar(cast.mom, -1.2, -0.35, 0.55, 'wave', 'happy', 0.048);
  props.momRemote.group.visible = true;
  c.showChar(cast.dad, -0.1, -0.25, -0.45, 'present', 'wink', 0.048);
  props.dadRemote.group.visible = true;
  c.showChar(cast.kid, 0.85, 0.15, -0.85, 'cheer', 'happy', 0.048);
  props.kidRemote.group.visible = true;
  c.runAnim((t) => {
    cast.mom.root.rotation.z = Math.sin(t * 9) * 0.08;
    cast.dad.root.rotation.z = -Math.sin(t * 8 + 0.8) * 0.09;
    cast.kid.root.position.y = 0.048 + Math.abs(Math.sin(t * 10)) * 0.1;
  });
  k.focus(() => V(-0.1, 1.05, -0.25), 4);
  rig.set({pos: V(-0.2, 1.32, 3.25), target: V(-0.15, 1.05, -0.4), mm: 28, roll: 0});
  yield* c.glide('s34', {pos: V(0.35, 1.30, 2.85), target: V(-0.15, 1.05, -0.4), mm: 30, roll: 0});

  // [S34] Iconic ad homage: two suited men bowing politely at suburban front door beside sedan!
  c.cut('porch', {mood: 'golden', sunAzim: -118, fill: 0.55, fillOff: [-6, 5, 5]});
  c.showChar(cast.exec0, PORCH_X + 0.35, -1.35, 0.15, 'dip', 'happy', 0.02);
  c.showChar(cast.exec1, PORCH_X + 1.25, -1.35, -0.15, 'dip', 'happy', 0.02);
  k.focus(() => V(PORCH_X + 0.8, 1.05, -1.35), 3.5);
  rig.set({pos: V(PORCH_X + 0.2, 1.48, 3.45), target: V(PORCH_X + 0.65, 1.22, -2.0), mm: 28, roll: 0});
  yield* c.glide('s35', {pos: V(PORCH_X + 0.6, 1.45, 2.65), target: V(PORCH_X + 0.8, 1.22, -2.0), mm: 31, roll: 0});

  // [S35] Fast 4-cut montage: doctor -> farmer -> grandparents -> businessman!
  c.cut('rehab', {mood: 'golden', sunAzim: -112, fill: 0.95});
  c.showChar(cast.doctor, REHAB_X, -1.0, 0.25, 'wave', 'happy', 0.02);
  props.docRemote.group.visible = true;
  k.focus(() => cast.doctor.faceCenter(), 6);
  rig.set({pos: V(REHAB_X, 1.28, 1.75), target: V(REHAB_X, 1.08, -1.0), mm: 38, roll: 0});
  yield* c.wait('farm');

  c.cut('porch', {mood: 'golden', sunAzim: -112, fill: 0.55});
  c.showChar(cast.farmer, PORCH_X + 0.8, -0.5, 0.18, 'cheer', 'happy', 0.02);
  props.farmerRemote.group.visible = true;
  k.focus(() => cast.farmer.faceCenter(), 5);
  rig.set({pos: V(PORCH_X + 0.8, 1.32, 2.15), target: V(PORCH_X + 0.8, 1.12, -0.5), mm: 38, roll: 0});
  yield* c.wait('sen');

  c.cut('lounge', {mood: 'golden', sunAzim: -108, fill: 0.95});
  pub.confetti.visible = false;
  c.showChar(cast.grandma, LOUNGE_X - 0.55, -1.0, 0.25, 'wave', 'happy', 0.02);
  c.showChar(cast.grandpa, LOUNGE_X + 0.55, -1.0, -0.25, 'cheer', 'happy', 0.02);
  props.grandmaRemote.group.visible = true;
  k.focus(() => V(LOUNGE_X, 1.1, -1.0), 5);
  rig.set({pos: V(LOUNGE_X, 1.28, 2.2), target: V(LOUNGE_X, 1.08, -1.0), mm: 34, roll: 0});
  yield* c.wait('biz');

  c.cut('boardrm', {mood: 'golden', sunAzim: -110, fill: 0.95});
  c.showChar(cast.exec1, BOARDRM_X, 0.4, 0.15, 'cheer', 'happy', 0.02);
  k.focus(() => cast.exec1.faceCenter(), 5);
  rig.set({pos: V(BOARDRM_X, 1.32, 2.85), target: V(BOARDRM_X, 1.12, 0.4), mm: 38, roll: 0});
  yield* c.wait('s36');

  // [S36] Empty retail shelf + THE ONE RUBBER STAMP in the entire video: "OUT OF STOCK"!
  c.cut('storeInt', {mood: 'golden', sunAzim: -110, fill: 0.9});
  retail.shovelGroup.visible = false;
  retail.twoGameGroup.visible = false;
  retail.wiiuShelfGroup.visible = false;
  c.overlay().show('stamp', {a: 'OUT OF STOCK'});
  k.focus(() => V(STORE_INT_X, 1.48, -2.2), 3);
  rig.set({pos: V(STORE_INT_X, 1.62, 3.05), target: V(STORE_INT_X, 1.54, -2.2), mm: 27, roll: 0});
  spawn(rig.shake(0.12, 0.3));
  yield* c.glide('s37', {pos: V(STORE_INT_X, 1.60, 2.65), target: V(STORE_INT_X, 1.52, -2.2), mm: 29, roll: 0});

  // [S37] People camping outside store in tents; man raises Wii box like a trophy!
  c.cut('storeExt', {mood: 'dawn', sunAzim: -95, fill: 0.65, fillOff: [-5, 4, 5]});
  retail.tents.visible = true;
  c.showChar(cast.crowd[6], STORE_EXT_X - 4.1, 0.35, 0.45, 'sit', 'sleepy', 0.02);
  c.showChar(cast.crowd[7], STORE_EXT_X - 1.8, 0.35, 0.65, 'rest', 'happy', 0.02);
  c.showChar(cast.dad, STORE_EXT_X + 3.2, 0.15, 0.05, 'raise', 'happy', 0.02);
  props.trophyBox.visible = true;
  k.focus(() => cast.dad.faceCenter(), 4);
  rig.set({pos: V(STORE_EXT_X - 0.8, 1.85, 6.8), target: V(STORE_EXT_X + 0.4, 1.58, -0.8), mm: 24, roll: 0});
  yield* c.glide('s38', {pos: V(STORE_EXT_X + 1.5, 1.78, 5.2), target: V(STORE_EXT_X + 2.2, 1.52, -0.2), mm: 28, roll: 0});

  // [S38] Retirement home bowling league in matching green/gold shirts!
  c.cut('lounge', {mood: 'golden', sunAzim: -108, fill: 0.95});
  pub.lTv.setMode('bowling');
  pub.confetti.visible = true;
  for (let i = 0; i < 3; i++) {
    c.showChar(cast.crowd[i], LOUNGE_X - 2.6 + i * 1.45, -1.2, 0.25, i === 2 ? 'cheer' : 'present', 'happy', 0.02);
  }
  c.showChar(cast.grandma, LOUNGE_X + 1.75, -1.1, -0.18, 'cheer', 'happy', 0.02);
  props.grandmaRemote.group.visible = true;
  c.runAnim((t) => {
    cast.grandma.root.position.y = 0.02 + Math.abs(Math.sin(t * 7.5)) * 0.1;
    pub.confetti.children.forEach((m, i) => {
      m.position.y = 3.4 - ((t * 0.9 + i * 0.23) % 2.8);
    });
  });
  k.focus(() => V(LOUNGE_X, 1.15, -1.15), 4);
  rig.set({pos: V(LOUNGE_X - 2.2, 1.38, 2.8), target: V(LOUNGE_X - 1.4, 1.18, -1.2), mm: 29, roll: 0});
  yield* c.glide('s39', {pos: V(LOUNGE_X + 1.55, 1.35, 2.4), target: V(LOUNGE_X + 1.25, 1.18, -1.15), mm: 34, roll: 0});

  // [S39] Physical therapist guiding patient on Balance Board
  c.cut('rehab', {mood: 'golden', sunAzim: -115, fill: 1.0});
  pub.rTv.setMode('fitness');
  c.showChar(cast.patient, REHAB_X - 0.2, -0.55, 0.35, 'present', 'happy', 0.12);
  c.showChar(cast.therapist, REHAB_X - 1.15, -0.65, 1.25, 'hold', 'happy', 0.02);
  k.focus(() => cast.patient.faceCenter(), 5);
  rig.set({pos: V(REHAB_X - 1.8, 1.46, 2.25), target: V(REHAB_X - 0.45, 1.04, -0.6), mm: 31, roll: 0});
  yield* c.glide('s40', {pos: V(REHAB_X + 0.6, 1.44, 2.35), target: V(REHAB_X - 0.45, 1.04, -0.6), mm: 33, roll: 0});

  // [S40] E3 2007 stage: generic dark-suited executive steps onto Balance Board + "My body is ready."
  c.cut('keynote', {mood: 'dusk', sunAzim: -110, fill: 0.35, stage: 4.4, stagePos: [KEYNOTE_X, 3.9, 1.8], stageCol: '#E6FFF8'});
  stage.setKeynoteScreen('E3 · 2007', 'FITNESS TURNED INTO A GAME', '#48D1B5');
  stage.kBoard.visible = true;
  stage.kPed.visible = false;
  c.showChar(cast.exec1, KEYNOTE_X, -1.0, 0.05, 'hips', 'determined', 0.54);
  c.overlay().show('quote', {a: '"My body is ready."', b: 'E3 2007 Keynote · Wii Fit', colorA: '#2A9D8F'});
  k.focus(() => cast.exec1.faceCenter(), 4.5);
  rig.set({pos: V(KEYNOTE_X, 1.95, 4.55), target: V(KEYNOTE_X, 1.88, -1.6), mm: 24, roll: 0});
  yield* c.glide('s41', {pos: V(KEYNOTE_X, 1.85, 3.65), target: V(KEYNOTE_X, 1.78, -1.4), mm: 28, roll: 0});

  // [S41] Counter spins past 20,000,000+ for Wii Fit!
  c.overlay().hideNow();
  c.showBoard('  20M+  ', 'wii fit copies sold');
  const t41 = c.now();
  const s42T = c.tl.t('s42');
  c.runAnim((t) => {
    const u = clamp01((t - t41) / Math.max(0.5, (s42T - t41) * 0.72));
    const v = Math.round(u * 20);
    c.board().set(v >= 20 ? '  20M+  ' : `  ${String(v).padStart(2, ' ')}M   `);
  });
  yield* c.glide('s42', {pos: V(KEYNOTE_X, 1.55, 2.15), target: V(KEYNOTE_X, 1.48, -1.0), mm: 38, roll: 0});

  // [S42] Comedy montage: 3 quick cuts — lamp, ceiling fan, TV!
  c.cut('living', {mood: 'golden', sunAzim: -112, fill: 0.95, lamp: 2.2});
  living.resetProps('tennis');
  living.floorLamp.rotation.z = 0.55;
  k.focus(() => V(-0.46, 1.5, -2.86), 5);
  rig.set({pos: V(-0.2, 1.45, -0.35), target: V(-0.65, 1.45, -2.86), mm: 34, roll: 0.04});
  spawn(rig.shake(0.10, 0.25));
  yield* c.wait('fan');

  living.floorLamp.rotation.z = 0;
  living.fan.rotation.z = 0.22;
  c.runAnim((t) => {
    living.fBlades.rotation.y = t * 18;
  });
  k.focus(() => V(0.2, 3.65, -0.8), 4);
  rig.set({pos: V(0.6, 1.85, 1.85), target: V(0.2, 3.55, -0.8), mm: 30, roll: -0.05});
  spawn(rig.shake(0.10, 0.25));
  yield* c.wait('tv');

  living.fan.rotation.z = 0;
  living.tv.setMode('shatter');
  k.focus(() => V(1.15, 1.48, -2.95), 4);
  rig.set({pos: V(1.15, 1.48, -0.55), target: V(1.15, 1.48, -2.95), mm: 36, roll: 0});
  spawn(k.flash('#FFFFFF', 0.18, 0.65));
  spawn(rig.shake(0.14, 0.3));
  yield* c.wait('s43');

  // [S43] Strap replacement comparison: thin 2006 strap -> thicker replacement strap (3M+!)
  c.cut('studio', {mood: 'golden', sunAzim: -115, fill: 0.9});
  stage.clearStudio(true, false);
  stage.strapComp.visible = true;
  c.showBoard('   3M+  ', 'wrist straps replaced · dec 2006');
  k.focus(() => V(STUDIO_X, 1.25, 0), 4);
  rig.set({pos: V(STUDIO_X - 0.55, 1.45, 3.55), target: V(STUDIO_X - 0.25, 1.15, 0), mm: 34, roll: 0});
  yield* c.glide('s44', {pos: V(STUDIO_X + 0.55, 1.42, 3.15), target: V(STUDIO_X + 0.35, 1.15, 0), mm: 38, roll: 0});

  // [S44] 3D Bar chart: Wii climbs past PS3 (87M) & Xbox 360 (84M) to 101M+!
  c.cut('charts', {mood: 'golden', sunAzim: -112, fill: 0.85});
  const t44 = c.now();
  c.runAnim((t) => {
    const dt = t - t44;
    const u = smooth(dt / 2.2);
    const uw = smooth((dt - 0.25) / 2.4);
    charts.configureBars('gen7', [
      {x: -1.85, h: 1.95 * u, color: '#64E05A', top: '84M', bot: 'XBOX 360'},
      {x: 0.0, h: 2.08 * u, color: '#E85D68', top: '87M', bot: 'PS3'},
      {x: 1.85, h: 2.52 * uw, color: CYAN, top: '101M+', bot: 'WII'},
    ]);
  });
  c.showBoard(' 101M+  ', 'wii lifetime sales');
  k.focus(() => V(CHARTS_X, 1.75, 0), 3);
  rig.set({pos: V(CHARTS_X, 2.35, 9.2), target: V(CHARTS_X, 1.78, 0), mm: 27, roll: 0});
  yield* c.glide('s45', {pos: V(CHARTS_X + 0.65, 2.45, 8.2), target: V(CHARTS_X + 0.35, 1.85, 0), mm: 30, roll: 0});

  // [S45] Dark dramatic boardroom: SONY & MICROSOFT watching 101M+ report!
  c.cut('boardrm', {mood: 'dusk', sunAzim: -130, fill: 0.35, stage: 3.2, stagePos: [BOARDRM_X, 3.4, -0.5], stageCol: '#C8DCFF'});
  c.showChar(cast.exec0, BOARDRM_X - 1.35, -2.58, 0.15, 'think', 'determined', 0.30);
  c.showChar(cast.exec1, BOARDRM_X + 1.35, -2.58, -0.15, 'think', 'angry', 0.30);
  k.focus(() => V(BOARDRM_X, 1.65, -2.2), 3.5);
  rig.set({pos: V(BOARDRM_X, 1.78, 3.65), target: V(BOARDRM_X, 1.62, -2.0), mm: 30, roll: 0});
  yield* c.glide('s45.end', {pos: V(BOARDRM_X, 1.75, 2.35), target: V(BOARDRM_X, 1.65, -2.0), mm: 35, roll: 0});

  // [S46] Camera flash + dark matte bridge card between Act 2 & Act 3!
  spawn(k.flash('#FFFFFF', 0.32, 0.95));
  c.card().show('Then everyone copied it.', {kicker: 'ACT 3 · 2010', style: 'hand', size: 108});
  yield* c.wait('s47');
}
