import {makeProject} from '@motion-canvas/core';
import {loadFonts} from '@kit/fonts';
import {loadModels} from '@kit/world/models';
import main from './main?scene';
import audio from './mix.wav';

// The demo story re-cut for 16:9 (format "long" in script.json; the .meta size is 1920x1080).
await Promise.all([loadFonts(), loadModels(['car-hatch', 'car-sedan', 'car-suv'])]);

export default makeProject({
  // explicit name: output folder + editor title
  name: 'other-line-wide',
  scenes: [main],
  audio,
});
