import {makeProject} from '@motion-canvas/core';
import {loadFonts} from './kit/fonts';
import {loadModels} from './kit/world/models';
import lookdev from '../episodes/molten-crown/lookdev?scene';

// Look-dev bench for the molten-crown set and cast (not a deliverable):
// `node tools/render.mjs courtlab --clean --expect <frames>`.
await Promise.all([loadFonts(), loadModels(['prop-crown', 'prop-bucket', 'prop-throne', 'prop-skillet'])]);

export default makeProject({
  name: 'courtlab',
  scenes: [lookdev],
});
