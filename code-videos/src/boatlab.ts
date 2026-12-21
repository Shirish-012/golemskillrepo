import {makeProject} from '@motion-canvas/core';
import {loadFonts} from './kit/fonts';
import {loadModels} from './kit/world/models';
import lookdev from '../episodes/straw-boats/lookdev?scene';

// Look-dev bench for straw-boats (not a deliverable): `node tools/render.mjs boatlab --clean --expect <frames>`.
await Promise.all([loadFonts(), loadModels(['boat-straw', 'prop-strawman', 'prop-arrow'])]);

export default makeProject({
  name: 'boatlab',
  scenes: [lookdev],
});
