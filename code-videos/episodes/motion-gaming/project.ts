// Project entrypoint for motion-gaming (16:9 long-form, 1920x1080).
import {makeProject} from '@motion-canvas/core';
import {loadFonts} from '@kit/fonts';
import {loadModels} from '@kit/world/models';
import audio from './mix.wav';
import main from './main?scene';

await Promise.all([
  loadFonts(),
  loadModels([
    'prop-wiimote',
    'prop-console-wii',
    'prop-console-ps3',
    'prop-console-360',
    'prop-gamecube',
    'prop-gamepad',
    'prop-balance-board',
    'prop-kinect',
    'prop-move-wand',
    'prop-wiiu-pad',
    'prop-switch',
    'prop-vr-ctrl',
    'prop-tv-flat',
    'prop-shark',
    'car-sedan',
    'car-hatch',
    'car-suv',
  ]),
]);

export default makeProject({name: 'motion-gaming', scenes: [main], audio});
