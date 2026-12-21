import {makeProject} from '@motion-canvas/core';
import {loadFonts} from './kit/fonts';
import {loadModels} from './kit/world/models';
import lookdev from './scenes/lookdev?scene';

// Kit test bench (not a deliverable): `node tools/render.mjs lab --clean`.
await Promise.all([loadFonts(), loadModels(['car-hatch', 'car-sedan', 'car-suv'])]);

export default makeProject({
  scenes: [lookdev],
});
