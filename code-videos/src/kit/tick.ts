// A signal that changes every frame. Anything that draws from non-signal state (the three.js
// camera, projected 3D points) reads `tick()` so Motion Canvas never serves a stale cache.
// setupShort() sets it on the first frame and runs the ticker; other scenes must do the same.
import {ThreadGenerator, createSignal, useTime} from '@motion-canvas/core';

export const tick = createSignal(0);

export function* ticker(): ThreadGenerator {
  while (true) {
    tick(useTime());
    yield;
  }
}
