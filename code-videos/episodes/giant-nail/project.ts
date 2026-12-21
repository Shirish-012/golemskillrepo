import {makeProject} from '@motion-canvas/core';
import {loadFonts} from '@kit/fonts';
import {loadModels} from '@kit/world/models';
import main from './main?scene';
import audio from './mix.wav';

// Episode project: render with `node tools/render.mjs giant-nail --clean --port 9410`,
// then `node tools/master.mjs giant-nail` and `node tools/qa.mjs giant-nail`.
await Promise.all([
  loadFonts(),
  loadModels([
    'prop-giant-nail',
    'prop-scale',
    'prop-press',
    'prop-stamp',
    'prop-hammer',
    'car-sedan',
    'car-suv',
  ]),
]);

export default makeProject({
  name: 'giant-nail',
  scenes: [main],
  audio,
});
