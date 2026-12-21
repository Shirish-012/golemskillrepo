#!/usr/bin/env node
// Sound mix: voice + SFX at their cue times + a music bed that ducks under the voice,
// mastered to -14 LUFS integrated / -1.5 dBTP (two-pass loudnorm). 48 kHz stereo.
//
//   node tools/mix.mjs <slug> [--music <id|none>] [--music-gain -26]
//
// Reads  episodes/<slug>/{script.json,timeline.json,voice.wav}, assets/sfx, assets/music
// Writes episodes/<slug>/mix.wav  (what the editor previews and the master muxes)
import {spawnSync} from 'node:child_process';
import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const slug = args.find(a => !a.startsWith('--'));
const opt = (n, d) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : d;
};
if (!slug) {
  console.error('usage: node tools/mix.mjs <slug> [--music <id|none>] [--music-gain -26]');
  process.exit(1);
}
const EP = path.join(ROOT, 'episodes', slug);
const script = JSON.parse(readFileSync(path.join(EP, 'script.json'), 'utf8'));
const tl = JSON.parse(readFileSync(path.join(EP, 'timeline.json'), 'utf8'));
const musicId = opt('music', script.music?.track ?? 'none');
const musicGain = Number(opt('music-gain', script.music?.gain ?? -26));
const dur = tl.duration;

const inputs = ['-i', path.join(EP, 'voice.wav')];
const parts = [];
const mixIn = ['[v]'];
parts.push('[0:a]aresample=48000,highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:attack=5:release=90:makeup=2,asplit=2[v][vkey]');

let idx = 1;
for (const c of tl.sfx ?? []) {
  const f = path.join(ROOT, 'assets', 'sfx', `${c.id}.wav`);
  if (!existsSync(f)) {
    console.warn(`mix: missing sfx ${c.id}.wav (skipped)`);
    continue;
  }
  inputs.push('-i', f);
  const ms = Math.max(0, Math.round(c.t * 1000));
  parts.push(`[${idx}:a]aresample=48000,aformat=channel_layouts=mono,adelay=${ms}:all=1,volume=${c.gain ?? -8}dB[s${idx}]`);
  mixIn.push(`[s${idx}]`);
  idx++;
}

// Optional multi-cue score: "music": {"cues": [{"at": beat|line|line.end|seconds, "offset"?: s,
// "track": "<id>|none", "gain"?: dB, "fade"?: s}, ...]} for long-form episodes with silence drops
// and act changes. Falls back to the classic single-track or "next" crossfade when omitted.
const musicFile = id => {
  const f = path.join(ROOT, 'assets', 'music', `${id}.m4a`);
  if (!existsSync(f)) throw new Error(`mix: music ${id}.m4a not found in assets/music`);
  return f;
};
const resolveAt = (at, offset = 0) => {
  let base;
  if (typeof at === 'number') base = at;
  else if (tl.beats && at in tl.beats) base = tl.beats[at];
  else {
    const [id, edge] = String(at).split('.');
    const l = (tl.lines ?? []).find(x => x.id === id);
    if (l) base = edge === 'end' ? l.end : l.start;
  }
  if (typeof base !== 'number') throw new Error(`mix: music cue "${at}" is not a beat or line in timeline.json`);
  return Math.max(0, Math.min(dur, base + offset));
};
const cues = args.indexOf('--music') < 0 && Array.isArray(script.music?.cues) && script.music.cues.length ? script.music.cues : null;
const next = !cues && musicId !== 'none' && args.indexOf('--music') < 0 ? script.music?.next : undefined;
if (cues) {
  const sorted = cues
    .map(c => ({t: resolveAt(c.at, c.offset ?? 0), track: c.track ?? 'none', gain: c.gain ?? musicGain, fade: c.fade ?? 0.8}))
    .sort((a, b) => a.t - b.t);
  const segs = [];
  for (let i = 0; i < sorted.length; i++) {
    const cur = sorted[i];
    if (cur.track === 'none') continue;
    const nxt = sorted[i + 1];
    const t0 = cur.t;
    const tEnd = nxt ? nxt.t : dur;
    if (tEnd - t0 < 0.08) continue;
    const fin = Math.min(cur.fade, (tEnd - t0) * 0.45);
    const isHardOut = nxt && nxt.track === 'none';
    const fout = nxt ? Math.min(nxt.fade, isHardOut ? 0.08 : 1.4, (tEnd - t0) * 0.45) : Math.min(1.6, (tEnd - t0) * 0.45);
    const tailPad = nxt && !isHardOut ? fout * 0.5 : 0;
    const segDur = Math.min(dur - t0, tEnd - t0 + tailPad);
    const foStart = Math.max(0, segDur - fout);
    inputs.push('-stream_loop', '-1', '-i', musicFile(cur.track));
    const ms = Math.round(t0 * 1000);
    const label = `mc${i}`;
    parts.push(
      `[${idx}:a]aresample=48000,aformat=channel_layouts=mono,atrim=0:${segDur.toFixed(3)},asetpts=N/SR/TB,` +
        `afade=t=in:d=${fin.toFixed(3)},afade=t=out:st=${foStart.toFixed(3)}:d=${fout.toFixed(3)},` +
        `volume=${cur.gain}dB,adelay=${ms}:all=1[${label}]`,
    );
    segs.push(`[${label}]`);
    idx++;
  }
  if (segs.length) {
    if (segs.length === 1) parts.push(`${segs[0]}anull[mraw]`);
    else parts.push(`${segs.join('')}amix=inputs=${segs.length}:normalize=0:duration=longest[mraw]`);
    parts.push('[mraw][vkey]sidechaincompress=threshold=0.02:ratio=5:attack=15:release=320:makeup=1[m]');
    mixIn.push('[m]');
  } else {
    parts.push('[vkey]anullsink');
  }
} else if (musicId !== 'none') {
  inputs.push('-stream_loop', '-1', '-i', musicFile(musicId));
  const fadeOut = Math.max(0, dur - 1.2).toFixed(2);
  if (next) {
    const at = typeof next.at === 'number' ? next.at : tl.beats?.[next.at];
    if (typeof at !== 'number') throw new Error(`mix: music.next.at "${next.at}" is not a beat or line in timeline.json`);
    const xf = next.fade ?? 1.2;
    const x0 = Math.max(0, at - xf / 2);
    parts.push(
      `[${idx}:a]aresample=48000,aformat=channel_layouts=mono,atrim=0:${(x0 + xf).toFixed(3)},asetpts=N/SR/TB,` +
        `afade=t=in:d=0.4,afade=t=out:st=${x0.toFixed(3)}:d=${xf},volume=${musicGain}dB[ma]`,
    );
    idx++;
    inputs.push('-stream_loop', '-1', '-i', musicFile(next.track));
    const ms = Math.round(x0 * 1000);
    parts.push(
      `[${idx}:a]aresample=48000,aformat=channel_layouts=mono,atrim=0:${Math.max(0.1, dur - x0).toFixed(3)},asetpts=N/SR/TB,` +
        `afade=t=in:d=${xf},adelay=${ms}:all=1,afade=t=out:st=${fadeOut}:d=1.2,volume=${next.gain ?? musicGain}dB[mb]`,
    );
    parts.push('[ma][mb]amix=inputs=2:normalize=0:duration=longest[mraw]');
  } else {
    parts.push(
      `[${idx}:a]aresample=48000,aformat=channel_layouts=mono,atrim=0:${dur.toFixed(3)},asetpts=N/SR/TB,` +
        `afade=t=in:d=0.4,afade=t=out:st=${fadeOut}:d=1.2,volume=${musicGain}dB[mraw]`,
    );
  }
  parts.push('[mraw][vkey]sidechaincompress=threshold=0.02:ratio=5:attack=15:release=320:makeup=1[m]');
  mixIn.push('[m]');
  idx++;
} else {
  parts.push('[vkey]anullsink');
}
parts.push(`${mixIn.join('')}amix=inputs=${mixIn.length}:normalize=0:duration=first,aformat=channel_layouts=stereo[pre]`);

const ff = (extra, outArgs) =>
  spawnSync('ffmpeg', ['-hide_banner', '-y', ...inputs, '-filter_complex', parts.join(";") + extra, ...outArgs], {
    encoding: 'utf8',
    maxBuffer: 64 << 20,
  });

// pass 1: measure loudness of the pre-mix (loudnorm prints JSON on stderr)
const p1 = ff(';[pre]loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json[out]', ['-map', '[out]', '-f', 'null', '-']);
const m = (p1.stderr ?? '').match(/\{[^{}]*"input_i"[^{}]*\}/);
if (p1.status !== 0 || !m) {
  console.error((p1.stderr ?? '').slice(-3000));
  throw new Error('mix: loudness measurement failed');
}
const j = JSON.parse(m[0]);

// pass 2: render with the measured values (linear gain, true-peak safe)
const ln =
  `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}` +
  `:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`;
const out = path.join(EP, 'mix.wav');
const p2 = ff(`;[pre]${ln},aresample=48000[out]`, ['-map', '[out]', '-c:a', 'pcm_s16le', '-ar', '48000', out]);
if (p2.status !== 0) {
  console.error((p2.stderr ?? '').slice(-3000));
  process.exit(1);
}
console.log(`mix: ${(tl.sfx ?? []).length} sfx, music ${musicId} @ ${musicGain} dB -> episodes/${slug}/mix.wav (pre-mix ${j.input_i} LUFS -> -14)`);
