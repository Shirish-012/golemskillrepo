// ACT 4: THE REAL KILLER | S58–S70
import {ThreadGenerator} from '@motion-canvas/core';
import {EpisodeCtx} from '../ctx';
import {V, clamp01} from '../helpers';
import {CHARTS_X} from '../sets/charts';
import {WAIT_X} from '../sets/public';
import {GARAGE_X, STORE_INT_X} from '../sets/retail';
import {STUDIO_X} from '../sets/stage';

export function* directAct4(c: EpisodeCtx): ThreadGenerator {
  const {k, cast, props, living, retail, stage, charts} = c;
  const {rig} = k;

  // [S58] 2007: glowing smartphone rises into focus on dark dramatic studio pedestal!
  c.cut('studio', {mood: 'dusk', sunAzim: -115, fill: 0.72, stage: 3.5, stagePos: [STUDIO_X, 2.8, 2.0], stageCol: '#D8F2FF'});
  stage.clearStudio(true, true);
  stage.ped.visible = true;
  stage.sPhone.visible = true;
  stage.sPhone.position.set(0, 1.18, 0);
  stage.sPhone.scale.setScalar(2.4);
  c.overlay().show('actTag', {a: 'ACT 4 · THE REAL KILLER'});
  c.runAnim((t) => {
    stage.sPhone.rotation.y = Math.sin(t * 1.1) * 0.28;
  });
  c.showBoard('  2007  ', 'the smartphone arrives');
  k.focus(() => V(STUDIO_X, 1.18, 0), 6);
  rig.set({pos: V(STUDIO_X + 0.35, 1.28, 3.35), target: V(STUDIO_X, 1.15, 0), mm: 34, roll: 0});
  yield* c.glide('s59', {pos: V(STUDIO_X, 1.22, 2.35), target: V(STUDIO_X, 1.18, 0), mm: 42, roll: 0});

  // [S59] 2008 App Store — colorful app icons pop into a sleek grid!
  c.cut('studio', {mood: 'dusk', fill: 0.45});
  stage.clearStudio(false, true);
  c.overlay().show('appgrid');
  yield* c.wait('s60');

  // [S60] Split screen of original stylized mobile games (slingshot bird + gem-match puzzle)!
  c.cut('studio', {mood: 'golden', fill: 0.55});
  stage.clearStudio(false, false);
  c.overlay().show('mobileSplit');
  yield* c.wait('s61');

  // [S61] Mom playing on her glowing phone in a quiet waiting room!
  c.cut('waitrm', {mood: 'golden', sunAzim: -108, fill: 0.9, fillOff: [-4, 3, 4]});
  c.showChar(cast.mom, WAIT_X - 0.88, -1.2, 0.18, 'sit', 'happy', 0.16);
  cast.mom.j.shL.rotation.set(-0.95, 0, -0.22);
  cast.mom.j.shR.rotation.set(-0.95, 0, 0.22);
  cast.mom.j.elL.rotation.set(-0.85, 0, 0);
  cast.mom.j.elR.rotation.set(-0.85, 0, 0);
  props.momPhone.visible = true;
  k.focus(() => cast.mom.faceCenter(), 5.5);
  rig.set({pos: V(WAIT_X + 0.15, 1.22, 1.45), target: V(WAIT_X - 0.68, 0.98, -1.15), mm: 36, roll: 0});
  yield* c.glide('s62', {pos: V(WAIT_X - 0.15, 1.18, 0.85), target: V(WAIT_X - 0.78, 0.96, -1.15), mm: 42, roll: 0});

  // [S62] Grandpa happily playing on a tablet — dark unplugged Wii sitting behind him!
  c.cut('living', {mood: 'dusk', sunAzim: -112, fill: 0.78, lamp: 1.8});
  living.resetProps('off');
  living.wii.setLed(0);
  living.coffee.visible = false;
  c.showChar(cast.grandpa, -0.75, -0.15, 0.28, 'hold', 'happy', 0.048);
  props.grandpaTablet.visible = true;
  k.focus(() => cast.grandpa.faceCenter(), 6);
  rig.set({pos: V(-0.15, 1.24, 2.25), target: V(-0.45, 1.0, -0.2), mm: 36, roll: 0});
  yield* c.glide('s63', {pos: V(0.55, 1.22, 1.85), target: V(0.65, 0.98, -1.45), mm: 34, roll: 0});

  // [S63] Family unboxing a huge new flat-screen 55" HDTV!
  c.cut('living', {mood: 'golden', sunAzim: -112, fill: 0.95, lamp: 2.4});
  living.resetProps('hd');
  living.coffee.visible = false;
  living.bigTvBox.visible = true;
  c.showChar(cast.dad, -1.35, 0.15, 0.75, 'cheer', 'happy', 0.048);
  c.showChar(cast.mom, 1.65, 0.15, -0.75, 'present', 'happy', 0.048);
  k.focus(() => V(0.15, 0.85, 0.15), 4);
  rig.set({pos: V(0.15, 1.38, 3.65), target: V(0.15, 0.92, 0.15), mm: 28, roll: 0});
  yield* c.glide('s64', {pos: V(0.15, 1.35, 2.95), target: V(0.15, 0.92, 0.15), mm: 31, roll: 0});

  // [S64] Split screen: crisp HD PS3 vs blurry stretched 480p SD Wii with animated wipe!
  c.cut('studio', {mood: 'dusk', fill: 0.45});
  stage.clearStudio(false, true);
  c.overlay().show('hdSplit');
  yield* c.wait('s65');

  // [S65] Animated shopping basket holding just TWO games: SPORTS and FIT!
  c.cut('storeInt', {mood: 'golden', fill: 0.75});
  retail.shovelGroup.visible = false;
  retail.twoGameGroup.visible = true;
  retail.wiiuShelfGroup.visible = false;
  c.overlay().show('basket');
  rig.set({pos: V(STORE_INT_X, 1.6, 2.8), target: V(STORE_INT_X, 1.4, -2.2), mm: 30, roll: 0});
  yield* c.glide('s66', {pos: V(STORE_INT_X + 0.4, 1.6, 2.8), target: V(STORE_INT_X, 1.4, -2.2), mm: 30, roll: 0});

  // [S66] Slow pan across the mostly-empty retail shelf past just SPORTS & FIT!
  c.overlay().hideNow();
  k.focus(() => V(STORE_INT_X, 1.65, -2.15), 4);
  rig.set({pos: V(STORE_INT_X - 2.15, 1.72, 0.65), target: V(STORE_INT_X - 1.85, 1.68, -2.15), mm: 38, roll: 0});
  yield* c.glide('s67', {pos: V(STORE_INT_X + 1.85, 1.72, 0.65), target: V(STORE_INT_X + 1.55, 1.68, -2.15), mm: 38, roll: 0});

  // [S67] 3D sales line graph: climbs, peaks late 2000s, then slides steeply down!
  c.cut('charts', {mood: 'dusk', sunAzim: -115, fill: 0.8});
  const t67 = c.now();
  const s68T = c.tl.t('s68');
  c.runAnim((t) => {
    const u = clamp01((t - t67) / Math.max(0.8, (s68T - t67) * 0.82));
    charts.setLineProgress(u);
  });
  c.showBoard('  PEAK  ', 'wii annual sales trend');
  k.focus(() => V(CHARTS_X, 1.8, 0), 3);
  rig.set({pos: V(CHARTS_X - 0.5, 2.25, 9.2), target: V(CHARTS_X, 1.72, 0), mm: 27, roll: 0});
  yield* c.glide('s68', {pos: V(CHARTS_X + 0.55, 2.15, 8.6), target: V(CHARTS_X + 0.2, 1.68, 0), mm: 29, roll: 0});

  // [S68] Price tag slashed with red ink: $249 -> $199 (Sept 2009)!
  c.cut('studio', {mood: 'dusk', fill: 0.55});
  stage.clearStudio(false, false);
  c.overlay().show('priceCut');
  yield* c.wait('s69');

  // [S69] Match cut: crowded cheerful Wii party room -> exact same room empty, dusk, remotes on rug!
  c.cut('living', {mood: 'golden', sunAzim: -112, fill: 0.95, lamp: 2.6});
  living.resetProps('party');
  living.coffee.visible = false;
  c.showChar(cast.mom, -1.45, -0.25, 0.45, 'cheer', 'happy', 0.048);
  c.showChar(cast.dad, -0.45, -0.35, 0.12, 'wave', 'happy', 0.048);
  c.showChar(cast.kid, 0.45, -0.15, -0.35, 'cheer', 'happy', 0.048);
  c.showChar(cast.grandma, 1.35, -0.25, -0.55, 'wave', 'happy', 0.048);
  k.focus(() => V(0, 1.05, -0.25), 3.5);
  rig.set({pos: V(0, 1.36, 3.45), target: V(0, 1.05, -0.35), mm: 27, roll: 0});
  yield* c.wait('s69empty');

  // Exact locked-camera match cut into quiet empty dusk living room!
  c.cut('living', {mood: 'dusk', sunAzim: -112, fill: 0.48, lamp: 1.0});
  living.resetProps('off');
  living.wii.setLed(0);
  living.coffee.visible = false;
  living.carpetRemote.group.visible = true;
  living.carpetRemote.setLed(0);
  living.carpetRemote2.group.visible = true;
  rig.set({pos: V(0, 1.36, 3.45), target: V(0, 1.05, -0.35), mm: 27, roll: 0});
  yield* c.glide('s70', {pos: V(0, 1.28, 2.75), target: V(0, 0.85, -0.25), mm: 30, roll: 0});

  // [S70] Wii box sitting in a garage-sale bin with "$20" tag — slow push-in past driveway dressing!
  c.cut('garage', {mood: 'golden', sunAzim: -120, fill: 0.55, fillOff: [-5, 4, 5]});
  k.focus(() => V(GARAGE_X, 1.18, -1.5), 4.5);
  rig.set({pos: V(GARAGE_X + 0.35, 1.62, 2.05), target: V(GARAGE_X, 1.25, -1.5), mm: 26, roll: 0});
  yield* c.glide('s71', {pos: V(GARAGE_X + 0.18, 1.42, 0.78), target: V(GARAGE_X + 0.06, 1.15, -1.5), mm: 36, roll: 0});
}
