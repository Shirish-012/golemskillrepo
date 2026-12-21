import {defineConfig} from 'vite';
import {fileURLToPath} from 'node:url';
import motionCanvas from '@motion-canvas/vite-plugin';
import ffmpeg from '@motion-canvas/ffmpeg';

export default defineConfig({
  resolve: {
    alias: {'@kit': fileURLToPath(new URL('./src/kit', import.meta.url))},
  },
  plugins: [
    motionCanvas({
      // src/project.ts: the original code-video sample. src/lab.ts: kit test bench.
      // episodes/<slug>/project.ts: one project per video (golden-hour skill).
      project: ['./src/project.ts', './src/lab.ts', './src/courtlab.ts', './src/trainlab.ts', './src/boatlab.ts', './src/airlab.ts', './episodes/*/project.ts'],
    }),
    ffmpeg(),
  ],
});
