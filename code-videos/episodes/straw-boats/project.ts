import {makeProject} from '@motion-canvas/core';
import {loadFonts} from '@kit/fonts';
import {loadModels} from '@kit/world/models';
import main from './main?scene';
import audio from './mix.wav';

// Episode project: preview with `npm start` (pick "straw-boats"), render with
// `node tools/render.mjs straw-boats --clean`, then `node tools/master.mjs straw-boats`.
await Promise.all([loadFonts(), loadModels(['boat-straw', 'prop-strawman', 'prop-arrow'])]);

export default makeProject({
  name: 'straw-boats',
  scenes: [main],
  audio,
});
