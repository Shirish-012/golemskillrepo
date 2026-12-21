/**
 * What Happened to Motion Gaming? — GOLDEN HOUR 16:9 Long-Form Episode (1920x1080, setupLong)
 *
 * Shot list (97 shots across Hook + 6 Acts + Outro, keyed strictly to timeline.json beats):
 *  HOOK (S1–S13): S1 slow-mo flying remote + snapped strap (living, 32->36mm) · S2 TV shatter (36mm)
 *    · S3 "2006" matte-black slam card · S4 grandma bowling strike (lounge, 28->30mm)
 *    · S5 rehab Balance Board (rehab, 32->34mm) · S6 family fighting over remote (living, 29->32mm)
 *    · S7 PS3/Wii/360 gallery trio (studio, 32->36mm) · S8 FlipBoard 100M+ roll (42mm)
 *    · S9 rainy alley dumpster (alley, 34->38mm) · S10 $5 Kinect (thrift, 36->42mm)
 *    · S11 financial report red circle · S12 Kinect headline · S13 remote on carpet -> title card.
 *  ACT 1 (S14–S27): S14 PS2 launch line pan · S15a/b 3D bar chart PS2 vs GameCube (snap cut)
 *    · S16 blocky vs sleek avatar · S17 Satoru Iwata editorial tribute · S18/S19 Red vs Blue Ocean
 *    · S20 mom annoyed · S21 grandpa gamepad · S22 TGS 2005 reveal · S23 sword/racket/wheel cuts
 *    · S24 news anchor · S25 scrolling 2006 forum · S26 "Nobody laughed for long." · S27 Nov 2006 calendar.
 *  ACT 2 (S28–S46): S28 launch night · S29 $499-$599 vs $249 · S30 PS3 teardown coins draining
 *    · S31 Wii box coins flowing in · S32 Host + tennis TV · S33 family swinging · S34 porch ad homage
 *    · S35 4-cut montage (doctor/farmer/seniors/exec) · S36 OUT OF STOCK stamp · S37 campers + trophy
 *    · S38 bowling league · S39 rehab · S40 E3 2007 "My body is ready." · S41 20M+ counter
 *    · S42 lamp/fan/TV comedy cuts · S43 3M+ strap comparison · S44 3D bar chart 84M/87M/101M+
 *    · S45 dark Sony/Microsoft boardroom · S46 camera flash + Act 3 card.
 *  ACT 3 (S47–S57): S47 PS Move reveal · S48 Kinect reveal · S49 family dancing · S50/S51 8M record cert
 *    · S52 dance/fitness/party montage · S53 shovelware aisle pan · S54 waggle frustration
 *    · S55 tired on couch · S56 hardcore gamer shooter · S57 dusty unplugged Wii push-in.
 *  ACT 4 (S58–S70): S58 2007 smartphone · S59 2008 App Store grid · S60 mobile split screen
 *    · S61 mom waiting room · S62 grandpa tablet · S63 55" HDTV unbox · S64 HD vs 480p wipe
 *    · S65 2-game basket · S66 sparse shelf pan · S67 3D peak-and-fall sales graph
 *    · S68 $249->$199 price cut · S69 crowded->empty match cut · S70 $20 garage-sale bin.
 *  ACT 5 (S71–S82): S71 Wii U stage · S72 confused shopper · S73 GamePad beside Wii
 *    · S74 3D bar chart 101M+ vs 13.5M · S75 FY 2012 loss · S76 Xbox One + Kinect reveal
 *    · S77 $499 vs $399 · S78 privacy REC HUD · S79 2014 unbundle headline · S80 2017 end headline
 *    · S81 Move wands in drawer · S82a tumbling into darkness · S82b "Or so it seemed." beat card.
 *  ACT 6 (S83–S91): S83 Switch Joy-Con click · S84 fitness jog · S85 Host + 3-axis gyro
 *    · S86 150M+ counter · S87 neon VR rhythm arena · S88 tilting racing phone
 *    · S89 park AR walk · S90 2006 remote vs VR controller · S91 S1 replay — Host catches remote!
 *  OUTRO (S92–S97): S92 golden-hour lounge pan · S93 toddler holding Switch · S94 dusk phone glow
 *    · S95 matte-black blinking blue LED fading out · S96 grandma cheering replay · S97 end card.
 */
import {makeScene2D} from '@motion-canvas/2d';
import {createRef, easeInOutSine, useTime, waitFor} from '@motion-canvas/core';
import * as THREE from 'three';
import {pickStyle} from '@kit/theme';
import {TimelineData} from '@kit/timeline';
import {tick} from '@kit/tick';
import {FlipBoard} from '@kit/ui/flip';
import {Pin} from '@kit/ui/ink';
import {setupLong} from '@kit/video';
import timelineRaw from './timeline.json';
import {BeatCard} from './cards';
import {buildCast} from './cast';
import {EpisodeCtx, HandheldProps, SetKey} from './ctx';
import {V, ctr} from './helpers';
import {CYAN, GAMING_BIOME, consoleBox, gamepadCtrl, smartphone, switchConsole, tablet, wiimote} from './models';
import {CHARTS_X, buildChartsSet} from './sets/charts';
import {buildLivingSet} from './sets/living';
import {OCEAN_X, buildOceanSet} from './sets/ocean';
import {LOUNGE_X, PARK_X, PORCH_X, REHAB_X, WAIT_X, buildPublicSets} from './sets/public';
import {ALLEY_X, GARAGE_X, STORE_EXT_X, STORE_INT_X, THRIFT_X, buildRetailSets} from './sets/retail';
import {BOARDRM_X, KEYNOTE_X, NEWS_X, STUDIO_X, VR_X, buildStageSets} from './sets/stage';
import {StoryOverlay} from './ui';
import {directHook} from './acts/hook';
import {directAct1} from './acts/act1';
import {directAct2} from './acts/act2';
import {directAct3} from './acts/act3';
import {directAct4} from './acts/act4';
import {directAct5} from './acts/act5';
import {directAct6} from './acts/act6';
import {directOutro} from './acts/outro';

const SET_X: Record<SetKey, number> = {
  living: 0,
  lounge: LOUNGE_X,
  rehab: REHAB_X,
  waitrm: WAIT_X,
  park: PARK_X,
  porch: PORCH_X,
  storeExt: STORE_EXT_X,
  storeInt: STORE_INT_X,
  thrift: THRIFT_X,
  garage: GARAGE_X,
  alley: ALLEY_X,
  keynote: KEYNOTE_X,
  news: NEWS_X,
  boardrm: BOARDRM_X,
  studio: STUDIO_X,
  vrArena: VR_X,
  ocean: OCEAN_X,
  charts: CHARTS_X,
};

function attachRemote(hand: THREE.Object3D, scale = 0.76) {
  const r = wiimote({line: 1.9, strap: true, led: 2.0});
  r.group.scale.setScalar(scale);
  // In Mascot hands.R local space, -Y points OUTWARD along arm, so Z = PI points D-pad outward!
  r.group.position.set(-0.02, -0.02, 0.04);
  r.group.rotation.set(0.35, -0.25, Math.PI * 0.88);
  r.group.visible = false;
  hand.add(r.group);
  return r;
}

export default makeScene2D(function* (view) {
  const style = {...pickStyle('motion-gaming', {accent: CYAN, sunAzim: -112}), biome: GAMING_BIOME};
  const k = setupLong(view, {
    style,
    timeline: timelineRaw as unknown as TimelineData,
    world: {mood: 'golden', shadowSize: 48, grass: false},
  });
  const {world, rig, frame} = k;
  const tl = k.tl!;

  // Shared lights (re-aimed synchronously on every cut to the active set's X!)
  const fillLight = new THREE.DirectionalLight('#FFD9A6', 0);
  world.root.add(fillLight, fillLight.target);
  const lampLight = new THREE.PointLight('#FFC078', 0, 7.5, 1.35);
  world.root.add(lampLight);
  const stageLight = new THREE.PointLight('#E6F7FF', 0, 14, 1.25);
  world.root.add(stageLight);

  // Build all 18 richly dressed modular sets (spaced 120 m apart along X, only active one visible!)
  const living = buildLivingSet(style.biome);
  const pub = buildPublicSets(style.biome);
  const retail = buildRetailSets(style.biome);
  const stage = buildStageSets();
  const ocean = buildOceanSet();
  const charts = buildChartsSet();
  const setMap: Record<SetKey, THREE.Group> = {
    living: living.root,
    lounge: pub.lounge,
    rehab: pub.rehab,
    waitrm: pub.waitrm,
    park: pub.park,
    porch: pub.porch,
    storeExt: retail.storeExt,
    storeInt: retail.storeInt,
    thrift: retail.thrift,
    garage: retail.garage,
    alley: retail.alley,
    keynote: stage.keynote,
    news: stage.news,
    boardrm: stage.boardrm,
    studio: stage.studio,
    vrArena: stage.vrArena,
    ocean: ocean.root,
    charts: charts.root,
  };
  Object.values(setMap).forEach(g => {
    g.visible = false;
    world.root.add(g);
  });

  // Build reusable cast + attach handheld props (all hidden cleanly on every cut!)
  const cast = buildCast();
  cast.all.forEach(m => {
    m.root.visible = false;
    world.root.add(m.root);
  });

  const hostRemote = attachRemote(cast.host.hands.R);
  const grandmaRemote = attachRemote(cast.grandma.hands.R);
  const dadRemote = attachRemote(cast.dad.hands.R);
  const kidRemote = attachRemote(cast.kid.hands.R, 0.72);
  const momRemote = attachRemote(cast.mom.hands.R);
  const execRemote = attachRemote(cast.exec0.hands.R);
  const patientRemote = attachRemote(cast.patient.hands.R);
  const docRemote = attachRemote(cast.doctor.hands.R);
  const farmerRemote = attachRemote(cast.farmer.hands.R);

  // Two-handed props are mounted on each character's upright torso dead-center between hands.L/R in 'hold'
  // (where hands sit at y = 0.304, z = 0.317, x = ±0.121) so they never float into the chin!
  const grandpaPad = gamepadCtrl({line: 1.9, glowButtons: 0});
  grandpaPad.group.scale.setScalar(0.95);
  grandpaPad.group.position.set(0, 0.25, 0.36);
  grandpaPad.group.rotation.set(-0.68, 0, 0);
  grandpaPad.group.visible = false;
  cast.grandpa.torso.add(grandpaPad.group);

  const gamerPad = gamepadCtrl({line: 1.9, glowButtons: 0});
  gamerPad.group.scale.setScalar(0.95);
  gamerPad.group.position.set(0, 0.25, 0.36);
  gamerPad.group.rotation.set(-0.62, Math.PI, 0);
  gamerPad.group.visible = false;
  cast.gamer.torso.add(gamerPad.group);

  const grandpaTablet = tablet(0.92, 1.8);
  grandpaTablet.position.set(0, 0.30, 0.36);
  grandpaTablet.rotation.set(-0.52, 0.08, 0);
  grandpaTablet.visible = false;
  cast.grandpa.torso.add(grandpaTablet);

  const momPhone = smartphone('glow', 0.9, 1.8);
  momPhone.position.set(0, 0.30, 0.36);
  momPhone.rotation.set(-0.38, 0.10, 0);
  momPhone.visible = false;
  cast.mom.torso.add(momPhone);

  const hostPhone = smartphone('ar', 0.95, 1.8);
  hostPhone.position.set(0.05, -0.04, 0.16);
  hostPhone.rotation.set(-0.65, 0.1, Math.PI);
  hostPhone.visible = false;
  cast.host.hands.R.add(hostPhone);

  const toddlerSwitch = switchConsole({line: 1.9});
  toddlerSwitch.group.scale.setScalar(0.86);
  toddlerSwitch.group.position.set(0, 0.21, 0.36);
  toddlerSwitch.group.rotation.set(-0.42, 0, 0);
  toddlerSwitch.group.visible = false;
  cast.toddler.torso.add(toddlerSwitch.group);

  const shopperBox = consoleBox('WII U', '#F5F7FA', '#20B2E3', 0.34, 0.24, 0.10, 1.8);
  shopperBox.position.set(0, 0.29, 0.37);
  shopperBox.rotation.set(-0.14, 0.08, 0.04);
  shopperBox.visible = false;
  cast.mom.torso.add(shopperBox);

  // Held proudly overhead in 'raise' pose (head crown is at torso y = 0.99, box bottom at 1.04!)
  const trophyBox = consoleBox('WII', '#F5F7FA', CYAN, 0.54, 0.36, 0.16, 2.0);
  trophyBox.position.set(0, 1.22, 0.12);
  trophyBox.rotation.set(0.06, 0, 0.05);
  trophyBox.visible = false;
  cast.dad.torso.add(trophyBox);

  const props: HandheldProps = {
    hostRemote, grandmaRemote, dadRemote, kidRemote, momRemote, execRemote,
    grandpaPad, grandpaTablet, momPhone, hostPhone, gamerPad,
    patientRemote, docRemote, farmerRemote, toddlerSwitch, shopperBox, trophyBox,
    all: [
      hostRemote.group, grandmaRemote.group, dadRemote.group, kidRemote.group, momRemote.group,
      execRemote.group, patientRemote.group, docRemote.group, farmerRemote.group,
      grandpaPad.group, grandpaTablet, momPhone, hostPhone, gamerPad.group,
      toddlerSwitch.group, shopperBox, trophyBox,
    ],
  };

  // ---- 2D Overlays (mounted on k.layers.ui BELOW k.layers.captions so captions NEVER hide!) ----
  const card = createRef<BeatCard>();
  const overlay = createRef<StoryOverlay>();
  k.layers.ui.add(<StoryOverlay ref={overlay} opacity={0} />);
  k.layers.ui.add(<BeatCard ref={card} opacity={0} />);

  const pinLAt = V(0, 0, 0);
  const pinRAt = V(0, 0, 0);
  const pinL = createRef<Pin>();
  const pinR = createRef<Pin>();
  k.layers.ui.add(<Pin ref={pinL} rig={rig} at={() => pinLAt} label={''} tag={[-580, -250]} fontSize={58} accent={'#E85D68'} />);
  k.layers.ui.add(<Pin ref={pinR} rig={rig} at={() => pinRAt} label={''} tag={[580, -250]} fontSize={58} accent={CYAN} />);

  const board = createRef<FlipBoard>();
  k.layers.top.add(
    <FlipBoard
      ref={board}
      style={style}
      value={ctr('  2006  ')}
      cells={8}
      cellWidth={80}
      cellHeight={112}
      gap={8}
      label={''}
      labelColor={CYAN}
      y={frame.topY}
      scale={frame.boardScale}
      opacity={0}
    />,
  );

  // Per-frame deterministic life
  let activeAnim: ((t: number, dt: number) => void) | null = null;
  let animStart = 0;
  k.onFrame(t => {
    cast.host.update(t);
    if (retail.alley.visible) retail.updateRain(t);
    if (stage.vrArena.visible) stage.updateVr(t);
    if (ocean.root.visible) ocean.update(t);
    if (activeAnim) activeAnim(t, Math.max(0, t - animStart));
  });

  const ctx: EpisodeCtx = {
    k, tl, style, cast, props, living, pub, retail, stage, ocean, charts,
    board: () => board(),
    card: () => card(),
    overlay: () => overlay(),
    pinL: () => pinL(),
    pinR: () => pinR(),
    fillLight, lampLight, stageLight, pinLAt, pinRAt,
    now: () => useTime(),
    setAnim(fn) {
      activeAnim = fn;
      animStart = tick();
    },
    runAnim(fn) {
      activeAnim = fn;
      animStart = tick();
      fn(animStart, 0);
    },
    cut(set, o = {}) {
      activeAnim = null;
      (Object.keys(setMap) as SetKey[]).forEach(key => {
        setMap[key].visible = key === set;
      });
      const sx = SET_X[set];
      const isOutdoor = set === 'living' || set === 'park' || set === 'porch' || set === 'garage' || set === 'storeExt';
      world.ground.visible = isOutdoor;
      world.ground.position.y = set === 'living' ? -0.45 : -0.18;
      world.hills.visible = isOutdoor;
      world.shadowFocus = V(sx, 1, 0);
      world.sunAzim = o.sunAzim ?? -112;
      world.mood(o.mood ?? 'golden');

      const [fx, fy, fz] = o.fillOff ?? [-5.2, 2.8, 3.2];
      // Keep fill light balanced (~0.74x) so toon()'s crisp two-band cel terminator & lavender shadows pop!
      fillLight.intensity = (o.fill ?? 0) * 0.74;
      fillLight.position.set(sx + fx, fy, fz);
      fillLight.target.position.set(sx, 1.0, -1.0);
      fillLight.target.updateMatrixWorld();

      lampLight.intensity = o.lamp ?? 0;
      const [lx, ly, lz] = o.lampPos ?? [-0.46, 1.65, -2.55];
      lampLight.position.set(lx, ly, lz);

      stageLight.intensity = o.stage ?? 0;
      if (o.stageCol) stageLight.color.set(o.stageCol);
      const [tx, ty, tz] = o.stagePos ?? [sx, 3.8, 1.8];
      stageLight.position.set(tx, ty, tz);

      // Hide & reset every character + handheld prop synchronously!
      for (const m of cast.all) {
        m.root.visible = false;
        m.root.rotation.set(0, 0, 0);
      }
      for (const p of props.all) p.visible = false;
      dadRemote.group.rotation.set(0.35, -0.25, Math.PI * 0.88);
      grandpaPad.setGlow(0);

      // Default safe framed view of the active set (overlay-only shots inherit a lush softly-blurred backdrop!)
      rig.set({pos: V(sx, 1.85, 5.2), target: V(sx, 1.65, -2.0), mm: 30, roll: 0});
      k.focus(() => V(sx, 1.6, 0), 8);

      // Clear all 2D overlays synchronously on the exact cut frame!
      board().opacity(0);
      board().x(0);
      board().y(frame.topY);
      card().hideNow();
      overlay().hideNow();
      pinL().hideNow();
      pinR().hideNow();
    },
    showChar(m, x, z, yaw, pose, expr, y = 0.02) {
      m.root.visible = true;
      m.root.rotation.set(0, 0, 0);
      m.at(x, z, yaw, y);
      m.setPose(pose);
      m.express(expr);
      if (m === cast.host) m.update(tick());
    },
    showBoard(val, label, x = 0, y = frame.topY) {
      board().x(x);
      board().y(y);
      board().set(ctr(val, 8));
      board().setLabel(label);
      board().opacity(1);
    },
    *wait(until, offset = 0) {
      const target = (typeof until === 'number' ? until : tl.t(until)) + offset;
      const dt = target - useTime();
      if (dt > 0.001) yield* waitFor(dt);
    },
    *glide(until, toShot, offset = 0) {
      const target = (typeof until === 'number' ? until : tl.t(until)) + offset;
      const dt = target - useTime();
      if (dt > 0.08) yield* rig.to(toShot, dt, easeInOutSine);
      else if (dt > 0.001) yield* waitFor(dt);
    },
  };

  // Run all 8 acts seamlessly in order (97 shots total, ~5:54)!
  yield* directHook(ctx);
  yield* directAct1(ctx);
  yield* directAct2(ctx);
  yield* directAct3(ctx);
  yield* directAct4(ctx);
  yield* directAct5(ctx);
  yield* directAct6(ctx);
  yield* directOutro(ctx);
});
