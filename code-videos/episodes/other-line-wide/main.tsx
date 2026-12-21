// Why the Other Lane Is Always Faster, re-cut for 16:9 (1920x1080). Same narration, beats and
// traffic as episodes/other-line; every shot is re-framed for a landscape frame:
//   - subjects on a vertical third, graphics in the opposite third (car right, MATH stamp left)
//   - diagrams are side-on: the road runs left to right and traffic flows toward screen right,
//     framed on the road's centre line so all three lanes sit in the same place every time
//   - telephoto shots stand further back (the frame is 1080 px tall, not 1920), so the hero's
//     lane is kept clear for 22 m instead of 15
//
//   S1  hook       24 mm low chase into the sun: sun on the left third, you on the right third
//   S2  math       50 mm front 3/4 lead: car on the right third, MATH stamp in the left third
//   S3  setup/esc1 whip to the side-on diagram: lane flows, YOU pin, lanes move / yours stops
//   S5  "Nothing"  85 mm rear, centred: both neighbours stream past at the frame edges
//   S6  esc2       35 mm high chase on the lane line: you cross the frame into the left lane... it stops
//   S7  reveal     whip back to the diagram, scoreboard enters
//   S8  "1 in 3"   high 3/4 aerial toward the gantry, board flips
//   S9  twothirds  diagram push, "2 IN 3": the other two lanes light up
//   S10 memory     85 mm front, car on the right third, golden hour sinks into dusk, lamps on
//   S11 loop       dusk low chase into the sun again (rhymes with S1)
import {makeScene2D} from '@motion-canvas/2d';
import {ThreadGenerator, all, createRef, easeInOutSine, spawn, tween, useTime, waitFor} from '@motion-canvas/core';
import * as THREE from 'three';
import {setupLong} from '@kit/video';
import {pickStyle} from '@kit/theme';
import {tick} from '@kit/tick';
import {TimelineData, untilTime} from '@kit/timeline';
import {FlipBoard} from '@kit/ui/flip';
import {Pin, stamp} from '@kit/ui/ink';
import {CAR_PAINTS, car} from '@kit/world/models';
import {LaneFlow} from '@kit/world/overlays';
import {highwaySet} from '@kit/world/sets';
import {Traffic} from '@kit/world/traffic';
import timeline from './timeline.json';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const HERO = '#E2475B';
const CREAM = '#FFF4DE';

/** Piecewise speed profile: smooth steps between [time, value] keys, held at both ends. */
function profile(keys: [number, number][]) {
  return (t: number) => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const [t0, v0] = keys[i];
      const [t1, v1] = keys[i + 1];
      if (t <= t1) {
        const u = t1 > t0 ? (t - t0) / (t1 - t0) : 1;
        return v0 + (v1 - v0) * u * u * (3 - 2 * u);
      }
    }
    return keys[keys.length - 1][1];
  };
}

function* fade(f: LaneFlow, to: number, d = 0.3): ThreadGenerator {
  const from = f.opacity;
  yield* tween(d, u => (f.opacity = from + (to - from) * easeInOutSine(u)));
}

export default makeScene2D(function* (view) {
  // sun further left than the Short (-16 vs -6): with the landscape frame it lands on the left
  // third while the car holds the right third
  const style = pickStyle('other-lane', {biome: 'meadow', sunAzim: -16, accent: '#5CE1E6'});
  const k = setupLong(view, {style, timeline: timeline as TimelineData, world: {mood: 'golden'}});
  const {world, rig, frame} = k;
  const tl = k.tl!;
  const B = (beat: string) => tl.t(beat);
  const wordAt = (line: string, w: string) => tl.line(line).words.find(x => x.w.toLowerCase().startsWith(w))!.start;

  // ---------------------------------------------------------------- set + traffic
  // gantry 10 m further than the Short: the hero starts 6.5 m ahead, and the S8 aerial needs the
  // gantry still ahead of the car (signs over the lanes), never between the camera and the car
  const {L} = highwaySet(world, style.biome, {seed: 41, gantryZ: -105});
  const left = profile([[0, 15], [B('switch') - 0.6, 15], [B('switch'), 10], [B('stops') - 0.15, 10], [B('stops') + 0.5, 0], [B('trick') + 0.4, 0], [B('trick') + 2, 9], [B('loop') - 1, 9], [B('loop') + 0.2, 5]]);
  const mid = profile([[0, 7], [B('right') + 0.5, 7], [B('yours') + 0.1, 0], [B('stops') + 0.1, 0], [B('stops') + 1.2, 12], [B('loop'), 12], [B('loop') + 0.4, 13]]);
  const right = profile([[0, 12], [B('right'), 12], [B('right') + 0.5, 14], [B('trick'), 14], [B('trick') + 1.5, 8], [B('loop') - 1, 8], [B('loop') + 0.2, 14]]);
  const traffic = new Traffic(
    [
      {x: L[0], speed: left},
      {x: L[1], speed: mid},
      {x: L[2], speed: right},
    ],
    {seed: 11, paints: CAR_PAINTS.filter(p => p !== HERO)},
  );
  // starts 6.5 m further down the road than the Short: the first car to overtake on the left is
  // then just behind the camera at frame 0 (a clean opening frame) and sweeps in at ~0.3 s
  const hero = traffic.add(car('hatch', HERO), 1, -6.5, {gap: 22, switches: [{at: B('switch'), to: 0, dur: 1.2}]});
  world.root.add(traffic.group);
  const H = (t: number) => traffic.positionOf(hero, t);
  /** The road's centre line level with the hero (side-on diagrams frame all lanes the same way). */
  const R = (t: number) => V(0, 0, H(t).z);
  let lights = 0;

  // lane flows: the explainer layer of the diagrams (hero lane cyan, others cream)
  const flows = L.map((_, i) => new LaneFlow(3.6, i === 1 ? style.accent : CREAM));
  flows.forEach(f => world.root.add(f.mesh));
  k.onFrame(t => {
    traffic.update(t, rig.camera.position.z, lights);
    const z = H(t).z;
    flows.forEach((f, i) => f.update(L[i], z - 20, traffic.distance(i, t)));
  });

  // ---------------------------------------------------------------- UI
  const board = createRef<FlipBoard>();
  k.layers.top.add(<FlipBoard ref={board} style={style} value={'      '} y={frame.topY} label={'your lane wins'} opacity={0} scale={frame.boardScale * 0.82} />);
  // tags sit level with the car, behind it in its own lane (screen left in the diagrams): that
  // stretch is kept clear of traffic, and it stays below the board when the car is in the top lane
  const pinA = createRef<Pin>();
  k.layers.ui.add(<Pin ref={pinA} rig={rig} at={() => H(tick()).add(V(0, 1.6, 0))} label={'YOU'} sub={'lane 2'} tag={[-330, 0]} follow />);
  const pinB = createRef<Pin>();
  k.layers.ui.add(<Pin ref={pinB} rig={rig} at={() => H(tick()).add(V(0, 1.6, 0))} label={'YOU'} sub={'new lane'} tag={[-330, 0]} follow />);
  const mathStamp = stamp('math', {style, size: 130, rotation: -7});
  k.layers.ui.add(mathStamp.node);
  // left third, up in the hills and sky: clear of the cars passing on that side
  mathStamp.node.position([-520, -290]);

  k.start({drift: 0.035});

  // cut points (s), from the narration
  const c1 = tl.line('math').start - 0.1;
  const c2 = tl.line('setup').start - 0.12;
  const c3 = B('yours') - 0.02;
  const c4 = B('switch') - 0.3;
  const c5 = B('trick') - 0.15;
  const c6 = wordAt('reveal', 'with') - 0.1;
  const c7 = tl.line('twothirds').start - 0.1;
  const c8 = tl.line('memory').start - 0.15;
  const c9 = tl.line('loop').start - 0.2;
  const end = tl.duration + 0.3;
  const until = (t: number) => t - useTime();

  // ---------------------------------------------------------------- S1 HOOK
  // camera on the sun side (left) at bumper height; looking 3.5 deg left of the road axis and
  // 4.5 deg down puts the car on the right third, the sun on the left third, the horizon at 41%
  rig.set({mm: 24});
  k.focus(() => H(tick()).add(V(0, 0.7, 0)), 4);
  yield* rig.follow(t => H(t), V(-1.3, 1.15, 8.5), until(c1), {
    snap: true,
    lag: 0.25,
    lookAt: V(-4.96, -3.56, -51.2),
    offsetTo: V(-1.15, 1.08, 7.0),
    lookAtTo: V(-4.81, -3.63, -52.7),
  });

  // ---------------------------------------------------------------- S2 MATH
  rig.set({mm: 50});
  k.focus(() => H(tick()).add(V(0, 0.8, -1.8)), 5);
  spawn(function* () {
    yield* untilTime(B('math'));
    spawn(rig.punchIn(0.07, 0.18));
    yield* mathStamp.slam();
    spawn(rig.shake(0.05, 0.25));
  });
  yield* rig.follow(t => H(t), V(-2.0, 1.35, -12), until(c2), {snap: true, lag: 0.3, lookAt: V(1.5, 0.55, 0), offsetTo: V(-1.85, 1.3, -11)});

  // ---------------------------------------------------------------- S3/S4 SIDE-ON DIAGRAM
  // 35 mm from 38 m keeps the road band to ~55% of the frame height, nudged 20 px down, so the top
  // lane clears the board and the bottom lane clears the captions, even after the small push
  const side = V(13, 36, 0);
  const sideLook = V(-0.4, 0, 0);
  const sidePush = V(12.3, 34, 0);
  const diagramMm = 35;
  spawn(mathStamp.lift());
  spawn(k.bokeh(0, 0.3));
  spawn(function* () {
    yield* waitFor(0.2);
    for (const i of [0, 1, 2]) {
      spawn(fade(flows[i], 0.85, 0.35));
      yield* waitFor(0.2);
    }
    yield* untilTime(B('middle'));
    spawn(pinA().pop());
    spawn(fade(flows[0], 0.3));
    spawn(fade(flows[2], 0.3));
    yield* untilTime(B('left'));
    spawn(fade(flows[0], 1));
    spawn(fade(flows[1], 0.45));
    yield* untilTime(B('right'));
    yield* fade(flows[2], 1);
  });
  const tw = useTime() + 0.45;
  yield* rig.whip({pos: R(tw).add(side), target: R(tw).add(sideLook), mm: diagramMm}, 0.45, 'up');
  yield* rig.follow(R, side, until(c3), {lag: 0.2, lookAt: sideLook, offsetTo: sidePush});

  // ---------------------------------------------------------------- S5 "NOTHING."
  // UI leaves with its shot: hide synchronously (a spawned fade would start a frame late)
  flows.forEach(f => (f.opacity = 0));
  pinA().hideNow();
  const r5 = V(0.35, 1.2, 17.5);
  rig.set({pos: H(c3).add(r5), target: H(c3).add(V(0.05, 0.3, 0)), mm: 85});
  k.focus(() => H(tick()).add(V(0, 0.75, 2)), 9);
  yield* rig.follow(t => H(t), r5, until(c4), {lag: 0.4, lookAt: V(0.05, 0.3, 0), offsetTo: V(0.3, 1.15, 16.2)});

  // ---------------------------------------------------------------- S6 THE SWITCH
  // tracks the lane line between the two lanes (z only), so the merge reads as the car crossing
  // the frame from the right third into the left third; the camera rides above roof height
  rig.set({mm: 35});
  k.focus(() => H(tick()).add(V(0, 0.7, 0)), 3);
  spawn(function* () {
    yield* untilTime(B('stops'));
    yield* rig.shake(0.12, 0.35);
  });
  yield* rig.follow(t => V(-1.8, 0, H(t).z), V(1.0, 3.3, 10.5), until(c5), {snap: true, lag: 0.35, lookAt: V(0, -0.2, -2)});

  // ---------------------------------------------------------------- S7 REVEAL: back to the diagram
  flows[0].setColor(style.accent);
  flows[1].setColor(CREAM);
  spawn(k.bokeh(0, 0.3));
  spawn(function* () {
    yield* waitFor(0.3);
    yield* all(fade(flows[0], 0.85, 0.35), fade(flows[1], 0.85, 0.35), fade(flows[2], 0.85, 0.35));
  });
  spawn(function* () {
    yield* waitFor(0.5);
    yield* pinB().pop();
  });
  spawn(function* () {
    yield* waitFor(0.6);
    yield* all(board().opacity(1, 0.25), board().scale(frame.boardScale, 0.35));
  });
  const tw2 = useTime() + 0.45;
  yield* rig.whip({pos: R(tw2).add(side), target: R(tw2).add(sideLook), mm: diagramMm}, 0.45, 'up');
  yield* rig.follow(R, side, until(c6), {lag: 0.2, lookAt: sideLook});

  // ---------------------------------------------------------------- S8 "ONE IN THREE": high aerial
  spawn(function* () {
    yield* untilTime(B('one'));
    spawn(board().flipTo('1 IN 3', 0.07, 0.05, 6));
    spawn(fade(flows[0], 1));
    spawn(fade(flows[1], 0.3));
    spawn(fade(flows[2], 0.3));
  });
  rig.set({mm: 35});
  yield* rig.follow(t => H(t), V(8, 13, 24), until(c7), {snap: true, lag: 0.3, lookAt: V(-1.5, 0, -6), offsetTo: V(7, 12.5, 22)});

  // ---------------------------------------------------------------- S9 "TWO IN THREE"
  spawn(function* () {
    yield* untilTime(B('two'));
    spawn(board().flipTo('2 IN 3', 0.07, 0.05, 6));
    spawn(board().relabel('another lane wins'));
    yield* untilTime(B('other'));
    spawn(fade(flows[0], 0.25));
    spawn(fade(flows[1], 1));
    spawn(fade(flows[2], 1));
  });
  rig.set({mm: diagramMm});
  yield* rig.follow(R, side, until(c8), {snap: true, lag: 0.2, lookAt: sideLook, offsetTo: sidePush});

  // ---------------------------------------------------------------- S10 MEMORY: golden -> dusk
  flows.forEach(f => (f.opacity = 0));
  pinB().hideNow();
  board().opacity(0);
  const f10 = V(-1.2, 0.75, -18);
  rig.set({pos: H(c8).add(f10), target: H(c8).add(V(1.27, 0.54, 0)), mm: 85});
  k.focus(() => H(tick()).add(V(-0.5, 0.7, -1.6)), 12);
  spawn(function* () {
    yield* waitFor(0.25);
    yield* all(world.toMood('dusk', 2.0), tween(2.0, u => (lights = easeInOutSine(u))));
    lights = 1;
  });
  yield* rig.follow(t => H(t), f10, until(c9), {lag: 0.45, lookAt: V(1.27, 0.54, 0), offsetTo: V(-1.1, 0.78, -16.5), lookAtTo: V(1.17, 0.55, 0)});

  // ---------------------------------------------------------------- S11 LOOP: dusk chase into the sun
  rig.set({mm: 24});
  k.focus(() => H(tick()).add(V(0, 0.7, 0)), 4);
  spawn(function* () {
    yield* untilTime(B('always'));
    yield* rig.punchIn(0.06, 0.22, true);
  });
  yield* rig.follow(t => H(t), V(-1.2, 1.15, 8.3), until(end), {
    snap: true,
    lag: 0.25,
    lookAt: V(-4.96, -3.56, -51.2),
    offsetTo: V(-1.05, 1.08, 6.9),
    lookAtTo: V(-4.81, -3.63, -52.7),
  });
});
