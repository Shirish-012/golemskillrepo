import {makeProject} from '@motion-canvas/core';
import {loadFonts} from './kit/fonts';
import {loadModels} from './kit/world/models';
import lookdev from '../episodes/long-walk/lookdev?scene';

// Look-dev bench for long-walk (not a deliverable): `node tools/render.mjs airlab --clean --expect <frames>`.
await Promise.all([loadFonts(), loadModels(['plane-airliner', 'bag-case', 'bag-roller', 'bag-duffel', 'bag-softcase', 'veh-tug', 'veh-cart'])]);

export default makeProject({
  name: 'airlab',
  scenes: [lookdev],
});
