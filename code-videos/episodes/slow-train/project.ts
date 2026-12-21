import {makeProject} from '@motion-canvas/core';
import {loadFonts} from '@kit/fonts';
import {loadModels} from '@kit/world/models';
import main from './main?scene';
import audio from './mix.wav';

// Episode project: preview with `npm start` (pick "slow-train"), render with
// `node tools/render.mjs slow-train --clean`, then `node tools/master.mjs slow-train`.
await Promise.all([
  loadFonts(),
  loadModels(['train-power', 'train-coach', 'prop-seat', 'prop-table', 'prop-router', 'prop-phone', 'prop-laptop', 'prop-wineglass', 'prop-bottle']),
]);

export default makeProject({
  name: 'slow-train',
  scenes: [main],
  audio,
});
