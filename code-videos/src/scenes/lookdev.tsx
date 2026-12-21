// Look-dev bench for the GOLDEN HOUR kit (Shorts: no mascot, the world tells the story).
// Four shots that exercise the whole look: a low chase into the sun with traffic overtaking, a 3/4
// tracking shot, a whip pan to a top-down explainer view with UI, and a low telephoto close-up
// that blends golden hour into dusk. Render: node tools/render.mjs lab --clean
import {makeScene2D} from '@motion-canvas/2d';
import {ThreadGenerator, all, createRef, spawn, useTime, waitFor} from '@motion-canvas/core';
import * as THREE from 'three';
import {SAFE, setupShort} from '../kit/video';
import {pickStyle} from '../kit/theme';
import {tick} from '../kit/tick';
import {Word} from '../kit/timeline';
import {captions} from '../kit/ui/captions';
import {FlipBoard} from '../kit/ui/flip';
import {Pin} from '../kit/ui/ink';
import {CAR_PAINTS, car} from '../kit/world/models';
import {bush, gantry, highway, house, lampPost, place, rock, tree} from '../kit/world/props';
import {prng} from '../kit/world/toon';
import {Traffic} from '../kit/world/traffic';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const smooth = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

/** Hand-timed demo captions (episodes get these from tools/narrate.mjs). */
function words(spec: [string, number, number][]): Word[] {
  return spec.map(([w, start, end]) => ({w: w.replace(/\*/g, ''), start, end, key: w.includes('*')}));
}

export default makeScene2D(function* (view) {
  const style = pickStyle('lookdev-golden-highway', {biome: 'meadow', sunAzim: -6, accent: '#5CE1E6'});
  const k = setupShort(view, {style, world: {mood: 'golden'}});
  const {world, rig} = k;
  const b = style.biome;

  // ---------------------------------------------------------------- set
  const hw = highway(b, {lanes: 3, z0: 160, length: 2400});
  world.root.add(hw.group);
  world.grass?.mask(0, ...hw.mask);
  const L = [0, 1, 2].map(i => hw.laneX(i));
  const sign = gantry(hw.width + 2, L.map((x, i) => ({text: `LANE ${i + 1}`, arrow: true, x, width: 3.1})));
  world.root.add(place(sign.group, 0, -95));
  const r = prng(41);
  for (let z = 90; z > -620; z -= 12 + r() * 14) {
    for (const s of [-1, 1]) {
      const x = s * (hw.width / 2 + 6 + r() * 34);
      const kind = r() < 0.2 ? 'tall' : 'broad';
      world.root.add(place(tree(b, 5.5 + r() * 4, Math.floor(r() * 1e6), kind), x, z + r() * 6, r() * 6));
      if (r() < 0.45) world.root.add(place(bush(b, 0.7 + r() * 0.6, Math.floor(r() * 1e6)), s * (hw.width / 2 + 2.6 + r() * 3), z + r() * 8));
      if (r() < 0.15) world.root.add(place(rock(b, 0.4 + r() * 0.5, Math.floor(r() * 1e6)), s * (hw.width / 2 + 3 + r() * 8), z + r() * 8));
    }
  }
  for (let z = 40; z > -700; z -= 46) world.root.add(place(lampPost(9, false), hw.width / 2 + 1.6, z, Math.PI));
  world.root.add(place(house(6, 3.4, 5, '#F3EBDD', '#C4553F'), -58, -190, 0.4));
  world.root.add(place(house(5, 3, 4.5, '#EFE6D6', '#3E6FB8'), -74, -230, -0.2));
  world.root.add(place(house(5.5, 3.2, 5, '#F6EFE3', '#5A8F4E'), 66, -260, 0.9));

  // ---------------------------------------------------------------- traffic
  // Your lane (middle) crawls while both neighbours flow: the whole joke, in motion.
  const heroSpeed = (t: number) => 8 - 7.2 * smooth(3.3, 4.6, t) + 1.2 * smooth(6.4, 7.0, t) - 1.6 * smooth(9.2, 10.2, t);
  const traffic = new Traffic(
    [
      {x: L[0], speed: () => 17},
      {x: L[1], speed: heroSpeed},
      {x: L[2], speed: () => 13},
    ],
    {seed: 11, keepClear: [{lane: 1, z: 0, gap: 15}], paints: CAR_PAINTS.filter(p => p !== '#E2475B')},
  );
  const hero = traffic.add(car('hatch', '#E2475B'), 1, 0);
  world.root.add(traffic.group);
  const H = (t: number) => traffic.positionOf(hero, t);
  let lights = 0;
  k.onFrame(t => traffic.update(t, rig.camera.position.z, lights));

  // ---------------------------------------------------------------- UI
  const board = createRef<FlipBoard>();
  k.layers.top.add(<FlipBoard ref={board} style={style} value={'      '} y={SAFE.topY} label={'your lane wins'} opacity={0} scale={0.82} />);
  const pin = createRef<Pin>();
  k.layers.ui.add(<Pin ref={pin} rig={rig} at={() => H(tick()).add(V(0, 1.6, 0))} label={'YOU'} sub={'lane 2'} tag={[-250, -260]} follow />);

  k.start({captions: false});
  spawn(
    captions(
      k.layers.captions,
      words([
        ['The', 0.35, 0.5], ['other', 0.5, 0.75], ['lane', 0.75, 1.05], ['*always*', 1.1, 1.6], ['moves', 1.65, 1.95], ['faster.', 1.95, 2.6],
        ['Yours?', 3.6, 4.1], ['*Nothing.*', 4.5, 5.3],
        ['Your', 6.9, 7.05], ['lane', 7.05, 7.35], ['wins', 7.35, 7.7], ['one', 7.75, 8.0], ['time', 8.0, 8.3], ['in', 8.3, 8.45], ['*three.*', 8.45, 9.1],
        ['It’s', 9.8, 9.95], ['not', 9.95, 10.15], ['luck.', 10.15, 10.6], ['It’s', 10.9, 11.05], ['*math.*', 11.1, 11.8],
      ]),
      {style},
    ),
  );

  // ---------------------------------------------------------------- shots
  // 1. HOOK · 24 mm · low chase into the sun: you crawl while both neighbours overtake.
  //    Camera on the hero's sun side at bumper height, creeping in: the sun on the left third,
  //    the hero on the right third above the caption line, its long shadow raking away on a
  //    diagonal (never toward the lens), fast-lane cars overtaking right past the camera.
  rig.set({mm: 24});
  k.focus(() => H(tick()).add(V(0, 0.7, 0)), 4);
  yield* rig.follow(() => H(useTime()), V(-1.3, 1.0, 7.4), 3.2, {
    snap: true,
    lag: 0.25,
    lookAt: V(2.2, -2.06, -60),
    offsetTo: V(-1.1, 0.92, 5.4),
    lookAtTo: V(2.33, -2.05, -60),
  });

  // 2. TRACKING · 50 mm · front three-quarter, leading the hero (critically damped).
  rig.set({mm: 50});
  k.focus(() => H(tick()).add(V(0, 0.8, 0)), 5);
  yield* rig.follow(() => H(useTime()), V(-1.6, 1.25, -9.5), 3.2, {snap: true, lag: 0.3, lookAt: V(0.1, 0.45, 0.2)});

  // 3. WHIP to TOP-DOWN · 50 mm · the explainer view: lanes as a diagram, UI on.
  const top = V(0, 34, 9);
  const t3 = useTime() + 0.45;
  spawn(k.bokeh(0, 0.3));
  yield* rig.whip({pos: H(t3).add(top), target: H(t3).add(V(0, 0, 0.8)), mm: 50}, 0.45, 'up');
  spawn(function* () {
    yield* all(board().opacity(1, 0.25), board().scale(1, 0.35));
    yield* board().flipTo('1 IN 3', 0.07, 0.05, 6);
  });
  spawn(function* () {
    yield* waitFor(0.3);
    yield* pin().pop();
  });
  yield* rig.follow(() => H(useTime()), top, 2.6, {lag: 0.2, lookAt: V(0, 0, 0.8)});

  // 4. CLOSE-UP · 85 mm · low, telephoto compression, rack to the hero; golden -> dusk.
  spawn(pin().hide());
  spawn(all(board().opacity(0, 0.2)));
  const t4 = useTime();
  rig.set({pos: H(t4).add(V(2.6, 0.55, -14)), target: H(t4).add(V(-0.1, 0.4, 0.3)), mm: 85});
  k.focus(() => H(tick()).add(V(0.5, 0.7, -1.6)), 12);
  spawn(function* () {
    yield* waitFor(0.8);
    yield* all(
      world.toMood('dusk', 1.8),
      (function* (): ThreadGenerator {
        const l0 = lights;
        const start = useTime();
        while (useTime() < start + 1.8) {
          lights = l0 + (1 - l0) * smooth(start, start + 1.8, useTime());
          yield;
        }
        lights = 1;
      })(),
    );
  });
  yield* rig.follow(() => H(useTime()), V(2.6, 0.55, -14), 1.6, {lag: 0.5, lookAt: V(-0.1, 0.4, 0.3)});
  yield* all(rig.crane(0.9, 1.0, true), rig.punchIn(0.08, 0.25, true));
  yield* waitFor(0.05);
});
