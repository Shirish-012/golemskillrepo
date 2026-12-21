// His Enemy Shot 100,000 Arrows at Him. He Said Thanks. (Short, 43 s) GOLDEN HOUR on a misty
// river: Zhuge Liang's straw boats, the tale from the Romance of the Three Kingdoms. Twenty
// junks lined with straw dummies drift up to the enemy's water camp in a fog at night; the
// archers fire blind at the drums; by sunrise the boats bristle with arrows.
// Mood arc: fog-night hook -> golden flashback (the pledge) -> a time-lapse day -> clear night
// -> the fog rolls in -> the barrage -> dawn breaks the fog. Every cut, flip, pop and mood
// change is keyed to narration beats in timeline.json.
//
//   S1   hook     24 mm low on the water between the camp and the line: the hero boat's north
//                 side under fire, arrows over the lens; ARROWS SHOT AT HIM counts to 100,000
//   S2   thanks   35 mm in the cabin, lamp-lit: Zhuge Liang raises his cup on "thank you",
//                 arrow tips punch through the roof over Lu Su, who flinches at every one
//   S3   trap     flashback (flash, golden): over Zhuge Liang's shoulder to Zhou Yu at the
//                 pledge table; pin ZHOU YU; board ARROWS NEEDED 100,000 -> DEADLINE 10 DAYS
//   S4   three    50 mm reverse on Zhuge Liang: name card; he smiles; 10 DAYS -> 3 DAYS
//   S5   head     50 mm macro: his hand presses the seal into the pledge; stamp 3 DAYS
//   S6   nothing  35 mm locked-off time-lapse under the willow: sun and shadows sweep, clouds
//                 race; DAY 1 -> DAY 2, ARROWS MADE: 0; he dozes on "nothing"
//   S7   fog      28 mm over his shoulder at the pier, clear night, the camp's lights across
//                 the river; DAY 3; on "fog" the fog rolls in; on "predicted" a knowing look
//   S8a  boats    30 mm aerial chasing the roped line west through the fog
//   S8b  straw    30 mm tracking along the straw dummies to the bow drummer ("drums")
//   S9a  ambush   45 mm on Cao Cao's tower, torch-lit; pin CAO CAO; he recoils, orders fire
//   S9b  fired    28 mm behind his archers on the wall: they loose into blank fog on "fired"
//   S10  stick    one push from a wide side view into a macro as an arrow sticks on "stuck";
//                 board ARROWS COLLECTED counts the hits
//   S11a full     35 mm behind the stern: the loaded side drags the boat into a list
//   S11b turned   top-down: the line swings round on "turned"
//   S12  dawn     24 mm on the water: "sunrise" breaks the fog, the line sails into the sun,
//                 bristling; 100,000+ on "hundred"
//   S13a shouted  the crew at the stern cheering back at the camp
//   S13b thanks   Cao Cao fuming on his tower in the dawn; COURTESY OF CAO CAO
//   S14  cost     30 mm side view sailing: pins FOG, NERVE, STRAW on their words
//   S15  moral    50 mm: Zhuge Liang holds an arrow out to the lens on "hands you"
//   S16  loop     back to S1's frame at night (last frame = first frame): "So when..."
import {Node, Rect, Txt, makeScene2D} from '@motion-canvas/2d';
import {ThreadGenerator, all, createRef, easeInOutCubic, easeInOutSine, easeOutCubic, linear, spawn, tween, useThread, useTime, waitFor} from '@motion-canvas/core';
import * as THREE from 'three';
import {setupShort} from '@kit/video';
import {FONTS, pickStyle} from '@kit/theme';
import {TimelineData, untilTime} from '@kit/timeline';
import {FlipBoard} from '@kit/ui/flip';
import {Pin, stamp} from '@kit/ui/ink';
import {Mascot} from '@kit/world/mascot';
import {model} from '@kit/world/models';
import {canvasTexture, outline, toon} from '@kit/world/toon';
import {RIVER, buildRiver} from './river';
import {BOAT, CLOTH_HITS, FLEET, buildFleet} from './boats';
import {CAMP, buildCamp} from './camp';
import {BANK, buildBank} from './bank';
import {CABIN, buildCabin, robeSeated} from './cabin';
import {archer, caoCao, drawPose, fanUp, luSu, sailor, wineCup, zhouYu, zhuge} from './cast';
import timeline from './timeline.json';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const INK = '#1E1A2B';
const SEAL = '#D23A2E';
const F = FLEET;
const D = BOAT.deck;
/** Centre a word on the 8-cell board (numbers stay right-aligned, like a counter). */
const ctr = (s: string) => {
  const n = Math.max(0, 8 - s.length);
  return ' '.repeat(Math.floor(n / 2)) + s + ' '.repeat(n - Math.floor(n / 2));
};
const num = (v: number) => Math.round(v).toLocaleString('en-US');

export default makeScene2D(function* (view) {
  const style = {...pickStyle('straw-boats', {accent: '#FF8A4C', sunAzim: 200}), biome: RIVER};
  const k = setupShort(view, {style, timeline: timeline as TimelineData, world: {mood: 'fog'}});
  const {world, rig, frame} = k;
  const tl = k.tl!;
  const B = (beat: string) => tl.t(beat);
  const W = (line: string, w: string) => tl.line(line).words.find(x => x.w.toLowerCase().startsWith(w))!.start;
  const until = (t: number) => t - useTime();
  const at = (t: number, fn: () => ThreadGenerator | void) =>
    spawn(function* () {
      yield* untilTime(t);
      const r = fn();
      if (r) yield* r;
    });

  // ---------------------------------------------------------------- cut points (s)
  const c1 = tl.line('thanks').start - 0.12;
  const c2 = tl.line('trap').start - 0.12;
  const c3 = tl.line('three').start - 0.12;
  const c4 = tl.line('head').start - 0.12;
  const c5 = tl.line('nothing').start - 0.12;
  const c6 = tl.line('fog').start - 0.12;
  const c7 = tl.line('boats').start - 0.12;
  const c7b = W('boats', 'lined') - 0.12;
  const c8 = tl.line('fire').start - 0.12;
  const c8b = W('fire', 'the') - 0.12;
  const c9 = tl.line('stick').start - 0.12;
  const c10 = tl.line('turn').start - 0.12;
  const c10b = W('turn', 'he') - 0.12;
  const c11 = tl.line('dawn').start - 0.12;
  const c12 = tl.line('shout').start - 0.12;
  const c12b = B('thanks2') - 0.14;
  const c13 = tl.line('cost').start - 0.12;
  const c14 = tl.line('moral').start - 0.12;
  const c15 = tl.line('loop').start - 0.12;
  const end = tl.duration + 0.12;
  /** The last rendered frame's time: the loop shot lands on S1's first frame here. */
  const last = Math.floor(end * 30 - 1e-6) / 30;

  // ---------------------------------------------------------------- sets
  const river = buildRiver(world);
  const fleet = buildFleet(world);
  const camp = buildCamp(world);
  const bank = buildBank(world);
  const heroIn = fleet.boats[F.hero].inner;
  const cabin = buildCabin();
  heroIn.add(cabin.group);
  // warm light from the camp's torches, raking the boats' north faces at night
  const glow = new THREE.DirectionalLight('#FFA860', 0);
  glow.position.set(0, 30, -120);
  glow.target.position.set(0, 0, -20);
  world.scene.add(glow, glow.target);
  /** Story time = video time + off (the fleet's schedule; set per shot). */
  let off = 26;
  fleet.clock = t => t + off;
  const story = (t: number) => t + off;
  const heroW = (local: THREE.Vector3Like, t: number) => fleet.w(F.hero, local, story(t));
  const heroX = (t: number) => fleet.pose(F.hero, story(t)).x;
  const heroZ = fleet.pose(F.hero, 0).z;

  // dawn mist for the summary shot (S14): soft, flat-falloff sprites lying on the water
  const {tex: mistTex} = canvasTexture(128, 128, ctx => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.62)');
    g.addColorStop(0.75, 'rgba(255,255,255,0.18)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  /** Boat-local spots (hero boat, after the turn) and sizes; the first is the FOG pin's anchor. */
  const mistAt: [number, number, number, number, number][] = [
    [-0.5, 1.0, -8.6, 16, 4.2],
    [6, 0.9, -13, 12, 3.0],
    [-7, 1.0, -12, 12, 3.0],
    [0, 1.3, -27, 24, 5.0],
  ];
  const mist = new THREE.Group();
  for (const [, , , sx, sy] of mistAt) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: mistTex, color: '#DCD4EC', transparent: true, opacity: 0.8, depthWrite: false, fog: false}));
    sp.renderOrder = 2;
    sp.scale.set(sx, sy, 1);
    sp.userData.noOutline = true;
    sp.raycast = () => {};
    mist.add(sp);
  }
  mist.visible = false;
  world.root.add(mist);

  // ---------------------------------------------------------------- cast
  const {m: zl, fan} = zhuge();
  const zy = zhouYu();
  const cc = caoCao();
  const ls = luSu();
  const crew = [0, 1, 2].map(i => sailor(i));
  const bows = [0, 1, 2].map(i => archer(i));
  const cast: Mascot[] = [zl, zy, cc, ls, ...crew, ...bows.map(b => b.m)];
  for (const c of cast) {
    world.root.add(c.root);
    c.root.visible = false;
    spawn(c.idle());
  }
  const cup = wineCup();
  zl.hands.L.add(cup);
  cup.visible = false;
  // a single arrow for the strategist to hold
  const arrowSkin = {
    shaft: toon('#5E4430', {shade: 'crisp', rim: 1.1}),
    head: toon('#3C3C46', {shade: 'crisp', rim: 1, highlight: 0.3}),
    fletch: toon('#F3EEE2', {shade: 'crisp', rim: 0.8, side: THREE.DoubleSide}),
  };
  const held = model('prop-arrow', arrowSkin, {line: 2});
  held.rotation.set(Math.PI / 2, 0, 0);
  held.position.set(0, 0.02, 0.02);
  zl.hands.R.add(held);
  held.visible = false;
  const heldBase = held.quaternion.clone();
  // drumsticks for the bow drummer
  const drummer = crew[0];
  for (const h of [drummer.hands.L, drummer.hands.R]) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.017, 0.36, 8), toon('#6E4A32', {shade: 'crisp', rim: 0.8}));
    s.rotation.x = Math.PI / 2 - 0.35;
    s.position.set(0, -0.03, 0.15);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 8), toon('#E8D7B0', {shade: 'crisp'}));
    knob.position.y = 0.18;
    s.add(knob);
    outline(s, 2);
    h.add(s);
  }
  /** Put a character on a parent (the hero boat's deck, or the world) at (x, z), yaw, y. */
  const place = (m: Mascot, parent: THREE.Object3D, x: number, z: number, yaw: number, y: number) => {
    if (m.root.parent !== parent) parent.add(m.root);
    m.root.visible = true;
    m.root.scale.setScalar(1);
    m.at(x, z, yaw, y);
    m.torso.rotation.x = 0;
    return m;
  };
  const offstage = () => {
    for (const c of cast) {
      c.root.visible = false;
      robeSeated(c, false);
      c.torso.rotation.x = 0;
      c.head.rotation.set(0, 0, 0);
    }
    cup.visible = false;
    held.visible = false;
    fan.visible = true;
  };
  /** Per-frame state the threads set: the drummer's beat, Zhuge Liang's fanning, a reach. */
  let drumming = false;
  let fanning = 0;
  let reach: {m: Mascot; side: 'L' | 'R'; target: (t: number) => THREE.Vector3; w: number} | null = null;
  const DRUM0 = B('drums');
  const DRUM_GAP = 0.29;

  // ---------------------------------------------------------------- per frame
  let tNow = 0;
  k.onFrame(t => {
    tNow = t;
    // story time, so the water (ripple bands, fog drift) on the last frame matches the first
    river.update(story(t));
    fleet.update(t);
    if (camp.group.visible) camp.update(t, world.camera);
    if (bank.group.visible) {
      bank.willowUpdate(t);
      for (const b of bank.banners) b.update(t);
    }
    cabin.update(t);
    for (const c of cast) if (c.root.visible) c.update(t);
    if (drumming) {
      // alternate strokes; each stick lands on a beat of the drum pattern (DRUM0 + k * GAP)
      for (const [side, k0] of [['L', 0], ['R', 1]] as const) {
        const u = (((t - DRUM0 - k0 * DRUM_GAP) / (2 * DRUM_GAP)) % 1 + 1) % 1;
        const lift = Math.pow(Math.sin(Math.PI * u), 0.7);
        const sh = drummer.j[side === 'L' ? 'shL' : 'shR'];
        const el = drummer.j[side === 'L' ? 'elL' : 'elR'];
        sh.rotation.set(-1.35 - 0.85 * lift, 0, (side === 'L' ? 1 : -1) * 0.18);
        el.rotation.set(-0.35 - 0.55 * lift, 0, 0);
      }
    }
    if (fanning > 0) {
      zl.j.elR.rotation.z = 0.35 + Math.sin(t * 7.5) * 0.28 * fanning;
      zl.j.shR.rotation.y = 0.2 + Math.sin(t * 7.5 + 0.6) * 0.12 * fanning;
    }
    if (reach && reach.w > 0) reach.m.reachTo(reach.side, reach.target(t), reach.w);
    if (cup.visible) {
      // the cup rides upright on top of his hand, whatever the arm is doing
      const h = cup.parent!;
      const up = heroW(V(0, 1, 0), t).sub(heroW(V(0, 0, 0), t)).normalize();
      const wp = h.getWorldPosition(new THREE.Vector3()).addScaledVector(up, 0.05);
      cup.position.copy(h.worldToLocal(wp));
      const bq = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), up);
      cup.quaternion.copy(h.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(bq));
    }
    if (held.visible) {
      // offering the arrow: level, held at the middle, tip out to his right (frame left), a touch toward us
      const w = reach && reach.m === zl ? reach.w : 0;
      held.quaternion.copy(heldBase);
      if (w > 0) {
        const hq = zl.hands.R.getWorldQuaternion(new THREE.Quaternion());
        const dir = heroW(V(-0.4, 0.15, -1), t).sub(heroW(V(0, 0, 0), t)).normalize();
        const want = new THREE.Quaternion().setFromUnitVectors(V(0, 0, -1), dir);
        held.quaternion.slerp(hq.invert().multiply(want), w);
      }
    }
  });

  // ---------------------------------------------------------------- cameras
  const frameTime = () => useThread().fixed;
  /** A camera riding the hero boat: boat-local position and aim eased from a to b over the shot. */
  function* ride(p0: THREE.Vector3, a0: THREE.Vector3, p1: THREE.Vector3, a1: THREE.Vector3, mm: number, dur: number, ease = easeInOutSine): ThreadGenerator {
    const t0 = frameTime();
    rig.set({pos: heroW(p0, t0), target: heroW(a0, t0), mm});
    yield* tween(dur, v => {
      const e = ease(v);
      const now = frameTime();
      rig.pos.copy(heroW(p0.clone().lerp(p1, e), now));
      rig.target.copy(heroW(a0.clone().lerp(a1, e), now));
      rig.apply();
    });
  }
  /** A camera for moving subjects: position and aim computed from the frame time. */
  function* shoot(dur: number, mm: number, f: (t: number, u: number) => {pos: THREE.Vector3; target: THREE.Vector3}): ThreadGenerator {
    const s0 = f(frameTime(), 0);
    rig.set({pos: s0.pos, target: s0.target, mm});
    yield* tween(dur, v => {
      const s = f(frameTime(), v);
      rig.pos.copy(s.pos);
      rig.target.copy(s.target);
      rig.apply();
    });
  }

  // ---------------------------------------------------------------- moods and sets per shot
  const night = (o: {fog?: number; fire?: number; glow?: number; az?: number; mood?: 'fog' | 'night'} = {}) => {
    world.sunAzim = o.az ?? 200;
    world.mood(o.mood ?? 'fog');
    river.fog.density = o.fog ?? 1;
    camp.fire = o.fire ?? 1;
    glow.intensity = o.glow ?? 0.9;
    for (const L of camp.lights) L.intensity = 0;
    cabin.light.visible = true;
  };
  const day = (mood: 'golden' | 'day' | 'dawn', az: number) => {
    world.sunAzim = az;
    world.mood(mood);
    river.fog.density = 0;
    camp.fire = 0;
    glow.intensity = 0;
    for (const L of camp.lights) L.intensity = 0;
  };
  const sets = (o: {boats?: [number, number] | null; camp?: boolean; bank?: boolean}) => {
    fleet.window = o.boats ?? [-1, -1];
    for (const b of fleet.boats) b.group.visible = false;
    camp.group.visible = !!o.camp;
    bank.group.visible = !!o.bank;
  };
  const defaultFog = () => {
    river.fog.center.set(0, 0, -30);
    river.fog.half.set(70, 0, 55);
  };

  // ---------------------------------------------------------------- 2D layers
  const board = createRef<FlipBoard>();
  k.layers.top.add(
    <FlipBoard ref={board} style={style} value={'0'} cells={8} cellWidth={80} cellHeight={112} gap={8} label={'arrows shot at him'} labelColor={style.accent} y={frame.topY} scale={frame.boardScale} />,
  );
  // the housing is sized by the cells (wider than any label); labels swap at cuts with setLabel
  const boardShow = (label: string, value: string) => {
    board().opacity(1);
    board().set(value);
    board().setLabel(label);
  };
  const pinZY = createRef<Pin>();
  k.layers.ui.add(<Pin ref={pinZY} rig={rig} at={() => zy.headTop()} label={'ZHOU YU'} sub={'jealous ally'} tag={[250, -90]} follow />);
  const pinCC = createRef<Pin>();
  k.layers.ui.add(<Pin ref={pinCC} rig={rig} at={() => cc.headTop()} label={'CAO CAO'} sub={'the enemy'} tag={[-250, -110]} follow />);
  const pinFog = createRef<Pin>();
  const pinNerve = createRef<Pin>();
  const pinStraw = createRef<Pin>();
  /** S14's pinned points (world), set when the shot starts. */
  const pinPts = {fog: () => V(0, 0, 0), nerve: () => V(0, 0, 0), straw: () => V(0, 0, 0)};
  k.layers.ui.add(<Pin ref={pinFog} rig={rig} at={() => pinPts.fog()} label={'FOG'} sub={'for cover'} tag={[-300, -755]} />);
  k.layers.ui.add(<Pin ref={pinNerve} rig={rig} at={() => pinPts.nerve()} label={'NERVE'} sub={'to sit still'} tag={[270, -300]} />);
  k.layers.ui.add(<Pin ref={pinStraw} rig={rig} at={() => pinPts.straw()} label={'STRAW'} sub={'the catcher'} tag={[-320, 40]} />);
  const pins = [pinZY, pinCC, pinFog, pinNerve, pinStraw];
  const sHead = stamp('3 days', {style, size: 124, rotation: -6, sub: 'or his head', color: SEAL});
  k.layers.ui.add(sHead.node);
  sHead.node.y(-560);
  sHead.node.opacity(0);
  // name card for the strategist (the hero gets a card; the others get pins)
  const card = createRef<Node>();
  k.layers.ui.add(
    <Node ref={card} y={-610} rotation={-2.5} scale={0}>
      <Rect width={700} height={156} radius={20} fill={'#FFFDF8'} stroke={INK} lineWidth={8} shadowColor={'rgba(10,6,20,0.32)'} shadowBlur={26} shadowOffset={[0, 12]} />
      <Rect x={-322} width={14} height={104} radius={7} fill={style.accent} />
      <Txt x={14} y={-20} text={'ZHUGE LIANG'} fontFamily={FONTS.caption} fontWeight={800} fontSize={66} fill={INK} />
      <Txt x={14} y={40} text={'STRATEGIST · 208 AD'} fontFamily={FONTS.tape} fontWeight={700} fontSize={30} letterSpacing={7} fill={'#6E6680'} />
    </Node>,
  );
  const hideUI = () => {
    board().opacity(0);
    for (const p of pins) p().hideNow();
    sHead.node.opacity(0);
    card().scale(0);
  };
  /** Keep the board on the fleet's running hit count (a flap run every ~0.22 s). */
  let counting = false;
  function* countHits(): ThreadGenerator {
    while (true) {
      if (counting) {
        const v = fleet.count(story(useTime()));
        if (board().value.trim() !== num(v)) yield* board().flipTo(num(v), 0.035, 0.01, 2);
      }
      yield* waitFor(0.12);
    }
  }
  spawn(countHits());

  // ================================================================ S1 HOOK: arrows into the straw
  const S1 = {pos: V(-9.0, 0.72, -26.2), target: V(1.2, 1.05, -21.6), mm: 24};
  const S1end = {pos: V(-8.1, 0.78, -25.5), target: V(1.0, 1.08, -21.6), mm: 24};
  {
    off = 26;
    sets({boats: [0, 19]});
    night();
    defaultFog();
    // no cloud drift in the first and last shots: the loop's two ends then show the same sky
    world.sky.drift = 0;
    // the board is on screen from frame 0: the count starts at zero
    boardShow('arrows shot at him', '0');
    rig.set(S1);
    k.focus(() => heroW(V(1.36, D + 0.7, 0), tNow), 3);
    const steps = ['4,000', '19,000', '46,000', '78,000', '100,000'];
    const t0 = B('enemy');
    const t1 = W('hook', 'thousand') + 0.05;
    steps.forEach((s, i) => at(t0 + ((t1 - t0) * i) / (steps.length - 1), () => board().flipTo(s, 0.04, 0.012, 2)));
    at(t1 + 0.22, () => rig.punchIn(0.06, 0.2));
  }
  k.start({drift: 0.02});
  yield* rig.to(S1end, until(c1), easeInOutSine);

  // ================================================================ S2 THANKS: the cabin
  {
    hideUI();
    off = 24.1;
    sets({boats: [8, 12]});
    night({glow: 0.6});
    world.sky.drift = 0.25;
    offstage();
    place(zl, heroIn, CABIN.seatZhuge.x, CABIN.seatZhuge.z, 0, CABIN.seatZhuge.y);
    zl.setPose('sit');
    robeSeated(zl);
    fanUp(zl, 0.8);
    zl.express('smug');
    // the cup in his right hand (the side away from the lamp, whose halo would sit over the hand)
    fan.visible = false;
    zl.hands.R.add(cup);
    cup.visible = true;
    place(ls, heroIn, 0.3, -0.95, -0.45, D);
    ls.setPose('sit');
    robeSeated(ls);
    ls.express('worried');
    ls.torso.rotation.x = 0.22;
    ls.j.shL.rotation.set(-1.3, 0, -0.35);
    ls.j.shR.rotation.set(-1.3, 0, 0.35);
    ls.j.elL.rotation.set(-1.5, 0, 0);
    ls.j.elR.rotation.set(-1.5, 0, 0);
    k.focus(() => zl.faceCenter(), 5);
    // every arrow through the roof: Lu Su jumps, the camera jolts a hair
    for (const s of CLOTH_HITS.a) {
      const v = s - off;
      if (v > c1 + 0.05 && v < c2 - 0.05)
        at(v, () =>
          all(
            ls.react('shock', 0.05),
            rig.shake(0.012, 0.18),
          ),
        );
    }
    // the toast: on "thank you" the cup goes out to his side at chin height (clear of the face; the
    // arms are short, so anything higher would cross it)
    const toastAt = V(CABIN.seatZhuge.x - 0.32, D + 0.75, CABIN.seatZhuge.z + 0.3);
    at(B('thanks') - 0.2, () => {
      reach = {m: zl, side: 'R', target: t => heroW(toastAt, t), w: 0};
      zl.express('happy');
      return tween(0.32, v => (reach!.w = easeOutCubic(v)));
    });
    yield* ride(V(0.66, 1.42, 2.62), V(-0.04, 1.42, 0.3), V(0.58, 1.43, 2.3), V(-0.02, 1.44, 0.3), 35, until(c2));
  }

  // ================================================================ S3 TRAP: the flashback, the pledge
  const P = BANK.pav;
  {
    hideUI();
    reach = null;
    off = 0;
    sets({camp: true, bank: true});
    day('golden', 320);
    offstage();
    place(zl, world.root, P.x - 0.3, P.z + 0.55, Math.PI, BANK.dais);
    zl.setPose('rest');
    fanUp(zl);
    zl.express('neutral');
    place(zy, world.root, P.x + 0.05, P.z - 1.45, 0, BANK.dais);
    zy.setPose('rest');
    zy.express('smug');
    spawn(k.flash('#FFF4E0', 0.35, 0.9));
    rig.set({pos: V(P.x + 0.9, 1.6, P.z + 2.9), target: V(P.x - 0.05, 1.3, P.z - 1.2), mm: 35});
    k.focus(() => zy.faceCenter(), 5);
    at(B('ally') - 0.05, () => pinZY().pop());
    at(B('trap') - 0.08, () => all(zy.pose('pointL', 0.35), zy.say(0.5)));
    at(W('trap', 'hundred') - 0.05, () => {
      boardShow('arrows needed', '');
      return board().flipTo('100,000', 0.045, 0.012, 3);
    });
    at(B('ten') - 0.04, () => all(board().relabel('deadline', 0.2), board().flipTo(ctr('10 DAYS'), 0.04, 0.012, 3), zy.pose('rest', 0.3)));
    yield* rig.to({pos: V(P.x + 0.72, 1.58, P.z + 2.25), target: V(P.x - 0.05, 1.32, P.z - 1.2), mm: 40}, until(c3), linear);
  }

  // ================================================================ S4 THREE: "I'll need three"
  {
    hideUI();
    zy.root.visible = false;
    zl.express('neutral');
    rig.set({pos: V(P.x - 0.44, 1.34, P.z - 1.95), target: V(P.x - 0.3, 1.24, P.z + 0.55), mm: 50});
    k.focus(() => zl.faceCenter(), 6);
    at(c3 + 0.18, () => card().scale(1, 0.32, easeOutCubic));
    at(B('smiled') + 0.6, () => {
      zl.express('smug');
      fanning = 1;
    });
    at(W('three', "i'll") - 0.25, () => card().scale(0, 0.2));
    at(W('three', "i'll") - 0.05, () => board().opacity(1, 0.15));
    at(B('three') - 0.04, () => {
      fanning = 0;
      return all(board().flipTo(ctr('3 DAYS'), 0.045, 0.012, 3), rig.punchIn(0.08, 0.2, true));
    });
    yield* rig.to({pos: V(P.x - 0.42, 1.33, P.z - 1.62), target: V(P.x - 0.3, 1.25, P.z + 0.55), mm: 50}, until(c4), linear);
  }

  // ================================================================ S5 HEAD: the seal
  {
    hideUI();
    fanning = 0;
    zl.root.visible = false;
    bank.sealProp.visible = false;
    // an insert: his sleeve, hand and the jade seal, coming down onto the pledge
    const ins = new THREE.Group();
    // the forearm leaves the frame to the left, a little up and toward us
    const arm = new THREE.Group();
    arm.position.set(0, 0.11, 0);
    arm.rotation.set(0.52, 0, 1.19);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 0.7, 20), toon('#F1EBDB', {shade: 'crisp', rim: 0.9}));
    sleeve.position.y = 0.42;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.087, 0.022, 8, 24), toon('#2E3150', {shade: 'crisp'}));
    cuff.position.y = 0.08;
    cuff.rotation.x = Math.PI / 2;
    arm.add(sleeve, cuff);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.076, 20, 14), toon('#F0C9A6', {shade: 'crisp', rim: 0.9}));
    hand.position.set(0, 0.105, 0);
    hand.scale.set(1, 0.9, 1.1);
    const jade = toon('#5FA38A', {shade: 'crisp', rim: 0.9, highlight: 0.35});
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.065, 0.075), jade);
    block.position.y = 0.033;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 10), jade);
    knob.position.y = 0.075;
    knob.scale.set(1, 0.8, 1.2);
    ins.add(arm, hand, block, knob);
    outline(ins, 2.4);
    ins.traverse(o => (o.receiveShadow = false));
    world.root.add(ins);
    const sp = bank.sealPoint;
    const lift = (h: number) => ins.position.set(sp.x, sp.y + 0.004 + h, sp.z);
    lift(0.22);
    const sc = bank.scrollCenter.clone().lerp(sp, 0.5);
    rig.set({pos: V(sc.x + 0.2, sc.y + 1.25, sc.z + 1.05), target: V(sc.x, sc.y, sc.z + 0.02), mm: 50});
    k.focus(() => sp, 7);
    spawn(tween(B('head') - 0.1 - c4, v => lift(0.22 - 0.08 * easeInOutSine(v))));
    at(B('head') - 0.1, () => tween(0.09, v => lift(0.14 * (1 - v * v))));
    at(B('head') - 0.01, () => {
      bank.seal(1);
      return all(sHead.slam(), rig.shake(0.03, 0.3));
    });
    at(B('head') + 0.42, () => tween(0.3, v => lift(0.26 * easeInOutCubic(v))));
    yield* rig.to({pos: V(sc.x + 0.18, sc.y + 1.14, sc.z + 0.96)}, until(c5), linear);
    ins.removeFromParent();
  }

  // ================================================================ S6 NOTHING: two days under the willow
  const WL = BANK.seat;
  {
    hideUI();
    day('day', 110);
    world.sky.drift = 24;
    place(zl, world.root, WL.x, WL.z, Math.PI + 0.35, 0);
    zl.setPose('sit');
    robeSeated(zl);
    fanUp(zl, 0.9);
    zl.express('happy');
    fanning = 0.6;
    rig.set({pos: V(WL.x + 1.25, 1.02, WL.z - 4.1), target: V(WL.x - 0.35, 0.92, WL.z + 0.2), mm: 35});
    k.focus(() => zl.faceCenter(), 3);
    // a locked-off time-lapse: the sun swings across, the light warms, the shadows sweep
    const dur = c6 - c5 - 0.1;
    spawn(tween(dur, v => (world.sunAzim = 110 + 175 * v)));
    spawn(world.toMood('golden', dur));
    boardShow('arrows made: 0', ctr('DAY 1'));
    at(B('two') - 0.04, () => board().flipTo(ctr('DAY 2'), 0.045, 0.012, 3));
    at(B('nothing') - 0.06, () => {
      fanning = 0.15;
      zl.express('sleepy');
      return zl.lean(-0.16, 0.4);
    });
    yield* waitFor(until(c6));
    world.sky.drift = 0.25;
  }

  // ================================================================ S7 FOG: the third night
  {
    hideUI();
    fanning = 0;
    night({mood: 'night', fog: 0, fire: 1, glow: 0});
    river.fog.center.set(-10, 0, 104);
    river.fog.half.set(70, 0, 22);
    offstage();
    const PR = BANK.pier;
    place(zl, world.root, PR.x - 0.2, PR.z1 + 1.3, Math.PI, PR.y + 0.04);
    zl.setPose('rest');
    fanUp(zl, 0.7);
    zl.express('neutral');
    // from his left, over the water: when he turns his head toward us on "predicted" we get the profile
    rig.set({pos: V(PR.x - 3.3, 1.6, PR.z1 + 4.4), target: V(PR.x + 4.8, 1.45, PR.z1 - 5.4), mm: 28});
    k.focus(() => zl.faceCenter(), 3);
    boardShow('arrows made: 0', ctr('DAY 2'));
    at(B('third') - 0.04, () => board().flipTo(ctr('DAY 3'), 0.045, 0.012, 3));
    at(B('fog') - 0.1, () =>
      all(
        world.toMood('fog', 1.5),
        tween(1.9, v => (river.fog.density = easeInOutSine(v))),
      ),
    );
    at(W('fog', 'predicted') - 0.05, () => {
      zl.express('smug');
      return zl.headTo(0.95, 0.05, -0.08, 0.4);
    });
    yield* rig.to({pos: V(PR.x - 2.9, 1.58, PR.z1 + 3.7), target: V(PR.x + 4.8, 1.45, PR.z1 - 5.4)}, until(c7), linear);
  }

  // ================================================================ S8a BOATS: the line in the fog
  {
    hideUI();
    off = 0.05;
    sets({boats: [0, 19], camp: true});
    night();
    defaultFog();
    offstage();
    place(drummer, heroIn, 0, -3.92, Math.PI, D);
    drumming = true;
    k.focus(null);
    yield* shoot(until(c7b), 30, (t, u) => {
      const hx = heroX(t);
      return {pos: V(hx + 19 - 3 * u, 12.5 - 1 * u, heroZ + 15), target: V(hx - 9, 0.5, heroZ - 2)};
    });
  }

  // ================================================================ S8b STRAW: along the dummies to the drum
  {
    sets({boats: [7, 13], camp: true});
    k.focus(() => rig.target, 3);
    yield* ride(V(3.3, 1.45, 5.4), V(1.4, 1.25, 2.9), V(2.15, 1.6, -7.1), V(-0.1, 1.5, -4.6), 30, until(c8), easeInOutCubic);
  }

  // ================================================================ S9a AMBUSH: Cao Cao on his tower
  {
    hideUI();
    drumming = false;
    sets({camp: true});
    night({fog: 0.7, glow: 0});
    for (const L of camp.lights) L.intensity = 9;
    offstage();
    const dk = camp.deck;
    place(cc, world.root, CAMP.towerX, dk.z + 1.95, 0, dk.y);
    cc.setPose('rest');
    cc.express('worried');
    rig.set({pos: V(CAMP.towerX + 1.1, dk.y + 1.5, dk.z + 7.2), target: V(CAMP.towerX, dk.y + 1.15, dk.z + 1.95), mm: 45});
    k.focus(() => cc.faceCenter(), 6);
    at(c8 + 0.2, () => pinCC().pop());
    at(B('ambush') - 0.06, () => {
      cc.express('shock');
      return all(cc.lean(-0.22, 0.2), cc.pose('stop', 0.25));
    });
    at(B('ambush') + 0.45, () => {
      cc.express('angry');
      return all(cc.lean(0.12, 0.3), cc.pose('point', 0.3), cc.say(0.45));
    });
    yield* rig.to({pos: V(CAMP.towerX + 0.9, dk.y + 1.45, dk.z + 6.1)}, until(c8b), linear);
  }

  // ================================================================ S9b FIRED: blind into the fog
  {
    hideUI();
    sets({boats: [0, 19], camp: true});
    offstage();
    // a warm key from the river side (the camera's side), so faces read against the night sky
    const [La, Lb, Lc] = camp.lights;
    La.intensity = 0;
    Lb.intensity = 0;
    Lc.position.set(-1.6, CAMP.walk + 2.7, CAMP.z + 3.4);
    Lc.intensity = 10;
    // three archers on a firing step behind the parapet (bow and chest clear of the merlons)
    const xs = [-3.6, -4.75, -5.9];
    bows.forEach((b, i) => {
      place(b.m, world.root, xs[i], CAMP.z - 0.75, 0.12 - i * 0.06, CAMP.walk + 0.9);
      b.m.express('determined');
      drawPose(b.m, 0.45);
    });
    rig.set({pos: V(-1.3, 5.5, CAMP.z + 3.3), target: V(-5.0, 4.85, CAMP.z - 0.6), mm: 30});
    k.focus(() => V(xs[1], CAMP.walk + 0.9 + 1.15, CAMP.z - 0.75), 4);
    const loose = (t: number, i: number) =>
      at(t, () => {
        const m = bows[i].m;
        // the release: the string hand flies back past the ear, then draws again
        m.j.shR.rotation.set(-1.2, 0, 1.0);
        m.j.elR.rotation.set(-0.6, 0, -0.3);
        return (function* () {
          yield* waitFor(0.28);
          yield* tween(0.2, v => {
            m.j.shR.rotation.set(-1.2 - (0.25 + 0.45) * v, 0, 1.0 - 0.45 * v);
            m.j.elR.rotation.set(-0.6 - 1.4 * v, 0, -0.3 + 0.1 * v);
          });
        })();
      });
    for (const [t, i] of [[B('fired') - 0.02, 1], [B('fired') + 0.03, 0], [B('fired') + 0.07, 2], [B('fired') + 0.55, 1], [B('fired') + 0.6, 2], [B('fired') + 0.66, 0], [B('fired') + 1.12, 0], [B('fired') + 1.16, 1]] as const) loose(t, i);
    yield* rig.to({pos: V(-1.4, 5.5, CAMP.z + 3.1)}, until(c9), linear);
  }

  // ================================================================ S10 STICK: arrow after arrow, into the straw
  {
    hideUI();
    sets({boats: [6, 14]});
    night();
    offstage();
    const hit = fleet.hitAfter(F.hero, 1, B('stuck') + off - 0.02)!;
    const tHit = hit.t1 - off;
    const hitW = (t: number) => heroW(hit.hit, t);
    // aim a little off the hit, on the dummy's body, so the arrow lands in frame
    const wide = {pos: V(-3.6, 1.15, -30.6), target: V(0.8, 0.95, heroZ), mm: 28};
    rig.set(wide);
    k.focus(() => hitW(tNow), 4);
    boardShow('arrows collected', num(fleet.count(story(c9))));
    counting = true;
    const push = tHit - 0.08 - c9;
    yield* tween(push, v => {
      const e = easeInOutCubic(v);
      const now = frameTime();
      const h = hitW(now);
      const close = h.clone().add(V(-0.45, 0.32, -1.75));
      rig.pos.copy(wide.pos).lerp(close, e);
      rig.target.copy(wide.target).lerp(h, e);
      rig.fov = THREE.MathUtils.lerp(2 * Math.atan(18 / 28), 2 * Math.atan(18 / 75), e) * THREE.MathUtils.RAD2DEG;
      rig.apply();
    });
    spawn(rig.punchIn(0.07, 0.16, true));
    spawn(rig.shake(0.018, 0.22));
    yield* tween(until(c10), () => {
      const h = hitW(frameTime());
      rig.pos.copy(h.clone().add(V(-0.45, 0.32, -1.75)));
      rig.target.copy(h);
      rig.apply();
    });
  }

  // ================================================================ S11a FULL: one side heavy
  {
    hideUI();
    board().opacity(1);
    sets({boats: [5, 15]});
    k.focus(() => heroW(V(0, 1.2, 0), tNow), 2);
    at(B('full') - 0.05, () => rig.punchIn(0.07, 0.22, true));
    yield* ride(V(0.35, 1.95, 10.6), V(0, 1.15, 0), V(0.3, 1.85, 9.6), V(0, 1.12, 0), 35, until(c10b));
  }

  // ================================================================ S11b TURNED: the line swings round
  {
    sets({boats: [4, 16]});
    k.focus(null);
    yield* shoot(until(c11), 30, (t, u) => {
      const hx = heroX(t);
      return {pos: V(hx + 0.4, 44 + 3 * u, heroZ + 5.5), target: V(hx, 0, heroZ)};
    });
  }

  // ================================================================ S12 DAWN: the fog lifts, the line sails home
  {
    hideUI();
    counting = false;
    off = 70;
    sets({boats: [0, 19]});
    night({az: 90, glow: 0.3});
    offstage();
    place(zl, heroIn, 0.15, 5.5, Math.PI, D + 0.1);
    zl.setPose('rest');
    fanUp(zl, 0.6);
    boardShow('arrows collected', num(fleet.count(30.95)));
    at(B('sunrise') - 0.1, () =>
      all(
        world.toMood('dawn', 1.8),
        tween(2.4, v => {
          river.fog.density = 1 - 0.8 * easeInOutSine(v);
          camp.fire = 1 - 0.7 * v;
          glow.intensity = 0.3 * (1 - v);
        }),
      ),
    );
    at(B('hundred2') - 0.04, () => all(board().flipTo('100,000+', 0.045, 0.012, 3), rig.punchIn(0.06, 0.22)));
    k.focus(() => heroW(V(0, 1.3, 2), tNow), 3);
    yield* shoot(until(c12), 24, (t, u) => {
      const hx = heroX(t);
      return {pos: V(hx - 23 + 3 * u, 0.72 + 0.1 * u, heroZ + 4.6), target: V(hx + 6, 1.6, heroZ - 0.4)};
    });
  }

  // ================================================================ S13a SHOUTED: the crew at the stern
  {
    hideUI();
    board().opacity(1);
    offstage();
    sets({boats: [8, 12]});
    // deck heights at the rising stern (the hull top climbs from 0.8 at z 5 to 0.95 at z 6)
    const at2 = [
      [crew[0], -0.73, 5.26, -1.0, 0.84],
      [crew[1], 0.14, 6.4, -1.25, 1.03],
    ] as const;
    for (const [m, x, z, yaw, y] of at2) {
      place(m, heroIn, x, z, yaw, y);
      m.setPose('rest');
      m.express('happy');
    }
    crew[2].root.visible = false;
    place(zl, heroIn, 0.33, 5.46, -1.1, 0.87);
    zl.setPose('rest');
    fanUp(zl, 0.8);
    zl.express('smug');
    k.focus(() => heroW(V(0.33, 2.0, 5.46), tNow), 4);
    at(B('shouted') - 0.08, () =>
      all(
        ...crew.slice(0, 2).map((m, i) =>
          (function* () {
            yield* waitFor(i * 0.05);
            m.express('happy');
            yield* all(m.pose('cheer', 0.25), m.hop(0.18, 0.4), m.say(0.6));
          })(),
        ),
      ),
    );
    yield* ride(V(-3.4, 1.62, 7.7), V(-0.1, 1.95, 5.7), V(-3.25, 1.64, 7.5), V(-0.1, 1.95, 5.7), 30, until(c12b));
  }

  // ================================================================ S13b THANKS: Cao Cao fuming at dawn
  {
    hideUI();
    board().opacity(1);
    offstage();
    sets({camp: true});
    camp.fire = 0.3;
    const dk = camp.deck;
    place(cc, world.root, CAMP.towerX, dk.z + 1.95, 0, dk.y);
    cc.setPose('hips');
    cc.express('angry');
    rig.set({pos: V(CAMP.towerX + 0.7, dk.y + 1.42, dk.z + 5.6), target: V(CAMP.towerX, dk.y + 1.2, dk.z + 1.95), mm: 55});
    k.focus(() => cc.faceCenter(), 6);
    at(B('thanks2') - 0.02, () => all(board().relabel('courtesy of cao cao', 0.25), cc.hop(0.12, 0.3), cc.pose('stop', 0.2), cc.say(0.8)));
    yield* rig.to({pos: V(CAMP.towerX + 0.62, dk.y + 1.42, dk.z + 4.9)}, until(c13), linear);
  }

  // ================================================================ S14 COST: fog, nerve and straw
  {
    hideUI();
    offstage();
    sets({boats: [6, 14]});
    place(zl, heroIn, 0.25, 5.0, -0.7, 0.85);
    zl.setPose('rest');
    fanUp(zl, 0.8);
    zl.express('smug');
    fanning = 0.5;
    // the last of the night's fog, lying on the water ahead of the fleet (world-fixed)
    const t14 = useTime();
    mist.visible = true;
    mistAt.forEach(([x, y, z], i) => mist.children[i].position.copy(heroW(V(x, y, z), t14 + 1.2)));
    pinPts.fog = () => mist.children[0].position.clone();
    pinPts.nerve = () => zl.headTop();
    pinPts.straw = () => heroW(V(-1.36, D + 0.9, 0.75), tNow);
    k.focus(() => zl.faceCenter(), 3);
    at(B('fog2') - 0.04, () => pinFog().pop());
    at(B('nerve') - 0.04, () => pinNerve().pop());
    at(B('straw3') - 0.04, () => pinStraw().pop());
    yield* ride(V(-2.6, 5.2, 10.2), V(-0.2, 1.0, 1.6), V(-2.35, 4.95, 9.7), V(-0.2, 1.0, 1.6), 28, until(c14));
    mist.visible = false;
  }

  // ================================================================ S15 MORAL: the one your enemy hands you
  {
    hideUI();
    fanning = 0;
    offstage();
    sets({boats: [8, 12]});
    place(zl, heroIn, 0.05, 5.45, -Math.PI / 2, D + 0.1);
    zl.setPose('hold');
    zl.express('neutral');
    fan.visible = false;
    held.visible = true;
    zl.head.rotation.x = 0.25;
    const camL = V(-2.15, 1.82, 5.8);
    k.focus(() => zl.faceCenter(), 5);
    at(B('weapon') - 0.05, () => {
      zl.express('smug');
      return tween(0.3, v => (zl.head.rotation.x = 0.25 * (1 - v)));
    });
    at(B('hands') - 0.22, () => {
      // hold it out at chest height, below the face, toward us
      reach = {m: zl, side: 'R', target: t => heroW(V(-0.45, 1.62, 5.15), t), w: 0};
      zl.express('happy');
      return all(
        tween(0.3, v => (reach!.w = easeOutCubic(v))),
        rig.punchIn(0.08, 0.25, true),
      );
    });
    yield* ride(camL, V(0.05, 1.62, 5.45), V(-1.95, 1.8, 5.75), V(0.05, 1.63, 5.45), 50, until(c15));
  }

  // ================================================================ S16 LOOP: back to the night, the first frame
  {
    hideUI();
    reach = null;
    off = 26 - last;
    sets({boats: [0, 19]});
    night();
    defaultFog();
    world.sky.drift = 0;
    offstage();
    boardShow('arrows shot at him', '0');
    k.focus(() => heroW(V(1.36, D + 0.7, 0), tNow), 3);
    rig.set({pos: V(-11.4, 0.95, -27.6), target: V(1.0, 1.0, -21.6), mm: 24});
    yield* rig.to(S1, last - useTime(), easeOutCubic);
    yield* waitFor(until(end));
  }
});
