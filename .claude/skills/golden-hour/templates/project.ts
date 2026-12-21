import {makeProject} from '@motion-canvas/core';
import {loadFonts} from '@kit/fonts';
import {loadModels} from '@kit/world/models';
import main from './main?scene';
import audio from './mix.wav';

// Preview: `npm start` (pick SLUG). Render: `node tools/render.mjs SLUG --clean` (writes this
// project's .meta at the size of script.json's "format" on the first render).
// Master: `node tools/master.mjs SLUG`. QA: `node tools/qa.mjs SLUG`.
await Promise.all([loadFonts(), loadModels(['car-hatch', 'car-sedan', 'car-suv'])]);

export default makeProject({
  // the output folder (output/SLUG) and editor title come from this name
  name: 'SLUG',
  scenes: [main],
  audio,
});
