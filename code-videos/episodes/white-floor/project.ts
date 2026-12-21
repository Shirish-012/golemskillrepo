import {makeProject} from '@motion-canvas/core';
import {loadFonts} from '@kit/fonts';
import {loadModels} from '@kit/world/models';
import main from './main?scene';
import audio from './mix.wav';

// Episode project: render with `node tools/render.mjs white-floor --clean --port 9410`,
// then `node tools/master.mjs white-floor` and `node tools/qa.mjs white-floor`.
await Promise.all([
  loadFonts(),
  loadModels([
    'bike-road',
    'prop-helmet',
    'prop-pillow',
    'veh-truck',
    'car-hatch',
    'car-sedan',
    'car-suv',
    'bag-roller',
    'bag-duffel',
    'prop-bottle',
  ]),
]);

export default makeProject({
  name: 'white-floor',
  scenes: [main],
  audio,
});
