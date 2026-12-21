// ACT 5: THE FALL | S71–S82
import {ThreadGenerator} from '@motion-canvas/core';
import {EpisodeCtx} from '../ctx';
import {V, smooth} from '../helpers';
import {CYAN} from '../models';
import {CHARTS_X} from '../sets/charts';
import {STORE_INT_X, THRIFT_X} from '../sets/retail';
import {KEYNOTE_X, STUDIO_X} from '../sets/stage';

export function* directAct5(c: EpisodeCtx): ThreadGenerator {
  const {k, cast, props, living, retail, stage, charts} = c;
  const {rig} = k;

  // [S71] 2012 Wii U reveal on keynote stage!
  c.cut('keynote', {mood: 'dusk', sunAzim: -110, fill: 0.35, stage: 4.2, stagePos: [KEYNOTE_X, 3.8, 1.5], stageCol: '#D4F0FF'});
  stage.setKeynoteScreen('WII U · NOVEMBER 2012', 'NEW CONSOLE LAUNCH', '#20B2E3');
  stage.kBoard.visible = false;
  stage.kPed.visible = true;
  stage.kMove.group.visible = false;
  stage.kKinect.group.visible = false;
  stage.kWiiu.visible = true;
  stage.kXbone.visible = false;
  c.overlay().show('actTag', {a: 'ACT 5 · THE FALL'});
  c.runAnim((t) => {
    stage.kWiiu.rotation.y = Math.sin(t * 1.1) * 0.3;
  });
  k.focus(() => V(KEYNOTE_X, 1.55, -1.2), 4.5);
  rig.set({pos: V(KEYNOTE_X, 1.98, 4.45), target: V(KEYNOTE_X, 1.92, -1.6), mm: 24, roll: 0});
  yield* c.glide('s72', {pos: V(KEYNOTE_X, 1.88, 3.35), target: V(KEYNOTE_X, 1.82, -1.4), mm: 29, roll: 0});

  // [S72] Confused shopper in store holding Wii U box: "New console... or accessory?"
  c.cut('storeInt', {mood: 'golden', sunAzim: -110, fill: 0.9});
  retail.shovelGroup.visible = false;
  retail.twoGameGroup.visible = false;
  retail.wiiuShelfGroup.visible = true;
  c.showChar(cast.mom, STORE_INT_X, -0.55, 0.12, 'hold', 'worried', 0.02);
  props.shopperBox.visible = true;
  c.runAnim((t) => {
    props.shopperBox.rotation.z = 0.04 + Math.sin(t * 2.4) * 0.07;
  });
  c.overlay().show('quote', {a: 'New console... or accessory?', b: 'Confused 2012 shoppers', colorA: '#E85D68'});
  k.focus(() => cast.mom.faceCenter(), 5);
  rig.set({pos: V(STORE_INT_X + 0.35, 1.48, 3.65), target: V(STORE_INT_X, 1.34, -0.55), mm: 25, roll: 0});
  yield* c.glide('s73', {pos: V(STORE_INT_X + 0.15, 1.38, 2.85), target: V(STORE_INT_X, 1.24, -0.55), mm: 29, roll: 0});

  // [S73] Close-up of Wii U GamePad beside old white Wii on studio pedestal!
  c.cut('studio', {mood: 'golden', sunAzim: -115, fill: 0.9});
  stage.clearStudio(true, false);
  stage.sWii.group.visible = true;
  stage.sWii.group.scale.setScalar(1.65);
  stage.sWii.group.position.set(-0.68, 0.725, 0);
  stage.sWiiu.visible = true;
  stage.sWiiu.scale.setScalar(1.95);
  stage.sWiiu.position.set(0.45, 0.98, 0.08);
  stage.sWiiu.rotation.x = -0.25;
  c.showBoard(' WII U? ', 'same white look, new console');
  k.focus(() => V(STUDIO_X, 1.05, 0), 5);
  rig.set({pos: V(STUDIO_X, 1.38, 3.25), target: V(STUDIO_X, 1.02, 0), mm: 34, roll: 0});
  yield* c.glide('s74', {pos: V(STUDIO_X + 0.15, 1.28, 2.45), target: V(STUDIO_X + 0.05, 1.02, 0), mm: 40, roll: 0});

  // [S74] 3D Bar chart: Wii U's tiny 13.5M bar beside Wii's towering 101M+ bar!
  c.cut('charts', {mood: 'dusk', sunAzim: -115, fill: 0.8});
  const t74 = c.now();
  c.runAnim((t) => {
    const u = smooth((t - t74) / 1.1);
    charts.configureBars('wii-wiiu', [
      {x: -1.35, h: 2.50, color: CYAN, top: '101M+', bot: 'WII'},
      {x: 1.35, h: 0.36 * u, color: '#E85D68', top: '13.5M', bot: 'WII U'},
    ]);
  });
  c.showBoard(' 13.5M  ', 'wii u lifetime sales');
  k.focus(() => V(CHARTS_X, 1.65, 0), 3);
  rig.set({pos: V(CHARTS_X, 2.35, 9.2), target: V(CHARTS_X, 1.75, 0), mm: 27, roll: 0});
  yield* c.glide('s75', {pos: V(CHARTS_X + 0.95, 1.55, 5.2), target: V(CHARTS_X + 0.55, 1.05, 0), mm: 34, roll: 0});

  // [S75] Financial report card — FY 2012 annual operating loss circled in red!
  c.cut('studio', {mood: 'dusk', fill: 0.45});
  stage.clearStudio(false, true);
  c.overlay().show('finance', {a: 'NINTENDO · FY 2012 OPERATING LOSS'});
  yield* c.wait('s76');

  // [S76] Xbox One stage reveal with Kinect packed right beside it!
  c.cut('keynote', {mood: 'dusk', sunAzim: -110, fill: 0.35, stage: 4.3, stagePos: [KEYNOTE_X, 3.8, 1.5], stageCol: '#C8FFC8'});
  stage.setKeynoteScreen('XBOX ONE · 2013', 'KINECT BUNDLED IN EVERY BOX', '#52E048');
  stage.kPed.visible = true;
  stage.kWiiu.visible = false;
  stage.kXbone.visible = true;
  stage.kKinect.group.visible = true;
  stage.kKinect.group.position.set(0.42, 1.34, -0.95);
  stage.kKinect.group.scale.setScalar(1.45);
  k.focus(() => V(KEYNOTE_X, 1.5, -1.1), 4.5);
  rig.set({pos: V(KEYNOTE_X, 1.98, 4.55), target: V(KEYNOTE_X, 1.92, -1.6), mm: 24, roll: 0});
  yield* c.glide('s77', {pos: V(KEYNOTE_X, 1.86, 3.45), target: V(KEYNOTE_X, 1.82, -1.4), mm: 29, roll: 0});
  stage.kKinect.group.position.set(0, 1.32, -1.2);
  stage.kKinect.group.scale.setScalar(1.85);

  // [S77] Price graphic: Xbox One $499 vs PS4 $399 (+$100 more!)
  c.cut('studio', {mood: 'dusk', fill: 0.55});
  stage.clearStudio(false, false);
  c.overlay().show('price', {a: 'Xbox One (+ Kinect)', b: '$499', c: 'PlayStation 4', d: '$399', colorA: '#E85D68', colorB: '#3B84D1'});
  yield* c.wait('s78');

  // [S78] Privacy camera HUD over living room couch with glowing red Kinect REC!
  c.cut('living', {mood: 'dusk', sunAzim: -112, fill: 0.85, lamp: 2.2});
  living.resetProps('privacy');
  living.kinectCred.group.visible = true;
  c.showChar(cast.dad, -0.65, 0.25, 0.25, 'shield', 'worried', 0.048);
  c.overlay().show('privacy');
  k.focus(() => cast.dad.faceCenter(), 4);
  rig.set({pos: V(0.25, 1.32, 3.15), target: V(-0.15, 1.15, -1.0), mm: 29, roll: 0});
  yield* c.glide('s79', {pos: V(0.05, 1.32, 2.55), target: V(-0.25, 1.15, -1.0), mm: 32, roll: 0});

  // [S79] Headline: "Microsoft drops Kinect from Xbox One bundle." (2014)
  c.cut('keynote', {mood: 'dusk', fill: 0.4});
  stage.kPed.visible = false;
  stage.kXbone.visible = false;
  stage.kKinect.group.visible = false;
  c.overlay().show('headline', {
    a: 'TECH DAILY · MAY 2014',
    b: 'Microsoft drops Kinect from Xbox One.',
    c: 'Unbundled less than a year after launch',
  });
  yield* c.wait('s80');

  // [S80] Headline: "Microsoft ends Kinect production." over dusty thrift shelf!
  c.cut('thrift', {mood: 'dusk', fill: 0.65});
  c.overlay().show('headline', {
    a: 'TECH DAILY · OCTOBER 2017',
    b: 'Microsoft ends Kinect production.',
    c: 'From world record to the clearance shelf',
  });
  rig.set({pos: V(THRIFT_X - 0.3, 1.48, 1.4), target: V(THRIFT_X, 1.18, -2.2), mm: 32, roll: 0});
  yield* c.glide('s81', {pos: V(THRIFT_X + 0.3, 1.48, 1.1), target: V(THRIFT_X, 1.18, -2.2), mm: 34, roll: 0});

  // [S81] PlayStation Move controllers resting dimmed inside an open dusty drawer!
  c.cut('living', {mood: 'dusk', sunAzim: -112, fill: 0.82, lamp: 3.4, lampPos: [0.15, 1.35, 0.35]});
  living.resetProps('off');
  living.coffee.visible = false;
  living.openDrawer.visible = true;
  k.focus(() => V(0.15, 0.20, 0.16), 6.5);
  rig.set({pos: V(0.28, 1.82, 1.52), target: V(0.15, 0.18, 0.16), mm: 29, roll: 0});
  yield* c.glide('s82a', {pos: V(0.18, 1.56, 1.26), target: V(0.15, 0.18, 0.16), mm: 34, roll: 0});

  // [S82a] Wii Remote, Kinect & Move tumbling in slow motion into dark twilight!
  c.cut('studio', {mood: 'dusk', fill: 0.72, stage: 4.2, stagePos: [STUDIO_X, 3.2, 2.8], stageCol: '#C8E0FF'});
  stage.clearStudio(false, true);
  stage.sRem.group.visible = true;
  stage.sRem.group.scale.setScalar(1.85);
  stage.sKinect.group.visible = true;
  stage.sKinect.group.scale.setScalar(1.65);
  stage.sMove.group.visible = true;
  stage.sMove.group.scale.setScalar(1.65);
  const t82 = c.now();
  c.runAnim((t) => {
    const dt = t - t82;
    stage.sRem.group.position.set(-1.15, 2.15 - dt * 0.42, 0);
    stage.sRem.group.rotation.set(dt * 0.9, dt * 0.6, dt * 1.1);
    stage.sKinect.group.position.set(0.05, 1.95 - dt * 0.35, 0.25);
    stage.sKinect.group.rotation.set(-dt * 0.5, dt * 0.8, -dt * 0.4);
    stage.sMove.group.position.set(1.15, 2.25 - dt * 0.48, 0.15);
    stage.sMove.group.rotation.set(dt * 0.7, -dt * 0.9, dt * 0.8);
  });
  k.focus(() => V(STUDIO_X, 1.5, 0), 4);
  rig.set({pos: V(STUDIO_X, 1.65, 4.15), target: V(STUDIO_X, 1.45, 0), mm: 32, roll: 0});
  yield* c.glide('s82b', {pos: V(STUDIO_X, 1.35, 3.85), target: V(STUDIO_X, 1.15, 0), mm: 34, roll: 0});

  // [S82b] Pure attachment-style minimal matte-black beat card in dead silence: "Or so it seemed."
  c.card().show('Or so it seemed.', {style: 'hand', size: 122});
  yield* c.wait('s83');
}
