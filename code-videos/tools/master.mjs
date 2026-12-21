#!/usr/bin/env node
// Master: rendered frames + mix.wav -> the upload file.
//
//   node tools/master.mjs <slug> [--crf 16] [--grain 3] [--fps 30]
//
// Reads  output/<slug>/NNNNNN.(png|jpeg|jpg)   (node tools/render.mjs <slug> --clean)
//        episodes/<slug>/mix.wav               (node tools/mix.mjs <slug>)
// Writes output/<slug>.mp4  H.264 High 4:2:0, CRF 16 (preset slow, tune animation: flat cel
//        colour), BT.709 tags, AAC 320 kb/s 48 kHz, +faststart. The audio is padded with
//        silence to the picture length. A light temporal grain (--grain 0 to disable) dithers
//        the 8-bit gradients in skies so they do not band after YouTube's re-encode.
import {spawnSync} from 'node:child_process';
import {existsSync, readdirSync} from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const slug = args.find(a => !a.startsWith('--'));
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};
if (!slug) {
  console.error('usage: node tools/master.mjs <slug> [--crf 16] [--grain 3] [--fps 30]');
  process.exit(1);
}
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const frames = path.join(root, 'output', slug);
const mix = path.join(root, 'episodes', slug, 'mix.wav');
const out = path.join(root, 'output', `${slug}.mp4`);
if (!existsSync(frames)) {
  console.error(`master: no frames in ${frames} (run: node tools/render.mjs ${slug} --clean)`);
  process.exit(1);
}
const files = readdirSync(frames).filter(f => /^\d{6}\.(png|jpe?g)$/.test(f)).sort();
if (!files.length) {
  console.error(`master: ${frames} has no NNNNNN.png/jpeg frames`);
  process.exit(1);
}
const ext = path.extname(files[0]);
const fps = Number(opt('fps', 30));
const crf = String(opt('crf', 16));
const grain = Number(opt('grain', 3));
const vf = [grain > 0 ? `noise=alls=${grain}:allf=t` : null, 'format=yuv420p'].filter(Boolean).join(',');
const hasMix = existsSync(mix);
const ff = [
  '-v', 'error', '-y',
  '-framerate', String(fps), '-start_number', String(Number(files[0].slice(0, 6))), '-i', path.join(frames, `%06d${ext}`),
  ...(hasMix ? ['-i', mix] : []),
  '-map', '0:v', ...(hasMix ? ['-map', '1:a', '-af', 'apad', '-shortest'] : []),
  '-vf', vf,
  '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', crf, '-profile:v', 'high', '-pix_fmt', 'yuv420p',
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
  ...(hasMix ? ['-c:a', 'aac', '-b:a', '320k', '-ar', '48000'] : []),
  '-movflags', '+faststart',
  out,
];
const t0 = Date.now();
const r = spawnSync('ffmpeg', ff, {stdio: 'inherit'});
if (r.status !== 0) {
  console.error('master: ffmpeg failed');
  process.exit(1);
}
const probe = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration,size,bit_rate', '-of', 'default=nw=1', out], {encoding: 'utf8'}).stdout.trim().replace(/\n/g, '  ');
console.log(`master: ${files.length} frames${hasMix ? ' + mix.wav' : ' (no mix.wav: silent)'} -> ${out}  (${probe})  in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (!hasMix) console.log('master: warning, no audio track');
