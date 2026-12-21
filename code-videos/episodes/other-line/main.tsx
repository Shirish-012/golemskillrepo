// Why the Other Lane Is Always Faster (Short, 26 s). GOLDEN HOUR highway, no mascot: the
// traffic itself tells the story. Every cut, move, flip and speed change is keyed to narration
// beats in timeline.json (tl.t('beat')), so a re-narration re-times the whole edit.
//
//   S1  hook       24 mm low chase into the sun: you crawl, both neighbours overtake
//   S2  math       50 mm front 3/4 lead; MATH stamp slams on the beat
//   S3  setup/esc1 whip up to the top-down diagram: lane flows, YOU pin, lanes move / yours stops
//   S5  "Nothing"  85 mm rear close-up on the brake lights while both lanes stream past
//   S6  esc2       35 mm high chase: you merge left... and the new lane brakes (shake)
//   S7  reveal     whip back to the diagram, scoreboard enters
//   S8  "1 in 3"   high 3/4 aerial over the gantry, board flips
//   S9  twothirds  top-down push, "2 IN 3": the other two lanes light up
//   S10 memory     85 mm front close-up while golden hour sinks into dusk, lamps on
//   S11 loop       dusk low chase into the sun again: cars overtake with tail lights (loops)
import {makeScene2D} from '@motion-canvas/2d';
import {ThreadGenerator, all, createRef, easeInOutSine, spawn, tween, useTime, waitFor} from '@motion-canvas/core';
import * as THREE from 'three';
import {setupShort} from '@kit/video';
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
  const style = pickStyle('other-lane', {biome: 'meadow', sunAzim: -6, accent: '#5CE1E6'});
  const k = setupShort(view, {style, timeline: timeline as TimelineData, world: {mood: 'golden'}});
  const {world, rig, frame} = k;
  const tl = k.tl!;
  const B = (beat: string) => tl.t(beat);
  const wordAt = (line: string, w: string) => tl.line(line).words.find(x => x.w.toLowerCase().startsWith(w))!.start;

  // ---------------------------------------------------------------- set + traffic
  const {L} = highwaySet(world, style.biome, {seed: 41});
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
  const hero = traffic.add(car('hatch', HERO), 1, 0, {switches: [{at: B('switch'), to: 0, dur: 1.2}]});
  world.root.add(traffic.group);
  const H = (t: number) => traffic.positionOf(hero, t);
  let lights = 0;

  // lane flows: the explainer layer of the top-down shots (hero lane cyan, others cream)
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
  const pinA = createRef<Pin>();
  k.layers.ui.add(<Pin ref={pinA} rig={rig} at={() => H(tick()).add(V(0, 1.6, 0))} label={'YOU'} sub={'lane 2'} tag={[-250, -260]} follow />);
  const pinB = createRef<Pin>();
  k.layers.ui.add(<Pin ref={pinB} rig={rig} at={() => H(tick()).add(V(0, 1.6, 0))} label={'YOU'} sub={'new lane'} tag={[250, -260]} follow />);
  const mathStamp = stamp('math', {style, size: 130, rotation: -7});
  k.layers.ui.add(mathStamp.node);
  mathStamp.node.y(-430);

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
  rig.set({mm: 24});
  k.focus(() => H(tick()).add(V(0, 0.7, 0)), 4);
  yield* rig.follow(t => H(t), V(-1.3, 1.0, 7.4), until(c1), {
    snap: true,
    lag: 0.25,
    lookAt: V(2.2, -2.06, -60),
    offsetTo: V(-1.15, 0.94, 5.9),
    lookAtTo: V(2.3, -2.05, -60),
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
  yield* rig.follow(t => H(t), V(-1.6, 1.25, -9.5), until(c2), {snap: true, lag: 0.3, lookAt: V(0.1, 0.45, 0.2), offsetTo: V(-1.5, 1.2, -8.6)});

  // ---------------------------------------------------------------- S3/S4 TOP-DOWN DIAGRAM
  const top = V(0, 34, 9);
  const aimTop = V(0, 0, 0.8);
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
  yield* rig.whip({pos: H(tw).add(top), target: H(tw).add(aimTop), mm: 50}, 0.45, 'up');
  yield* rig.follow(t => H(t), top, until(c3), {lag: 0.2, lookAt: aimTop, offsetTo: V(0, 37, 9.8)});

  // ---------------------------------------------------------------- S5 "NOTHING."
  // UI leaves with its shot: hide synchronously (a spawned fade would start a frame late)
  flows.forEach(f => (f.opacity = 0));
  pinA().hideNow();
  const r5 = V(1.0, 1.05, 13);
  rig.set({pos: H(c3).add(r5), target: H(c3).add(V(-0.15, 0.55, 0)), mm: 85});
  k.focus(() => H(tick()).add(V(0, 0.75, 2)), 9);
  yield* rig.follow(t => H(t), r5, until(c4), {lag: 0.4, lookAt: V(-0.15, 0.55, 0), offsetTo: V(0.9, 1.0, 11.6)});

  // ---------------------------------------------------------------- S6 THE SWITCH
  rig.set({mm: 35});
  k.focus(() => H(tick()).add(V(0, 0.7, 0)), 3);
  spawn(function* () {
    yield* untilTime(B('stops'));
    yield* rig.shake(0.12, 0.35);
  });
  yield* rig.follow(t => H(t), V(2.4, 3.4, 10.5), until(c5), {snap: true, lag: 0.35, lookAt: V(-0.8, -0.3, 0.5)});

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
  yield* rig.whip({pos: H(tw2).add(top), target: H(tw2).add(aimTop), mm: 50}, 0.45, 'up');
  yield* rig.follow(t => H(t), top, until(c6), {lag: 0.2, lookAt: aimTop});

  // ---------------------------------------------------------------- S8 "ONE IN THREE": high aerial
  spawn(function* () {
    yield* untilTime(B('one'));
    spawn(board().flipTo('1 IN 3', 0.07, 0.05, 6));
    spawn(fade(flows[0], 1));
    spawn(fade(flows[1], 0.3));
    spawn(fade(flows[2], 0.3));
  });
  yield* rig.follow(t => H(t), V(7, 12, 22), until(c7), {snap: true, lag: 0.3, lookAt: V(-0.8, 0, -2), offsetTo: V(6, 11.5, 20)});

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
  yield* rig.follow(t => H(t), V(0, 36, 8), until(c8), {snap: true, lag: 0.2, lookAt: V(0, 0, -1.5), offsetTo: V(0, 31, 7)});

  // ---------------------------------------------------------------- S10 MEMORY: golden -> dusk
  flows.forEach(f => (f.opacity = 0));
  pinB().hideNow();
  board().opacity(0);
  const f10 = V(-1.4, 0.55, -14);
  rig.set({pos: H(c8).add(f10), target: H(c8).add(V(0.1, 0.4, 0.3)), mm: 85});
  k.focus(() => H(tick()).add(V(-0.5, 0.7, -1.6)), 12);
  spawn(function* () {
    yield* waitFor(0.25);
    yield* all(world.toMood('dusk', 2.0), tween(2.0, u => (lights = easeInOutSine(u))));
    lights = 1;
  });
  yield* rig.follow(t => H(t), f10, until(c9), {lag: 0.45, lookAt: V(0.1, 0.4, 0.3), offsetTo: V(-1.3, 0.6, -12)});

  // ---------------------------------------------------------------- S11 LOOP: dusk chase into the sun
  rig.set({mm: 24});
  k.focus(() => H(tick()).add(V(0, 0.7, 0)), 4);
  spawn(function* () {
    yield* untilTime(B('always'));
    yield* rig.punchIn(0.06, 0.22, true);
  });
  yield* rig.follow(t => H(t), V(-1.2, 1.0, 7.2), until(end), {
    snap: true,
    lag: 0.25,
    lookAt: V(2.2, -2.06, -60),
    offsetTo: V(-1.05, 0.94, 5.8),
    lookAtTo: V(2.3, -2.05, -60),
  });
});
