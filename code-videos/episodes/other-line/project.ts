import {makeProject} from '@motion-canvas/core';
import {loadFonts} from '@kit/fonts';
import {loadModels} from '@kit/world/models';
import main from './main?scene';
import audio from './mix.wav';

// Episode project: preview with `npm start` (pick "other-line"), render with
// `node tools/render.mjs other-line --clean`, then `node tools/master.mjs other-line`.
await Promise.all([loadFonts(), loadModels(['car-hatch', 'car-sedan', 'car-suv'])]);

export default makeProject({
  // explicit name: the output folder (output/other-line) and the editor title; without it
  // every episode would be called "project" and render into the same folder
  name: 'other-line',
  scenes: [main],
  audio,
});
