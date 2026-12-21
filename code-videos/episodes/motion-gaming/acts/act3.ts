// ACT 3: EVERYONE COPIES | S47–S57
import {ThreadGenerator} from '@motion-canvas/core';
import {EpisodeCtx} from '../ctx';
import {V} from '../helpers';
import {CYAN} from '../models';
import {STORE_INT_X} from '../sets/retail';
import {KEYNOTE_X} from '../sets/stage';

export function* directAct3(c: EpisodeCtx): ThreadGenerator {
  const {k, cast, props, living, retail, stage} = c;
  const {rig} = k;

  // [S47] Sony PlayStation Move reveal — glowing magenta/cyan orb lights up on dark stage!
  c.cut('keynote', {mood: 'dusk', sunAzim: -110, fill: 0.32, stage: 4.5, stagePos: [KEYNOTE_X, 3.8, 1.5], stageCol: '#FF9CE0'});
  stage.setKeynoteScreen('PLAYSTATION MOVE · 2010', 'SONY ENTERS MOTION GAMING', '#FF52A8');
  stage.kBoard.visible = false;
  stage.kPed.visible = true;
  stage.kMove.group.visible = true;
  stage.kKinect.group.visible = false;
  stage.kWiiu.visible = false;
  stage.kXbone.visible = false;
  c.runAnim((t) => {
    stage.kMove.group.rotation.y = t * 1.1;
    stage.kMove.setGlow(0.75 + 0.35 * Math.sin(t * 4), Math.sin(t * 1.5) > 0 ? '#FF52A8' : CYAN);
  });
  k.focus(() => V(KEYNOTE_X, 1.75, -1.2), 4);
  rig.set({pos: V(KEYNOTE_X, 1.98, 4.35), target: V(KEYNOTE_X, 1.95, -1.6), mm: 24, roll: 0});
  yield* c.glide('s48', {pos: V(KEYNOTE_X + 0.25, 1.92, 3.25), target: V(KEYNOTE_X, 1.88, -1.4), mm: 29, roll: 0});

  // [S48] Microsoft Kinect reveal — dark stage + camera bar!
  c.cut('keynote', {mood: 'dusk', sunAzim: -110, fill: 0.32, stage: 4.5, stagePos: [KEYNOTE_X, 3.8, 1.5], stageCol: '#B8FFB8'});
  stage.setKeynoteScreen('KINECT · NOVEMBER 2010', 'YOU ARE THE CONTROLLER', '#64E05A');
  stage.kPed.visible = true;
  stage.kMove.group.visible = false;
  stage.kKinect.group.visible = true;
  c.runAnim((t) => {
    stage.kKinect.group.rotation.y = Math.sin(t * 1.2) * 0.25;
  });
  k.focus(() => V(KEYNOTE_X, 1.65, -1.2), 4);
  rig.set({pos: V(KEYNOTE_X, 1.98, 4.35), target: V(KEYNOTE_X, 1.95, -1.6), mm: 24, roll: 0});
  yield* c.glide('s49', {pos: V(KEYNOTE_X - 0.25, 1.90, 3.25), target: V(KEYNOTE_X, 1.85, -1.4), mm: 29, roll: 0});

  // [S49] People dancing & jumping in front of TV with empty hands (Kinect atop TV!)
  c.cut('living', {mood: 'golden', sunAzim: -112, fill: 0.95, lamp: 2.6});
  living.resetProps('dance');
  living.coffee.visible = false;
  living.kinectCred.group.visible = true;
  c.showChar(cast.mom, -1.05, -0.25, 0.45, 'cheer', 'happy', 0.048);
  c.showChar(cast.dad, 0.15, -0.15, -0.35, 'wave', 'wink', 0.048);
  c.showChar(cast.kid, -0.45, 0.4, 0.1, 'cheer', 'happy', 0.048);
  c.runAnim((t) => {
    cast.mom.root.position.y = 0.048 + Math.abs(Math.sin(t * 6.5)) * 0.12;
    cast.dad.root.position.y = 0.048 + Math.abs(Math.sin(t * 6.5 + 1.5)) * 0.12;
    cast.kid.root.position.y = 0.048 + Math.abs(Math.sin(t * 8.5 + 0.6)) * 0.15;
  });
  k.focus(() => V(-0.4, 1.05, -0.1), 4);
  rig.set({pos: V(-0.15, 1.32, 3.25), target: V(-0.35, 1.05, -0.3), mm: 28, roll: 0});
  yield* c.glide('s50', {pos: V(0.35, 1.30, 2.85), target: V(-0.35, 1.05, -0.3), mm: 30, roll: 0});

  // [S50] World Record certificate: 8 million in 60 days!
  c.cut('keynote', {mood: 'dusk', fill: 0.3});
  stage.kPed.visible = false;
  stage.kKinect.group.visible = false;
  c.overlay().show('cert', {flag: false});
  yield* c.wait('s51');

  // [S51] Gold ribbon badge slams onto certificate: "Fastest-selling consumer electronics device."
  c.overlay().show('cert', {flag: true});
  yield* c.wait('s52');

  // [S52] 3-beat montage of dance, fitness & party games!
  c.cut('living', {mood: 'golden', sunAzim: -112, fill: 0.95, lamp: 2.4});
  living.resetProps('dance');
  living.coffee.visible = false;
  c.showChar(cast.mom, -0.75, -0.2, 0.4, 'cheer', 'happy', 0.048);
  c.showBoard(' DANCE  ', 'motion everywhere');
  k.focus(() => cast.mom.faceCenter(), 4.5);
  rig.set({pos: V(0.3, 1.28, 2.45), target: V(-0.2, 1.08, -0.8), mm: 32, roll: 0});
  yield* c.wait('m52b');

  living.tv.setMode('fitness');
  living.boardRug.visible = true;
  cast.mom.root.visible = false;
  c.showChar(cast.dad, -0.35, 0.05, 0.25, 'hips', 'happy', 0.14);
  c.showBoard('FITNESS ', 'motion everywhere');
  yield* c.wait('m52c');

  living.tv.setMode('party');
  living.boardRug.visible = false;
  c.showChar(cast.kid, -1.15, 0.2, 0.55, 'cheer', 'happy', 0.048);
  c.showChar(cast.grandma, 0.45, -0.1, -0.55, 'wave', 'happy', 0.048);
  c.showBoard(' PARTY  ', 'motion everywhere');
  yield* c.wait('s53');

  // [S53] Retail shelf crammed with cheap, rushed shovelware boxes — slow pan across!
  c.cut('storeInt', {mood: 'golden', sunAzim: -110, fill: 0.9});
  retail.shovelGroup.visible = true;
  retail.twoGameGroup.visible = false;
  retail.wiiuShelfGroup.visible = false;
  k.focus(() => V(STORE_INT_X, 1.38, -2.18), 3);
  rig.set({pos: V(STORE_INT_X - 2.1, 1.48, 1.45), target: V(STORE_INT_X - 1.2, 1.35, -2.18), mm: 34, roll: 0});
  yield* c.glide('s54', {pos: V(STORE_INT_X + 2.1, 1.48, 1.45), target: V(STORE_INT_X + 1.2, 1.35, -2.18), mm: 34, roll: 0});

  // [S54] Frustrated player waving remote wildly ("waggle") while TV avatar glitches sideways!
  c.cut('living', {mood: 'golden', sunAzim: -112, fill: 0.9, lamp: 2.0});
  living.resetProps('waggle');
  living.coffee.visible = false;
  c.showChar(cast.dad, -0.85, -0.15, 0.35, 'present', 'angry', 0.048);
  props.dadRemote.group.visible = true;
  c.runAnim((t) => {
    cast.dad.root.rotation.z = Math.sin(t * 22) * 0.14;
    props.dadRemote.group.rotation.z = Math.PI * 0.88 + Math.sin(t * 28) * 0.85;
  });
  k.focus(() => cast.dad.faceCenter(), 4.5);
  rig.set({pos: V(-0.05, 1.28, 2.75), target: V(0.05, 1.12, -1.2), mm: 30, roll: 0});
  yield* c.glide('s55', {pos: V(-0.25, 1.26, 2.15), target: V(-0.15, 1.08, -1.0), mm: 34, roll: 0});

  // [S55] Exhausted player slumped on couch, arm dangling!
  c.cut('living', {mood: 'dusk', sunAzim: -112, fill: 0.8, lamp: 2.4});
  living.resetProps('waggle');
  living.sofa.position.set(-0.2, 0.02, -0.45);
  living.sofa.rotation.y = Math.PI; // face +Z toward camera so exhausted dad sits visibly on cushions!
  living.coffee.visible = false;
  c.showChar(cast.dad, -0.2, -0.32, 0.08, 'sit', 'sleepy', 0.16);
  k.focus(() => cast.dad.faceCenter(), 5);
  rig.set({pos: V(0.35, 1.22, 2.25), target: V(-0.2, 0.96, -0.35), mm: 36, roll: 0});
  yield* c.glide('s56', {pos: V(0.15, 1.18, 1.85), target: V(-0.2, 0.94, -0.35), mm: 40, roll: 0});

  // [S56] Hardcore gamer with headphones turns away from Wii toward dark shooter on PS3!
  c.cut('living', {mood: 'dusk', sunAzim: -112, fill: 0.72, lamp: 1.8});
  living.resetProps('shooter');
  living.ps3Cred.visible = true;
  living.coffee.visible = false;
  c.showChar(cast.gamer, -0.65, -0.35, -2.55, 'hold', 'annoyed', 0.048);
  props.gamerPad.group.visible = true;
  k.focus(() => cast.gamer.faceCenter(), 5);
  rig.set({pos: V(-1.85, 1.28, 1.65), target: V(0.15, 1.12, -1.85), mm: 32, roll: 0});
  yield* c.glide('s57', {pos: V(-1.45, 1.28, 1.25), target: V(0.35, 1.15, -2.1), mm: 35, roll: 0});

  // [S57] Wii sitting under TV gathering dust — very slow push-in!
  c.cut('living', {mood: 'dusk', sunAzim: -112, fill: 0.55, lamp: 1.1});
  living.resetProps('off');
  living.wii.setLed(0);
  living.dustGroup.visible = true;
  k.focus(() => V(2.58, 0.85, -2.82), 7);
  rig.set({pos: V(2.15, 1.12, -0.65), target: V(2.58, 0.82, -2.82), mm: 38, roll: 0});
  yield* c.glide('s58', {pos: V(2.38, 0.98, -1.35), target: V(2.58, 0.84, -2.82), mm: 48, roll: 0});
}
