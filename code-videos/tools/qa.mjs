#!/usr/bin/env node
// QA: checks a mastered episode before upload. Exit code 1 if anything fails.
//
//   node tools/qa.mjs <slug>
//
// Checks output/<slug>.mp4 against episodes/<slug>/timeline.json:
//   format     the episode's format (script.json "format": short 1080x1920, long 1920x1080), ~30 fps,
//              H.264 + AAC
//   duration   picture covers the narration (+0.1..1.5 s tail), audio and video agree
//   black      no black stretch >= 0.1 s (blackdetect)
//   frozen     no frozen stretch >= 0.8 s (freezedetect; the world always moves)
//   start      frame 0 continues into frame 1 (a step there means something started a frame late)
//   loudness   integrated -14 LUFS +-1, true peak <= -1.0 dBTP (ebur128)
// and writes output/<slug>-qa.jpg: a 4x4 contact sheet (one frame every duration/16 s) for
// the visual pass (captions above the bottom UI zone, subject above the caption line).
import {spawnSync} from 'node:child_process';
import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';

const slug = process.argv[2];
if (!slug) {
  console.error('usage: node tools/qa.mjs <slug>');
  process.exit(1);
}
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const mp4 = path.join(root, 'output', `${slug}.mp4`);
const tlPath = path.join(root, 'episodes', slug, 'timeline.json');
const scriptPath = path.join(root, 'episodes', slug, 'script.json');
const format = existsSync(scriptPath) ? JSON.parse(readFileSync(scriptPath, 'utf8')).format ?? 'short' : 'short';
const SIZES = {short: [1080, 1920], long: [1920, 1080]};
if (!SIZES[format]) {
  console.error(`qa: unknown format '${format}' in ${scriptPath} (short | long)`);
  process.exit(1);
}
const [ew, eh] = SIZES[format];
if (!existsSync(mp4)) {
  console.error(`qa: ${mp4} missing (run: node tools/master.mjs ${slug})`);
  process.exit(1);
}
const run = (cmd, a) => spawnSync(cmd, a, {encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
const results = [];
const check = (name, ok, detail) => {
  results.push({name, ok, detail});
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name.padEnd(9)} ${detail}`);
};

// format + durations
const probe = JSON.parse(run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', mp4]).stdout);
const v = probe.streams.find(s => s.codec_type === 'video');
const a = probe.streams.find(s => s.codec_type === 'audio');
const [fn, fd] = v.r_frame_rate.split('/').map(Number);
const fps = fn / fd;
check('format', v.width === ew && v.height === eh && Math.abs(fps - 30) < 0.5 && v.codec_name === 'h264' && a?.codec_name === 'aac', `${format} ${v.width}x${v.height} ${fps.toFixed(2)} fps ${v.codec_name}${a ? ` + ${a.codec_name} ${a.sample_rate} Hz` : ' + NO AUDIO'}`);
const vd = Number(v.duration ?? probe.format.duration);
const ad = Number(a?.duration ?? 0);
const narr = existsSync(tlPath) ? JSON.parse(readFileSync(tlPath, 'utf8')).duration : null;
const tail = narr == null ? 0.5 : vd - narr;
check('duration', tail >= 0.1 && tail <= 1.5 && Math.abs(vd - ad) < 0.1, `video ${vd.toFixed(2)} s, audio ${ad.toFixed(2)} s${narr == null ? '' : `, narration ${narr.toFixed(2)} s (tail ${tail.toFixed(2)} s)`}`);

// black + frozen stretches (one decode pass)
const det = run('ffmpeg', ['-v', 'info', '-i', mp4, '-vf', 'blackdetect=d=0.1:pix_th=0.06,freezedetect=n=0.0015:d=0.8', '-an', '-f', 'null', '-']).stderr;
const blacks = [...det.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map(m => `${m[1]}-${m[2]}`);
check('black', blacks.length === 0, blacks.length ? `black at ${blacks.join(', ')} s` : 'none');
const freezes = [...det.matchAll(/freeze_start: ([\d.]+)/g)].map(m => Number(m[1]).toFixed(2));
check('frozen', freezes.length === 0, freezes.length ? `frozen from ${freezes.join(', ')} s` : 'none');

// first frame: frame 0 must flow into frame 1 like any later pair. Spawned threads start a frame
// late, so state set only by them (clock, drift, UI) can make frame 0 a one-frame pop.
{
  const W = 108, H = 192, N = 7, S = W * H;
  const raw = spawnSync('ffmpeg', ['-v', 'error', '-i', mp4, '-frames:v', String(N), '-vf', `scale=${W}:${H}`, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], {maxBuffer: 1 << 26}).stdout;
  const d = [];
  for (let i = 0; i + 1 < N && (i + 2) * S <= raw.length; i++) {
    let sum = 0;
    for (let k = 0; k < S; k++) sum += Math.abs(raw[i * S + k] - raw[(i + 1) * S + k]);
    d.push(sum / S);
  }
  const later = d.slice(1).sort((x, y) => x - y);
  const typical = later[Math.floor(later.length / 2)] ?? 0;
  const limit = Math.max(1.2, 2.5 * typical);
  check('start', d.length > 1 && d[0] <= limit, `frame 0->1 change ${d[0]?.toFixed(2)} (typical ${typical.toFixed(2)}, limit ${limit.toFixed(2)})`);
}

// loudness
const lo = run('ffmpeg', ['-v', 'info', '-i', mp4, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr;
const summary = lo.slice(lo.lastIndexOf('Summary:'));
const I = Number(summary.match(/I:\s+(-?[\d.]+) LUFS/)?.[1]);
const TP = Number(summary.match(/Peak:\s+(-?[\d.]+) dBFS/)?.[1]);
check('loudness', Math.abs(I + 14) <= 1 && TP <= -1.0, `integrated ${I} LUFS (target -14 +-1), true peak ${TP} dBTP (max -1.0)`);

// contact sheet
const sheet = path.join(root, 'output', `${slug}-qa.jpg`);
const step = Math.max(1, Math.floor((vd * fps) / 16));
run('ffmpeg', ['-v', 'error', '-y', '-i', mp4, '-vf', `select='not(mod(n\\,${step}))',scale=${ew / 4}:-1,tile=4x4`, '-frames:v', '1', '-update', '1', sheet]);
console.log(`      sheet     ${existsSync(sheet) ? sheet : '(failed)'}`);

const failed = results.filter(r => !r.ok).length;
console.log(failed ? `qa: ${failed} check(s) failed` : 'qa: all checks passed');
process.exit(failed ? 1 : 0);
