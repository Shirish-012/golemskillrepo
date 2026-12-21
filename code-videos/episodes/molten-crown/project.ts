import {makeProject} from '@motion-canvas/core';
import {loadFonts} from '@kit/fonts';
import {loadModels} from '@kit/world/models';
import main from './main?scene';
import audio from './mix.wav';

// Episode project: preview with `npm start` (pick "molten-crown"), render with
// `node tools/render.mjs molten-crown --clean`, then `node tools/master.mjs molten-crown`.
await Promise.all([loadFonts(), loadModels(['prop-crown', 'prop-bucket', 'prop-throne', 'prop-skillet'])]);

export default makeProject({
  name: 'molten-crown',
  scenes: [main],
  audio,
});
