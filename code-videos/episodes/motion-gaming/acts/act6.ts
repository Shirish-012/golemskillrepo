// ACT 6: THE TWIST | S83–S91 — hopeful, energetic, triumphant!
import {ThreadGenerator, spawn} from '@motion-canvas/core';
import {EpisodeCtx} from '../ctx';
import {V, clamp01} from '../helpers';
import {PARK_X} from '../sets/public';
import {STUDIO_X, VR_X} from '../sets/stage';

export function* directAct6(c: EpisodeCtx): ThreadGenerator {
  const {k, cast, props, living, pub, stage} = c;
  const {rig} = k;

  // [S83] 2017 Switch: neon cyan & red Joy-Cons slide down & SNAP cleanly onto the tablet!
  c.cut('studio', {mood: 'golden', sunAzim: -112, fill: 0.95});
  stage.clearStudio(true, false);
  stage.sSwitch.group.visible = true;
  stage.sSwitch.group.scale.setScalar(2.65);
  stage.sSwitch.group.position.set(0, 1.25, 0);
  stage.sSwitch.setDetach(1);
  c.overlay().show('actTag', {a: 'ACT 6 · THE TWIST'});
  const tClick = c.tl.t('swclick');
  c.runAnim((t) => {
    const u = 1 - clamp01((t - (tClick - 0.18)) / 0.18);
    stage.sSwitch.setDetach(u);
    stage.sSwitch.group.rotation.y = Math.sin(t * 1.1) * 0.22;
  });
  k.focus(() => V(STUDIO_X, 1.28, 0), 5);
  rig.set({pos: V(STUDIO_X, 1.48, 3.35), target: V(STUDIO_X, 1.25, 0), mm: 34, roll: 0});
  yield* c.wait('swclick');
  spawn(rig.shake(0.06, 0.16));
  yield* c.glide('s84', {pos: V(STUDIO_X, 1.38, 2.55), target: V(STUDIO_X, 1.25, 0), mm: 40, roll: 0});

  // [S84] Player jogging energetically in place in front of sunny fitness TV!
  c.cut('living', {mood: 'golden', sunAzim: -112, fill: 0.95, lamp: 2.4});
  living.resetProps('fitness');
  living.coffee.visible = false;
  living.boardRug.visible = true;
  c.showChar(cast.mom, -0.35, 0.05, 0.35, 'hold', 'happy', 0.14);
  props.momRemote.group.visible = true;
  c.runAnim((t) => {
    cast.mom.root.position.y = 0.14 + Math.abs(Math.sin(t * 10)) * 0.08;
    cast.mom.root.rotation.z = Math.sin(t * 10) * 0.05;
  });
  k.focus(() => cast.mom.faceCenter(), 4.5);
  rig.set({pos: V(0.55, 1.32, 2.85), target: V(-0.15, 1.12, -0.45), mm: 32, roll: 0});
  yield* c.glide('s85', {pos: V(0.15, 1.28, 2.35), target: V(-0.25, 1.10, -0.35), mm: 35, roll: 0});

  // [S85] Host making subtle aiming movements + sleek 3-axis gyroscope rings graphic!
  c.cut('studio', {mood: 'golden', sunAzim: -112, fill: 0.95});
  stage.clearStudio(false, false);
  c.showChar(cast.host, STUDIO_X - 0.85, 0.0, 0.35, 'present', 'wink', 0.02);
  props.hostRemote.group.visible = true;
  c.overlay().show('gyro');
  k.focus(() => cast.host.faceCenter(), 5);
  rig.set({pos: V(STUDIO_X, 1.22, 3.15), target: V(STUDIO_X - 0.15, 1.02, 0), mm: 34, roll: 0});
  yield* c.glide('s86', {pos: V(STUDIO_X - 0.15, 1.22, 2.75), target: V(STUDIO_X - 0.25, 1.02, 0), mm: 36, roll: 0});

  // [S86] Switch counter rolls cleanly past 150,000,000+!
  c.cut('studio', {mood: 'golden', sunAzim: -112, fill: 0.95});
  stage.clearStudio(true, false);
  stage.sSwitch.group.visible = true;
  stage.sSwitch.group.scale.setScalar(2.65);
  stage.sSwitch.group.position.set(0, 1.25, 0);
  stage.sSwitch.setDetach(0);
  c.showBoard(' 150M+  ', 'nintendo switch units sold');
  const t86 = c.now();
  const s87T = c.tl.t('s87');
  c.runAnim((t) => {
    const u = clamp01((t - t86) / Math.max(0.5, (s87T - t86) * 0.72));
    const v = Math.round(u * 150);
    c.board().set(v >= 150 ? ' 150M+  ' : ` ${String(v).padStart(3, ' ')}M   `);
    stage.sSwitch.group.rotation.y = Math.sin(t * 1.4) * 0.28;
  });
  k.focus(() => V(STUDIO_X, 1.25, 0), 4.5);
  rig.set({pos: V(STUDIO_X, 1.42, 3.35), target: V(STUDIO_X, 1.22, 0), mm: 34, roll: 0});
  yield* c.glide('s87', {pos: V(STUDIO_X, 1.38, 2.65), target: V(STUDIO_X, 1.22, 0), mm: 38, roll: 0});

  // [S87] Stylized neon rhythm VR arena — glowing cyan & pink sabers slicing blocks!
  c.cut('vrArena', {mood: 'dusk', fill: 0.35});
  k.focus(() => V(VR_X, 1.35, -3.5), 3);
  rig.set({pos: V(VR_X, 1.65, 2.45), target: V(VR_X, 1.35, -4.5), mm: 24, roll: 0});
  yield* c.glide('s88', {pos: V(VR_X, 1.55, 1.45), target: V(VR_X, 1.38, -5.5), mm: 26, roll: 0});

  // [S88] Phone tilting smoothly horizontally to steer a racing game!
  c.cut('studio', {mood: 'golden', sunAzim: -112, fill: 0.95});
  stage.clearStudio(true, false);
  stage.sPhoneRace.visible = true;
  stage.sPhoneRace.scale.setScalar(2.6);
  stage.sPhoneRace.position.set(0, 1.32, 0);
  c.runAnim((t) => {
    stage.sPhoneRace.rotation.z = Math.PI / 2 + Math.sin(t * 5.2) * 0.42;
  });
  c.showBoard('  TILT  ', 'built into every phone');
  k.focus(() => V(STUDIO_X, 1.32, 0), 5);
  rig.set({pos: V(STUDIO_X, 1.48, 3.15), target: V(STUDIO_X, 1.32, 0), mm: 36, roll: 0});
  yield* c.glide('s89', {pos: V(STUDIO_X, 1.44, 2.65), target: V(STUDIO_X, 1.32, 0), mm: 40, roll: 0});

  // [S89] Player walking through sunlit golden park holding glowing AR phone toward floating gem!
  c.cut('park', {mood: 'golden', sunAzim: -115, fill: 0.5, fillOff: [-6, 5, 5]});
  c.showChar(cast.host, PARK_X - 0.15, 1.2, Math.PI, 'hold', 'happy', 0.02);
  props.hostPhone.visible = true;
  const t89 = c.now();
  c.runAnim((t) => {
    const dt = t - t89;
    cast.host.root.position.z = 1.2 - dt * 0.65;
    cast.host.root.position.y = 0.02 + Math.abs(Math.sin(t * 6.5)) * 0.05;
    pub.arGem.rotation.y = t * 2.4;
    pub.arGem.position.y = 1.35 + Math.sin(t * 3.2) * 0.15;
    pub.arRing.rotation.z = t * 1.6;
  });
  k.focus(() => pub.arGem.getWorldPosition(V(0, 0, 0)), 3.5);
  rig.set({pos: V(PARK_X + 1.45, 1.55, 3.85), target: V(PARK_X + 0.15, 1.25, -2.0), mm: 28, roll: 0});
  yield* c.glide('s90', {pos: V(PARK_X + 1.15, 1.52, 2.15), target: V(PARK_X + 0.25, 1.28, -2.4), mm: 30, roll: 0});

  // [S90] Side-by-side: 2006 Wii Remote vs modern white VR controller — slow push between them!
  c.cut('studio', {mood: 'golden', sunAzim: -112, fill: 0.95});
  stage.clearStudio(true, false);
  stage.sRem.group.visible = true;
  stage.sRem.group.scale.setScalar(2.4);
  stage.sRem.group.position.set(-0.78, 1.05, 0);
  stage.sVr.visible = true;
  stage.sVr.scale.setScalar(2.5);
  stage.sVr.position.set(0.78, 1.05, 0);
  c.runAnim((t) => {
    stage.sRem.group.rotation.y = 0.3 + Math.sin(t * 1.2) * 0.25;
    stage.sVr.rotation.y = -0.3 - Math.sin(t * 1.2) * 0.25;
  });
  c.showBoard('A  TOOL ', '2006 remote  ·  modern vr');
  k.focus(() => V(STUDIO_X, 1.25, 0), 4.5);
  rig.set({pos: V(STUDIO_X, 1.48, 3.65), target: V(STUDIO_X, 1.25, 0), mm: 33, roll: 0});
  yield* c.glide('s90.end', {pos: V(STUDIO_X, 1.42, 2.55), target: V(STUDIO_X, 1.25, 0), mm: 40, roll: 0});

  // [S91] Replay of S1: remote flies in slow motion — THIS TIME THE HOST CATCHES IT CLEANLY!
  c.cut('living', {mood: 'golden', sunAzim: -112, fill: 1.0, lamp: 2.6});
  living.resetProps('tennis');
  c.showChar(cast.host, -1.15, 0.25, 0.95, 'reach', 'determined', 0.048);
  living.flyRemote.group.visible = true;
  living.flyRemote.setSnapped(false, 0);
  const t91 = c.now();
  c.runAnim((t) => {
    const dt = t - t91;
    if (dt < 1.8) {
      const u = clamp01(dt / 1.8);
      living.flyRemote.group.position.set(0.85 - u * 1.52, 1.45 - Math.sin(u * Math.PI) * 0.12, -1.25 + u * 1.55);
      living.flyRemote.group.rotation.set(-0.2 + u * 0.5, 0.4, -0.5 + u * 1.2);
    } else {
      living.flyRemote.group.visible = false;
      props.hostRemote.group.visible = true;
      cast.host.setPose('cheer');
      cast.host.express('happy');
    }
  });
  k.focus(() => cast.host.faceCenter(), 5);
  rig.set({pos: V(0.75, 1.36, 2.45), target: V(-0.35, 1.16, -0.25), mm: 32, roll: 0});
  yield* c.glide('s92', {pos: V(0.42, 1.32, 2.15), target: V(-0.85, 1.12, 0.2), mm: 36, roll: 0});
}
