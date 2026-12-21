// HOOK | S1–S13 (0:00 – ~0:33) — fast, punchy 1-3 s cuts!
import {ThreadGenerator, spawn} from '@motion-canvas/core';
import {EpisodeCtx} from '../ctx';
import {V, clamp01} from '../helpers';
import {ALLEY_X, THRIFT_X} from '../sets/retail';
import {LOUNGE_X, REHAB_X} from '../sets/public';
import {STUDIO_X} from '../sets/stage';

export function* directHook(c: EpisodeCtx): ThreadGenerator {
  const {k, cast, props, living, pub, stage} = c;
  const {rig} = k;

  // [S1, 0:00-2.00] White Wii Remote flies out of host's hand in slow motion, strap snapping!
  c.cut('living', {mood: 'golden', sunAzim: -112, fill: 1.0, lamp: 2.2});
  living.resetProps('tennis');
  c.showChar(cast.host, -1.28, 0.25, 0.98, 'reach', 'shock', 0.048);
  living.flyRemote.group.visible = true;
  c.runAnim((_t, dt) => {
    const u = clamp01(dt / 2.0);
    living.flyRemote.group.position.set(-0.82 + u * 1.15, 1.08 + Math.sin(u * Math.PI) * 0.16, 0.55 - u * 1.15);
    living.flyRemote.group.rotation.set(-0.28 + u * 0.85, 0.30 + u * 0.65, -0.78 + u * 1.05);
    const snapped = dt >= 0.45;
    living.flyRemote.setSnapped(snapped, snapped ? clamp01((dt - 0.45) / 1.4) * 0.65 : 0);
    living.snapSparks.visible = dt >= 0.45 && dt < 1.15;
    if (living.snapSparks.visible) {
      living.snapSparks.position.set(
        living.flyRemote.group.position.x - 0.14,
        living.flyRemote.group.position.y - 0.10,
        living.flyRemote.group.position.z - 0.02,
      );
      living.snapSparks.rotation.z = dt * 2.2;
      living.snapSparks.scale.setScalar(0.8 + Math.sin(((dt - 0.45) / 0.7) * Math.PI) * 0.55);
    }
  });
  k.focus(() => living.flyRemote.group.position.clone(), 7);
  rig.set({pos: V(0.78, 1.38, 2.52), target: V(-0.62, 1.16, -0.22), mm: 30, roll: 0.025});
  // Start scene background threads right after frame 0 is synchronously set!
  k.start({drift: 0.025});
  yield* c.glide(2.0, {pos: V(0.88, 1.36, 2.15), target: V(-0.22, 1.20, -0.65), mm: 33, roll: 0.015});

  // [S2, 2.00-s3] TV screen shatters! Hard impact shake + flash + dead silence!
  c.cut('living', {mood: 'golden', sunAzim: -112, fill: 0.85, lamp: 1.8});
  living.resetProps('shatter');
  k.focus(() => V(1.15, 1.48, -2.95), 4);
  rig.set({pos: V(1.15, 1.50, -0.45), target: V(1.15, 1.48, -2.95), mm: 36, roll: 0});
  spawn(k.flash('#FFFFFF', 0.22, 0.75));
  spawn(rig.shake(0.14, 0.35));
  yield* c.glide('s3', {pos: V(1.15, 1.50, -0.82), target: V(1.15, 1.48, -2.95), mm: 34, roll: 0});

  // [S3, s3-s4] Matte-black handwritten beat card: "2006" slams in, then minimal subtitle!
  c.cut('studio', {mood: 'dusk'});
  c.card().show('2006', {style: 'slam', size: 240, sub: 'A little white stick changed everything.'});
  yield* c.wait('s4');

  // [S4, s4-s5] Grandmother in retirement home lounge bowls a STRIKE! Room erupts!
  c.cut('lounge', {mood: 'golden', sunAzim: -105, fill: 0.95, fillOff: [-5, 3, 4], lamp: 0});
  pub.lTv.setMode('bowling');
  pub.confetti.visible = true;
  c.showChar(cast.grandma, LOUNGE_X - 1.35, -1.1, 0.65, 'cheer', 'happy', 0.02);
  props.grandmaRemote.group.visible = true;
  c.showChar(cast.crowd[0], LOUNGE_X - 2.65, -1.8, 0.85, 'cheer', 'happy', 0.02);
  c.showChar(cast.crowd[1], LOUNGE_X - 0.15, -2.2, 0.15, 'cheer', 'happy', 0.02);
  c.runAnim((t) => {
    pub.confetti.children.forEach((m, i) => {
      m.position.y = 3.4 - (((t * 1.1 + i * 0.23) % 2.8));
      m.rotation.x = t * 4 + i;
      m.rotation.z = t * 3 + i;
    });
  });
  k.focus(() => cast.grandma.faceCenter(), 5);
  rig.set({pos: V(LOUNGE_X - 0.1, 1.32, 2.2), target: V(LOUNGE_X - 0.4, 1.12, -2.2), mm: 28, roll: 0});
  yield* c.glide('s5', {pos: V(LOUNGE_X - 0.35, 1.30, 1.75), target: V(LOUNGE_X - 0.45, 1.12, -2.2), mm: 30, roll: 0});

  // [S5, s5-s6] Rehab patient balancing on Balance Board, therapist steadying them!
  c.cut('rehab', {mood: 'golden', sunAzim: -115, fill: 1.0, fillOff: [-5, 3, 4]});
  pub.rTv.setMode('fitness');
  c.showChar(cast.patient, REHAB_X - 0.2, -0.55, 0.35, 'present', 'happy', 0.12);
  c.showChar(cast.therapist, REHAB_X - 1.15, -0.65, 1.25, 'hold', 'happy', 0.02);
  k.focus(() => cast.patient.faceCenter(), 5);
  rig.set({pos: V(REHAB_X + 0.4, 1.44, 2.45), target: V(REHAB_X - 0.45, 1.02, -0.65), mm: 31, roll: 0});
  yield* c.glide('s6', {pos: V(REHAB_X + 0.2, 1.42, 2.05), target: V(REHAB_X - 0.45, 1.02, -0.65), mm: 33, roll: 0});

  // [S6, s6-s7] Family laughing & playfully fighting over the controller!
  c.cut('living', {mood: 'golden', sunAzim: -112, fill: 0.95, lamp: 2.6});
  living.resetProps('party');
  living.coffee.visible = false;
  c.showChar(cast.mom, -1.35, -0.2, 0.95, 'reach', 'happy', 0.048);
  c.showChar(cast.dad, 0.05, -0.15, -0.85, 'raise', 'wink', 0.048);
  props.dadRemote.group.visible = true;
  c.showChar(cast.kid, -0.65, 0.35, 0.15, 'cheer', 'happy', 0.048);
  c.runAnim((t) => {
    cast.dad.root.position.y = 0.048 + Math.abs(Math.sin(t * 7)) * 0.08;
    cast.kid.root.position.y = 0.048 + Math.abs(Math.sin(t * 9 + 1)) * 0.12;
  });
  k.focus(() => cast.kid.faceCenter(), 4.5);
  rig.set({pos: V(-0.1, 1.28, 3.1), target: V(-0.4, 1.02, -0.5), mm: 29, roll: -0.02});
  yield* c.glide('s7', {pos: V(-0.45, 1.32, 2.55), target: V(-0.4, 1.05, -0.5), mm: 32, roll: 0.02});

  // [S7, s7-s8] Wii, PS3, Xbox 360 side by side on dressed gallery pedestal — push in on Wii!
  c.cut('studio', {mood: 'golden', sunAzim: -115, fill: 0.85, fillOff: [-6, 4.5, 4.5]});
  stage.clearStudio(true, false);
  stage.trioPlates.visible = true;
  stage.sPs3.visible = true;
  stage.sPs3.scale.setScalar(1.58);
  stage.sPs3.position.set(-0.84, 0.725, 0);
  stage.sPs3.rotation.y = 0.28;
  stage.sWii.group.visible = true;
  stage.sWii.group.scale.setScalar(1.58);
  stage.sWii.group.position.set(0, 0.725, 0.06);
  stage.s360.visible = true;
  stage.s360.scale.setScalar(1.58);
  stage.s360.position.set(0.84, 0.725, 0);
  stage.s360.rotation.y = -0.28;
  c.showBoard('  2006  ', 'console generation');
  k.focus(() => V(STUDIO_X, 1.05, 0), 4);
  rig.set({pos: V(STUDIO_X, 1.38, 3.95), target: V(STUDIO_X, 1.08, 0), mm: 32, roll: 0});
  yield* c.glide('s8', {pos: V(STUDIO_X, 1.28, 3.15), target: V(STUDIO_X, 1.08, 0.05), mm: 36, roll: 0});

  // [S8, s8-s9] Signature FlipBoard counter rolls cleanly to 100M+!
  c.showBoard(' 100M+  ', 'units sold worldwide');
  const t8Start = c.now();
  const s9T = c.tl.t('s9');
  c.runAnim((t) => {
    const u = clamp01((t - t8Start) / Math.max(0.5, (s9T - t8Start) * 0.75));
    const val = Math.round(u * 100);
    c.board().set(val >= 100 ? ' 100M+  ' : `  ${String(val).padStart(2, ' ')}M   `);
  });
  yield* c.glide('s9', {pos: V(STUDIO_X, 1.22, 2.35), target: V(STUDIO_X, 1.06, 0.06), mm: 42, roll: 0});

  // [S9, s9-s10] Music crashes! Hard cut: empty Wii box in dumpster in the rain (warm sconce rim!)
  c.cut('alley', {mood: 'dusk', sunAzim: -135, fill: 0.42, fillOff: [-4, 5, 4], lamp: 4.5, lampPos: [ALLEY_X + 1.25, 2.75, -3.5]});
  k.focus(() => V(ALLEY_X + 0.15, 1.45, -1.65), 4.5);
  rig.set({pos: V(ALLEY_X + 0.55, 1.85, 2.15), target: V(ALLEY_X + 0.05, 1.38, -1.65), mm: 28, roll: 0});
  spawn(rig.shake(0.10, 0.25));
  yield* c.glide('s10', {pos: V(ALLEY_X + 0.38, 1.72, 1.45), target: V(ALLEY_X + 0.08, 1.38, -1.65), mm: 33, roll: 0});

  // [S10, s10-s11] Kinect on dusty thrift-store shelf with "$5" tag & warm pendant light!
  c.cut('thrift', {mood: 'dusk', sunAzim: -105, fill: 0.72, fillOff: [-4, 3, 4], lamp: 3.8, lampPos: [THRIFT_X + 0.1, 1.45, -1.15]});
  k.focus(() => V(THRIFT_X + 0.12, 1.28, -2.1), 5);
  rig.set({pos: V(THRIFT_X + 0.25, 1.50, 1.55), target: V(THRIFT_X + 0.05, 1.44, -2.1), mm: 27, roll: 0});
  yield* c.glide('s11', {pos: V(THRIFT_X + 0.15, 1.44, 0.65), target: V(THRIFT_X + 0.12, 1.38, -2.1), mm: 33, roll: 0});

  // [S11, s11-s12] Financial report card — red operating loss circles itself!
  c.cut('studio', {mood: 'dusk', sunAzim: -115, fill: 0.5});
  stage.clearStudio(false, true);
  c.overlay().show('finance', {a: 'NINTENDO · ANNUAL FINANCIAL REPORT'});
  yield* c.wait('s12');

  // [S12, s12-s13] Headline clipping: "Microsoft ends Kinect production."
  c.cut('thrift', {mood: 'dusk', fill: 0.65});
  c.overlay().show('headline', {
    a: 'TECH DAILY · OCTOBER 2017',
    b: 'Microsoft ends Kinect production.',
    c: 'After seven years, the motion sensor era closes',
  });
  rig.set({pos: V(THRIFT_X - 0.4, 1.55, 1.3), target: V(THRIFT_X, 1.15, -2.2), mm: 32, roll: 0});
  yield* c.glide('s13', {pos: V(THRIFT_X + 0.2, 1.55, 1.3), target: V(THRIFT_X, 1.15, -2.2), mm: 32, roll: 0});

  // [S13, s13-s14] Wii Remote lying on carpet, slow push-in -> matte-black title card!
  c.cut('living', {mood: 'dusk', sunAzim: -112, fill: 0.6, lamp: 1.6});
  living.resetProps('off');
  living.coffee.visible = false;
  living.carpetRemote.group.visible = true;
  living.carpetRemote.setLed(0.35);
  k.focus(() => living.carpetRemote.group.position.clone(), 8);
  rig.set({pos: V(0.75, 0.72, 1.75), target: V(0.15, 0.08, 0.25), mm: 38, roll: 0});
  yield* c.glide('s13.end', {pos: V(0.45, 0.46, 1.15), target: V(0.15, 0.08, 0.25), mm: 44, roll: 0});
  c.card().show('What Happened to Motion Gaming?', {kicker: '2006 — 2017', sub: 'And why it never actually died.', style: 'hand', size: 108});
  yield* c.wait('s14');
}
