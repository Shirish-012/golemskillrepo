import {makeProject} from '@motion-canvas/core';
import {loadFonts} from './kit/fonts';
import {loadModels} from './kit/world/models';
import lookdev from '../episodes/slow-train/lookdev?scene';

// Look-dev bench for the slow-train line, carriage and cast (not a deliverable):
// `node tools/render.mjs trainlab --clean --expect <frames>`.
await Promise.all([loadFonts(), loadModels(['train-power', 'train-coach', 'prop-seat', 'prop-table', 'prop-router', 'prop-phone', 'prop-laptop', 'prop-wineglass', 'prop-bottle'])]);

export default makeProject({
  name: 'trainlab',
  scenes: [lookdev],
});
