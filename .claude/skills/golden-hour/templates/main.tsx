// TITLE (Short). GOLDEN HOUR, no mascot. Every cut and event is keyed to narration beats.
// Format: setupShort = 9:16 (script.json "format": "short"). For 16:9 use setupLong with
// "format": "long" and re-frame every shot (episodes/other-line-wide shows how); the UI below
// reads its lines from k.frame, so it works in both.
//
// SHOT LIST (fill in before building: shot · lens · move · beat)
//   S1  hook     24 mm low chase into the sun, subject on a third, traffic overtaking
//   S2  promise  50 mm front 3/4 lead, stamp slams on [promise]
//   S3  setup    whip up to the 50 mm top-down diagram, overlays + pin on [pick]
//   S4  reveal   diagram holds, board flips on [num]
//   S5  twist    85 mm front close-up while the mood sinks to dusk, lamps on
//   S6  loop     24 mm low chase again (dusk): rhymes with S1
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

/** Speed profile: smooth steps between [time, value] keys, held at both ends. */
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
  const style = pickStyle('SLUG', {biome: 'meadow', sunAzim: -6, accent: '#FFD23F'});
  const k = setupShort(view, {style, timeline: timeline as TimelineData, world: {mood: 'golden'}});
  const {world, rig, frame} = k;
  const tl = k.tl!;
  const B = (beat: string) => tl.t(beat);

  // ---------------------------------------------------------------- set + subject
  const {L} = highwaySet(world, style.biome, {seed: 41});
  const traffic = new Traffic(
    [
      {x: L[0], speed: profile([[0, 15]])},
      {x: L[1], speed: profile([[0, 7], [B('c') - 0.8, 7], [B('c') + 0.1, 0], [B('trick'), 0], [B('trick') + 1.5, 10]])},
      {x: L[2], speed: profile([[0, 12]])},
    ],
    {seed: 11, paints: CAR_PAINTS.filter(p => p !== HERO)},
  );
  const hero = traffic.add(car('hatch', HERO), 1, 0);
  world.root.add(traffic.group);
  const H = (t: number) => traffic.positionOf(hero, t);
  let lights = 0;
  const flows = L.map((_, i) => new LaneFlow(3.6, i === 1 ? style.accent : '#FFF4DE'));
  flows.forEach(f => world.root.add(f.mesh));
  k.onFrame(t => {
    traffic.update(t, rig.camera.position.z, lights);
    flows.forEach((f, i) => f.update(L[i], H(t).z - 20, traffic.distance(i, t)));
  });

  // ---------------------------------------------------------------- UI
  const board = createRef<FlipBoard>();
  k.layers.top.add(<FlipBoard ref={board} style={style} value={'      '} y={frame.topY} label={'LABEL'} opacity={0} scale={frame.boardScale * 0.82} />);
  const pin = createRef<Pin>();
  k.layers.ui.add(<Pin ref={pin} rig={rig} at={() => H(tick()).add(V(0, 1.6, 0))} label={'YOU'} sub={'SUB'} tag={[-250, -260]} follow />);
  const verdict = stamp('VERDICT', {style, size: 130, rotation: -7});
  k.layers.ui.add(verdict.node);
  verdict.node.y(-430);

  k.start({drift: 0.035});
  const until = (t: number) => t - useTime();
  const c1 = tl.line('promise').start - 0.1;
  const c2 = tl.line('setup').start - 0.12;
  const c3 = tl.line('twist').start - 0.15;
  const c4 = tl.line('loop').start - 0.2;
  const end = tl.duration + 0.3;

  // S1 hook: low chase into the sun
  rig.set({mm: 24});
  k.focus(() => H(tick()).add(V(0, 0.7, 0)), 4);
  yield* rig.follow(t => H(t), V(-1.3, 1.0, 7.4), until(c1), {snap: true, lag: 0.25, lookAt: V(2.2, -2.06, -60), offsetTo: V(-1.15, 0.94, 5.9), lookAtTo: V(2.3, -2.05, -60)});

  // S2 promise: front 3/4 lead, stamp on the beat
  rig.set({mm: 50});
  k.focus(() => H(tick()).add(V(0, 0.8, -1.8)), 5);
  spawn(function* () {
    yield* untilTime(B('promise'));
    spawn(rig.punchIn(0.07, 0.18));
    yield* verdict.slam();
    spawn(rig.shake(0.05, 0.25));
  });
  yield* rig.follow(t => H(t), V(-1.6, 1.25, -9.5), until(c2), {snap: true, lag: 0.3, lookAt: V(0.1, 0.45, 0.2)});

  // S3-S4 diagram: whip up, overlays, pin, board
  const top = V(0, 34, 9);
  spawn(verdict.lift());
  spawn(k.bokeh(0, 0.3));
  spawn(function* () {
    yield* waitFor(0.2);
    yield* all(...flows.map(f => fade(f, 0.85, 0.35)));
    yield* untilTime(B('pick'));
    spawn(pin().pop());
    yield* untilTime(B('trick'));
    yield* all(board().opacity(1, 0.25), board().scale(frame.boardScale, 0.35));
    yield* untilTime(B('num'));
    yield* board().flipTo('1 IN 3', 0.07, 0.05, 6);
  });
  const tw = useTime() + 0.45;
  yield* rig.whip({pos: H(tw).add(top), target: H(tw).add(V(0, 0, 0.8)), mm: 50}, 0.45, 'up');
  yield* rig.follow(t => H(t), top, until(c3), {lag: 0.2, lookAt: V(0, 0, 0.8)});

  // S5 twist: telephoto close-up, golden -> dusk
  // UI leaves with its shot: hide synchronously at the cut (a spawned fade starts a frame late)
  flows.forEach(f => (f.opacity = 0));
  pin().hideNow();
  board().opacity(0);
  const f5 = V(-1.4, 0.55, -14);
  rig.set({pos: H(c3).add(f5), target: H(c3).add(V(0.1, 0.4, 0.3)), mm: 85});
  k.focus(() => H(tick()).add(V(-0.5, 0.7, -1.6)), 12);
  spawn(function* () {
    yield* waitFor(0.25);
    yield* all(world.toMood('dusk', 2.0), tween(2.0, u => (lights = easeInOutSine(u))));
  });
  yield* rig.follow(t => H(t), f5, until(c4), {lag: 0.45, lookAt: V(0.1, 0.4, 0.3), offsetTo: V(-1.3, 0.6, -12)});

  // S6 loop: rhymes with S1
  rig.set({mm: 24});
  k.focus(() => H(tick()).add(V(0, 0.7, 0)), 4);
  spawn(function* () {
    yield* untilTime(B('loop'));
    yield* rig.punchIn(0.06, 0.22, true);
  });
  yield* rig.follow(t => H(t), V(-1.2, 1.0, 7.2), until(end), {snap: true, lag: 0.25, lookAt: V(2.2, -2.06, -60), offsetTo: V(-1.05, 0.94, 5.8), lookAtTo: V(2.3, -2.05, -60)});
});
