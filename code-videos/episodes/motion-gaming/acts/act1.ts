// ACT 1: NINTENDO WAS LOSING | S14–S27
import {ThreadGenerator} from '@motion-canvas/core';
import {EpisodeCtx} from '../ctx';
import {V, clamp01, smooth} from '../helpers';
import {CYAN} from '../models';
import {CHARTS_X} from '../sets/charts';
import {OCEAN_X} from '../sets/ocean';
import {STORE_EXT_X} from '../sets/retail';
import {KEYNOTE_X, NEWS_X, STUDIO_X} from '../sets/stage';

export function* directAct1(c: EpisodeCtx): ThreadGenerator {
  const {k, cast, props, living, retail, stage, charts} = c;
  const {rig} = k;

  // [S14] Early 2000s PS2 launch line outside game store — slow pan along the queue!
  c.cut('storeExt', {mood: 'golden', sunAzim: -125, fill: 0.55, fillOff: [-6, 5, 5]});
  retail.tents.visible = false;
  for (let i = 0; i < 6; i++) {
    c.showChar(cast.crowd[i], STORE_EXT_X - 4.2 + i * 1.45, -0.35, 0.58, i % 2 === 0 ? 'rest' : 'think', 'neutral', 0.02);
  }
  c.overlay().show('actTag', {a: 'ACT 1 · NINTENDO WAS LOSING'});
  k.focus(() => V(STORE_EXT_X - 0.5, 1.4, -0.45), 3.0);
  rig.set({pos: V(STORE_EXT_X - 4.8, 1.78, 6.8), target: V(STORE_EXT_X - 2.2, 1.65, -1.8), mm: 24, roll: 0});
  yield* c.glide('s15a', {pos: V(STORE_EXT_X + 2.4, 1.78, 6.8), target: V(STORE_EXT_X + 0.8, 1.65, -1.8), mm: 24, roll: 0});

  // [S15a] Animated 3D bar chart: PS2 shoots past 150M!
  c.cut('charts', {mood: 'golden', sunAzim: -112, fill: 0.85, fillOff: [-6, 5, 5]});
  const t15 = c.now();
  c.runAnim((t) => {
    const u = smooth((t - t15) / 1.4);
    charts.configureBars('ps2-gc', [
      {x: -1.35, h: 2.45 * u, color: '#3B6EA5', top: '150M+', bot: 'PS2'},
      {x: 1.35, h: 0.06, color: '#6E5CC2', top: '~22M', bot: 'GAMECUBE'},
    ]);
  });
  c.showBoard(' 150M+  ', 'playstation 2 sales');
  k.focus(() => V(CHARTS_X, 1.7, 0), 3);
  rig.set({pos: V(CHARTS_X, 2.35, 9.2), target: V(CHARTS_X, 1.78, 0), mm: 27, roll: 0});
  yield* c.glide('s15b', {pos: V(CHARTS_X - 0.35, 2.48, 8.6), target: V(CHARTS_X - 0.25, 1.85, 0), mm: 29, roll: 0});

  // [S15b] Snap cut on "GameCube": tiny bar beside towering PS2!
  const t15b = c.now();
  c.runAnim((t) => {
    const u = smooth((t - t15b) / 0.55);
    charts.configureBars('ps2-gc', [
      {x: -1.35, h: 2.45, color: '#3B6EA5', top: '150M+', bot: 'PS2'},
      {x: 1.35, h: 0.42 * u, color: '#6E5CC2', top: '~22M', bot: 'GAMECUBE'},
    ]);
  });
  c.showBoard('  ~22M  ', 'gamecube lifetime');
  rig.set({pos: V(CHARTS_X + 1.55, 1.42, 4.15), target: V(CHARTS_X + 0.95, 0.92, 0), mm: 40, roll: 0});
  yield* c.glide('s16', {pos: V(CHARTS_X + 1.25, 1.45, 4.65), target: V(CHARTS_X + 0.65, 1.05, 0), mm: 38, roll: 0});

  // [S16] Graphics morph: blocky retro low-poly avatar vs sleek high-detail mascot (with Host!)
  c.cut('studio', {mood: 'golden', sunAzim: -115, fill: 0.9, fillOff: [-6, 4.5, 4.5]});
  stage.clearStudio(true, false);
  stage.sBlocky.visible = true;
  stage.sBlocky.position.set(-0.78, 0.72, 0);
  stage.sBlocky.scale.setScalar(0.85);
  c.showChar(cast.gamer, STUDIO_X + 0.78, 0, -0.22, 'hips', 'determined', 0.72);
  c.runAnim((t) => {
    stage.sBlocky.rotation.y = Math.sin(t * 1.4) * 0.35;
  });
  c.showBoard(' POWER  ', 'the graphics race');
  k.focus(() => V(STUDIO_X, 1.35, 0), 4);
  rig.set({pos: V(STUDIO_X, 1.58, 4.35), target: V(STUDIO_X, 1.32, 0), mm: 34, roll: 0});
  yield* c.glide('s17', {pos: V(STUDIO_X, 1.62, 3.65), target: V(STUDIO_X, 1.35, 0), mm: 38, roll: 0});

  // [S17] Respectful editorial tribute card for Satoru Iwata, Nintendo President
  c.cut('studio', {mood: 'golden', sunAzim: -115, fill: 0.7});
  stage.clearStudio(false, false);
  c.overlay().show('iwata');
  rig.set({pos: V(STUDIO_X, 1.8, 5.2), target: V(STUDIO_X, 1.8, -5), mm: 30, roll: 0});
  yield* c.glide('s18', {pos: V(STUDIO_X, 1.8, 4.2), target: V(STUDIO_X, 1.8, -5), mm: 34, roll: 0});

  // [S18] Red Ocean: circling sharks SONY & MICROSOFT tearing at each other!
  c.cut('ocean', {mood: 'golden', sunAzim: -22, fill: 0.42, fillOff: [-6, 8, 8]});
  c.showBoard('RED SEA ', 'fighting over the same gamers');
  k.focus(() => V(OCEAN_X - 6.6, 0.5, -4.0), 2.5);
  rig.set({pos: V(OCEAN_X - 6.6, 4.2, 6.2), target: V(OCEAN_X - 6.6, 0.6, -4.0), mm: 28, roll: 0});
  yield* c.glide('s19', {pos: V(OCEAN_X - 5.2, 4.6, 7.6), target: V(OCEAN_X - 5.2, 0.7, -4.2), mm: 28, roll: 0});

  // [S19] Camera rises & glides across the foam seam to reveal the vast calm BLUE OCEAN!
  c.showBoard('BLUE SEA', 'brand-new players');
  yield* c.glide('s20', {pos: V(OCEAN_X + 0.8, 5.2, 12.8), target: V(OCEAN_X + 1.4, 1.15, -5.2), mm: 26, roll: 0});

  // [S20] Mom walking past kid's game, annoyed!
  c.cut('living', {mood: 'golden', sunAzim: -112, fill: 0.95, lamp: 2.2});
  living.resetProps('shooter');
  living.coffee.visible = false;
  c.showChar(cast.kid, 0.45, -0.55, 2.45, 'hold', 'determined', 0.048);
  c.showChar(cast.mom, -1.65, 0.45, 0.55, 'hips', 'annoyed', 0.048);
  k.focus(() => cast.mom.faceCenter(), 5);
  rig.set({pos: V(-0.2, 1.25, 2.85), target: V(-0.85, 1.05, 0.1), mm: 34, roll: 0});
  yield* c.glide('s21', {pos: V(-0.35, 1.25, 2.45), target: V(-0.95, 1.05, 0.1), mm: 36, roll: 0});

  // [S21] Grandpa holding complex gamepad — buttons glow red one by one!
  c.cut('living', {mood: 'golden', sunAzim: -112, fill: 0.95, lamp: 2.4});
  living.resetProps('shooter');
  c.showChar(cast.grandpa, -0.55, -0.1, 0.25, 'hold', 'worried', 0.048);
  props.grandpaPad.group.visible = true;
  c.runAnim((t) => {
    props.grandpaPad.setGlow(0.4 + 0.6 * Math.abs(Math.sin(t * 7)));
  });
  k.focus(() => cast.grandpa.faceCenter(), 6);
  rig.set({pos: V(0.15, 1.22, 2.15), target: V(-0.42, 0.98, -0.15), mm: 42, roll: 0});
  yield* c.glide('s22', {pos: V(-0.05, 1.20, 1.72), target: V(-0.48, 0.96, -0.15), mm: 46, roll: 0});

  // [S22] Tokyo Game Show 2005 keynote reveal — executive holds upright TV-remote controller!
  c.cut('keynote', {mood: 'dusk', sunAzim: -110, fill: 0.35, stage: 4.2, stagePos: [KEYNOTE_X, 3.8, 1.8], stageCol: '#E6F7FF'});
  stage.setKeynoteScreen('TOKYO GAME SHOW · 2005', 'A CONTROLLER ANYONE RECOGNIZES', CYAN);
  stage.kBoard.visible = false;
  stage.kPed.visible = false;
  stage.kMove.group.visible = false;
  stage.kKinect.group.visible = false;
  stage.kWiiu.visible = false;
  stage.kXbone.visible = false;
  c.showChar(cast.exec0, KEYNOTE_X, -1.1, 0.12, 'present', 'happy', 0.44);
  props.execRemote.group.visible = true;
  k.focus(() => cast.exec0.faceCenter(), 5);
  rig.set({pos: V(KEYNOTE_X + 0.3, 1.95, 4.45), target: V(KEYNOTE_X, 1.92, -1.6), mm: 24, roll: 0});
  yield* c.glide('s23', {pos: V(KEYNOTE_X + 0.1, 1.82, 2.65), target: V(KEYNOTE_X - 0.1, 1.62, -1.2), mm: 32, roll: 0});

  // [S23] Three quick cuts: sword -> tennis racket -> steering wheel!
  c.cut('studio', {mood: 'golden', sunAzim: -115, fill: 0.95});
  stage.clearStudio(false, false);
  stage.sRem.group.visible = true;
  stage.sRem.group.scale.setScalar(2.4);
  stage.sRem.group.position.set(0, 1.25, 0);
  stage.swordBlade.visible = true;
  c.showBoard(' SWORD  ', 'swing it like a...');
  c.runAnim((t) => {
    const a = Math.sin(t * 9) * 0.65;
    stage.sRem.group.rotation.set(0, 0.25, a);
    stage.swordBlade.position.set(-Math.sin(a) * 0.78, 1.25 + Math.cos(a) * 0.78, 0);
    stage.swordBlade.rotation.z = a;
  });
  k.focus(() => V(STUDIO_X, 1.5, 0), 5);
  rig.set({pos: V(STUDIO_X, 1.65, 3.25), target: V(STUDIO_X, 1.55, 0), mm: 36, roll: 0});
  yield* c.wait('racket');

  stage.swordBlade.visible = false;
  stage.racketHoop.visible = true;
  c.showBoard(' RACKET ', 'swing it like a...');
  c.runAnim((t) => {
    const a = Math.sin(t * 10 + 1) * 0.75;
    stage.sRem.group.rotation.set(0, 0.15, a);
    stage.racketHoop.position.set(-Math.sin(a) * 0.72, 1.25 + Math.cos(a) * 0.72, 0);
    stage.racketHoop.rotation.z = a;
  });
  yield* c.wait('wheel');

  stage.racketHoop.visible = false;
  stage.wheelHoop.visible = true;
  stage.sRem.group.rotation.set(0, 0, Math.PI / 2);
  c.showBoard(' WHEEL  ', 'steer like a...');
  c.runAnim((t) => {
    const a = Math.sin(t * 7) * 0.55;
    stage.sRem.group.position.set(0, 1.55, 0);
    stage.sRem.group.rotation.set(0, 0, Math.PI / 2 + a);
    stage.wheelHoop.position.set(0, 1.55, 0);
    stage.wheelHoop.rotation.z = a;
  });
  yield* c.wait('s24');

  // [S24] News anchor reading the name "Wii", holding back a smirk/laugh!
  c.cut('news', {mood: 'golden', sunAzim: -110, fill: 1.0, fillOff: [-4, 4, 5]});
  c.showChar(cast.anchor, NEWS_X, -0.78, 0.05, 'sit', 'smug', 0.36);
  k.focus(() => cast.anchor.faceCenter(), 5);
  rig.set({pos: V(NEWS_X, 1.38, 2.25), target: V(NEWS_X + 0.18, 1.28, -0.8), mm: 38, roll: 0});
  yield* c.glide('s25', {pos: V(NEWS_X, 1.38, 1.88), target: V(NEWS_X + 0.22, 1.28, -0.8), mm: 42, roll: 0});

  // [S25] Retro forum posts scrolling past quickly!
  c.cut('studio', {mood: 'dusk', fill: 0.4});
  stage.clearStudio(false, true);
  c.overlay().show('forum');
  yield* c.wait('s26');

  // [S26] Minimal handwritten matte-black beat card (exact attachment vibe!): "Nobody laughed for long."
  c.cut('studio', {mood: 'dusk'});
  c.card().show('Nobody laughed for long.', {style: 'hand', size: 118});
  yield* c.wait('s26.end', 0.2);

  // [S27] Rapidly flipping wall calendar landing on NOVEMBER 2006! (Silent visual + page flips + boom!)
  c.card().hideNow();
  c.cut('studio', {mood: 'golden', sunAzim: -115, fill: 0.65});
  stage.clearStudio(false, false);
  c.overlay().show('calendar');
  yield* c.wait('s28');
}
