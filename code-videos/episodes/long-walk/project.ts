import {makeProject} from '@motion-canvas/core';
import {loadFonts} from '@kit/fonts';
import {loadModels} from '@kit/world/models';
import main from './main?scene';
import audio from './mix.wav';

// Episode project: preview with `npm start` (pick "long-walk"), render with
// `node tools/render.mjs long-walk --clean`, then `node tools/master.mjs long-walk`.
await Promise.all([
  loadFonts(),
  loadModels(['plane-airliner', 'bag-case', 'bag-roller', 'bag-duffel', 'bag-softcase', 'veh-tug', 'veh-cart', 'car-hatch', 'car-sedan', 'car-suv']),
]);

export default makeProject({
  name: 'long-walk',
  scenes: [main],
  audio,
});
