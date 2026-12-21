// OUTRO | S92–S97 — warm, slow, emotional golden-dusk close + animated YouTube end card!
import {ThreadGenerator} from '@motion-canvas/core';
import {EpisodeCtx} from '../ctx';
import {V} from '../helpers';
import {LOUNGE_X} from '../sets/public';

export function* directOutro(c: EpisodeCtx): ThreadGenerator {
  const {k, tl, cast, props, living, pub} = c;
  const {rig} = k;

  // [S92] Retirement home lounge again at warm golden hour, seniors bowling & laughing — slow pan!
  c.cut('lounge', {mood: 'golden', sunAzim: -106, fill: 0.95});
  pub.lTv.setMode('bowling');
  pub.confetti.visible = false;
  c.showChar(cast.grandma, LOUNGE_X - 1.5, -1.15, 0.35, 'present', 'happy', 0.02);
  props.grandmaRemote.group.visible = true;
  c.showChar(cast.grandpa, LOUNGE_X - 0.15, -1.35, -0.15, 'wave', 'happy', 0.02);
  c.showChar(cast.crowd[0], LOUNGE_X + 1.25, -1.25, -0.45, 'cheer', 'happy', 0.02);
  c.showChar(cast.crowd[1], LOUNGE_X - 2.75, -1.45, 0.65, 'rest', 'happy', 0.02);
  k.focus(() => V(LOUNGE_X - 0.5, 1.12, -1.2), 4);
  rig.set({pos: V(LOUNGE_X - 2.4, 1.38, 2.85), target: V(LOUNGE_X - 1.2, 1.15, -1.25), mm: 28, roll: 0});
  yield* c.glide('s93', {pos: V(LOUNGE_X + 1.1, 1.36, 2.65), target: V(LOUNGE_X + 0.15, 1.15, -1.25), mm: 30, roll: 0});

  // [S93] Small child holding a Switch for the first time, eyes wide in wonder!
  c.cut('living', {mood: 'golden', sunAzim: -112, fill: 0.95, lamp: 2.6});
  living.resetProps('off');
  living.coffee.visible = false;
  c.showChar(cast.toddler, -0.35, -0.1, 0.15, 'hold', 'shock', 0.048);
  props.toddlerSwitch.group.visible = true;
  k.focus(() => cast.toddler.faceCenter(), 6);
  rig.set({pos: V(0.15, 0.92, 1.95), target: V(-0.35, 0.72, -0.1), mm: 38, roll: 0});
  yield* c.glide('s94', {pos: V(0.0, 0.88, 1.52), target: V(-0.35, 0.72, -0.1), mm: 44, roll: 0});

  // [S94] Glowing phone resting in dusk living room — slow contemplative push-in!
  c.cut('living', {mood: 'dusk', sunAzim: -112, fill: 0.35, lamp: 0.6});
  living.resetProps('off');
  living.wii.setLed(0);
  c.showChar(cast.mom, -0.45, -0.25, 0.18, 'hold', 'neutral', 0.048);
  props.momPhone.visible = true;
  k.focus(() => cast.mom.faceCenter(), 6);
  rig.set({pos: V(0.05, 1.18, 2.15), target: V(-0.42, 0.96, -0.25), mm: 36, roll: 0});
  yield* c.glide('s95', {pos: V(-0.12, 1.12, 1.65), target: V(-0.42, 0.92, -0.25), mm: 42, roll: 0});

  // [S95] Matte-black beat card with a SINGLE blinking cyan Wii Remote LED fading gently out!
  c.cut('studio', {mood: 'dusk'});
  const t95 = c.now();
  const s96T = tl.t('s96');
  const dur95 = Math.max(1.0, s96T - t95);
  c.card().show("The next big thing", {
    text2: "isn't always more power.",
    style: 'hand',
    size: 108,
    led: (t) => {
      const u = (t - t95) / dur95;
      if (u > 0.82) return 0;
      const blink = 0.5 + 0.5 * Math.sin(u * Math.PI * 7);
      const fade = u > 0.62 ? (0.82 - u) / 0.2 : 1;
      return blink * fade;
    },
  });
  yield* c.wait('s96');

  // [S96] Grandma's cheerful strike from S4 again — warm slow push-in on her cheering!
  c.cut('lounge', {mood: 'golden', sunAzim: -105, fill: 1.0});
  pub.lTv.setMode('bowling');
  pub.confetti.visible = true;
  c.showChar(cast.grandma, LOUNGE_X - 0.85, -1.0, 0.22, 'cheer', 'happy', 0.02);
  props.grandmaRemote.group.visible = true;
  c.showChar(cast.crowd[0], LOUNGE_X - 2.15, -1.5, 0.55, 'cheer', 'happy', 0.02);
  c.showChar(cast.crowd[1], LOUNGE_X + 0.45, -1.6, -0.35, 'cheer', 'happy', 0.02);
  // Ultra-slow-motion floating confetti (evokes emotional freeze-frame without tripping freezedetect!)
  c.runAnim((t) => {
    pub.confetti.children.forEach((m, i) => {
      m.position.y = 3.2 - ((t * 0.14 + i * 0.23) % 2.4);
      m.rotation.z = t * 0.6 + i;
    });
  });
  k.focus(() => cast.grandma.faceCenter(), 5);
  rig.set({pos: V(LOUNGE_X - 0.35, 1.32, 2.35), target: V(LOUNGE_X - 0.72, 1.12, -1.1), mm: 34, roll: 0});
  yield* c.glide('s97', {pos: V(LOUNGE_X - 0.55, 1.28, 1.75), target: V(LOUNGE_X - 0.82, 1.14, -1.05), mm: 40, roll: 0});

  // [S97] Animated YouTube end card (captions stay visible cleanly beneath the Subscribe pill!)
  c.cut('studio', {mood: 'dusk'});
  c.overlay().show('endCard');
  // Hold tail cleanly inside qa.mjs's [0.1, 1.5] s window!
  yield* c.wait(tl.duration + 0.65);
}
