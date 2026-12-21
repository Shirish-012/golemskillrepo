// Look-dev bench for slow-train (not part of the episode): one held setup per look question.
// Render: node tools/render.mjs trainlab --clean --expect <6 x setups - 1>
import {makeScene2D} from '@motion-canvas/2d';
import {waitFor} from '@motion-canvas/core';
import * as THREE from 'three';
import {setupShort} from '@kit/video';
import {pickStyle} from '@kit/theme';
import {LINE, WHEAT, buildLine, buildTrain} from './line';
import {buildCabin} from './cabin';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export default makeScene2D(function* (view) {
  const style = {...pickStyle('slow-train', {biome: 'wheat', sunAzim: 14, accent: '#7CF0A6'}), biome: WHEAT};
  const k = setupShort(view, {style, world: {mood: 'golden'}});
  const {world, rig} = k;
  buildLine(world, style.biome);
  const train = buildTrain(world, {coaches: 6});
  const cab = buildCabin(world, style.accent);
  k.onFrame(t => cab.update(t));
  k.start({captions: false, drift: 0});
  const hold = (frames = 6) => waitFor(frames / 30);
  const shot = (pos: THREE.Vector3Like, target: THREE.Vector3Like, mm: number, bokeh = 4) => {
    rig.set({pos, target, mm});
    k.focus(() => target, bokeh);
  };
  const outside = () => {
    cab.group.visible = false;
    train.group.visible = true;
    world.shadowFocus = null;
  };
  const inside = (z: number, tunnel: boolean) => {
    cab.group.visible = true;
    train.group.visible = false;
    cab.drive(z, 0, 0);
    world.shadowFocus = V(LINE.tracks[1], 0, z);
    if (tunnel) {
      world.mood('night');
      world.sun.intensity = 0;
      cab.setLamps(1);
    } else {
      world.mood('golden');
      cab.setLamps(0);
    }
  };

  // 1. hook: the nose bursting out of the portal (35 mm, low, right of the line)
  outside();
  train.place(LINE.portalZ + 5);
  shot(V(5.0, 1.0, LINE.portalZ + 38), V(1.4, 3.6, LINE.portalZ), 24, 3);
  yield* hold();
  // 2. aerial down the line toward the sun, the hill and the portal
  train.place(20);
  shot(V(-16, 46, 150), V(3, 0, -160), 35, 0);
  yield* hold();
  // 3. front chase: just ahead of the nose, looking back along the train
  train.place(200);
  shot(V(6.2, 1.9, 214), V(2.3, 2.3, 196), 35, 3);
  yield* hold();
  // 4. inside, golden: across the table onto the hero at the window
  inside(300, false);
  shot(cab.w(V(1.05, 1.02, 0.8)), cab.w(V(1.28, 0.95, -0.62)), 35, 5);
  yield* hold();
  // 5. inside the bore: same angle, lamps on, dead phones
  inside(-500, true);
  shot(cab.w(V(1.05, 1.02, 0.8)), cab.w(V(1.28, 0.95, -0.62)), 35, 5);
  yield* hold();
  // 6. the aisle, wide, from the front of the saloon
  shot(cab.w(V(0.05, 1.8, 7.4)), cab.w(V(0.15, 0.85, -2.5)), 24, 2);
  yield* hold();
});
