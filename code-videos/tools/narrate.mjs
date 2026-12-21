#!/usr/bin/env node
// Narration: script.json -> voice.wav + timeline.json (the single source of truth for timing).
// Offline Kokoro (kokoro-js) from the local Video Studio model folder; nothing is downloaded.
//
//   node tools/narrate.mjs <slug> [--voice af_heart] [--speed 1.0]
//
// Reads  episodes/<slug>/script.json
// Writes episodes/<slug>/voice.wav       24 kHz mono, 16-bit
//        episodes/<slug>/timeline.json   lines, words (start/end s), beats, sfx cues, duration
//
// Script text markup:
//   *word*        key word (accent colour in captions, can drive punch-ins)
//   [name]word    a named beat at the start of `word` (use in scenes: tl.t('name'))
//   word{say}     caption shows `word`, the voice says `say` (respell names Kokoro gets wrong:
//                 Leidenfrost{Lidenfrost} -> "LIE-den-frost"; check with the phonemizer first)
// Kokoro gives no word timings, so they are estimated per line: silences inside the line
// anchor phrase boundaries (commas, full stops), and each phrase's voiced time is shared out
// by syllable weight. Typical error is under 0.1 s, fine for 1-3 word captions.
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const slug = args.find(a => !a.startsWith('--'));
const opt = (n, d) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : d;
};
if (!slug) {
  console.error('usage: node tools/narrate.mjs <slug> [--voice af_heart] [--speed 1]');
  process.exit(1);
}
const EP = path.join(ROOT, 'episodes', slug);
const script = JSON.parse(readFileSync(path.join(EP, 'script.json'), 'utf8'));
const VOICE = opt('voice', script.voice ?? 'af_heart');
const SPEED = Number(opt('speed', script.speed ?? 1));
const KDIR =
  process.env.KOKORO_DIR ?? path.join(process.env.HOME, 'Library/Application Support/VideoStudio/models/kokoro');
// Engine: local Kokoro (default) or Google Gemini TTS ("tts": {"engine": "gemini", "voice", "style",
// "model"} in script.json; key in ~/.config/gemini/api_key or GEMINI_API_KEY). Gemini reads the
// display words (Kokoro {say} respellings are skipped), each line is checked by transcribing it
// back and retaken if a word is missing, and takes are cached in episodes/<slug>/.tts-cache.
const TTS = script.tts ?? {engine: 'kokoro'};
const GEMINI = TTS.engine === 'gemini';
if (!GEMINI && !existsSync(path.join(KDIR, 'node_modules', 'kokoro-js'))) {
  console.error(`narrate: kokoro-js not found in ${KDIR} (set KOKORO_DIR)`);
  process.exit(1);
}

// ---------- text parsing ----------
function parseLine(text) {
  // tokens separated by spaces; strip markup but remember it
  const words = [];
  let pendingBeat = null;
  for (const raw of text.split(/\s+/).filter(Boolean)) {
    let t = raw;
    const beats = [];
    t = t.replace(/\[([\w-]+)\]/g, (_, n) => (beats.push(n), ''));
    if (!t) {
      pendingBeat = beats.at(-1) ?? pendingBeat;
      continue;
    }
    let say;
    t = t.replace(/\{([^}]*)\}/g, (_, s) => ((say = s), ''));
    const key = /\*/.test(t);
    t = t.replace(/\*/g, '');
    // a respelling replaces the word's letters but keeps its punctuation ("Leidenfrost," too)
    if (say !== undefined) say = t.replace(/[\p{L}\p{N}'-]+/u, say);
    words.push({w: t, key, beat: beats.at(-1) ?? pendingBeat ?? undefined, ...(say ? {say} : {})});
    pendingBeat = null;
  }
  const spoken = words.map(w => w.say ?? w.w).join(' ');
  return {words, spoken};
}

function syllables(word) {
  const w = word.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!w) return 0.3;
  if (/^\d+$/.test(w)) return w.length * 1.6; // digits read as words
  let s = (w.match(/[aeiouy]+/g) ?? []).length;
  if (w.endsWith('e') && !w.endsWith('le') && s > 1) s--;
  return Math.max(1, s);
}
const weight = w => 0.35 + syllables(w.w) + w.w.replace(/[^a-z]/gi, '').length * 0.05;

// ---------- audio helpers ----------
function rmsFrames(x, sr, hop = 0.01) {
  const n = Math.floor(sr * hop);
  const out = [];
  for (let i = 0; i + n <= x.length; i += n) {
    let s = 0;
    for (let k = 0; k < n; k++) s += x[i + k] * x[i + k];
    out.push(Math.sqrt(s / n));
  }
  return out;
}

function trimSilence(x, sr) {
  const fr = rmsFrames(x, sr);
  const peak = Math.max(...fr, 1e-6);
  const th = peak * 0.02; // -34 dB
  let a = fr.findIndex(v => v > th);
  let b = fr.length - 1 - [...fr].reverse().findIndex(v => v > th);
  if (a < 0) return x;
  a = Math.max(0, a - 3);
  b = Math.min(fr.length, b + 6);
  return x.slice(Math.floor(a * sr * 0.01), Math.floor(b * sr * 0.01));
}

function pausesIn(x, sr) {
  const fr = rmsFrames(x, sr);
  const peak = Math.max(...fr, 1e-6);
  const th = peak * 0.035;
  const out = [];
  let s = -1;
  for (let i = 0; i < fr.length; i++) {
    if (fr[i] < th) {
      if (s < 0) s = i;
    } else if (s >= 0) {
      if (i - s >= 8 && s > 5) out.push({start: s * 0.01, end: i * 0.01});
      s = -1;
    }
  }
  return out;
}

function wavBytes(samples, sr) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + samples.length * 2, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  return buf;
}

// ---------- timing estimation ----------
function timeWords(words, x, sr) {
  const dur = x.length / sr;
  // phrase boundaries after words ending in punctuation
  const bounds = [];
  words.forEach((w, i) => {
    if (i < words.length - 1 && /[,.;:!?—-]$/.test(w.w)) bounds.push(i);
  });
  const pauses = pausesIn(x, sr)
    .sort((a, b) => b.end - b.start - (a.end - a.start))
    .slice(0, bounds.length)
    .sort((a, b) => a.start - b.start);
  // phrases = [startWord, endWord, t0, t1]
  const phrases = [];
  let w0 = 0;
  let t0 = 0;
  const used = Math.min(bounds.length, pauses.length);
  // when pauses < bounds, keep the bounds whose cumulative weight best matches each pause
  let chosen = bounds;
  if (pauses.length < bounds.length) {
    const tot = words.reduce((s, w) => s + weight(w), 0);
    const cum = [];
    let c = 0;
    for (const w of words) cum.push((c += weight(w)));
    chosen = pauses.map(p => {
      const frac = p.start / dur;
      return bounds.reduce((best, b) => (Math.abs(cum[b] / tot - frac) < Math.abs(cum[best] / tot - frac) ? b : best), bounds[0]);
    });
  }
  for (let k = 0; k < used; k++) {
    phrases.push([w0, chosen[k], t0, pauses[k].start]);
    w0 = chosen[k] + 1;
    t0 = pauses[k].end;
  }
  phrases.push([w0, words.length - 1, t0, dur]);
  const out = [];
  for (const [a, b, s, e] of phrases) {
    const ws = words.slice(a, b + 1);
    const tot = ws.reduce((acc, w) => acc + weight(w), 0) || 1;
    let t = s;
    for (const w of ws) {
      const d = ((e - s) * weight(w)) / tot;
      out.push({...w, start: t, end: t + d});
      t += d;
    }
  }
  return out;
}

// ---------- main ----------
let tts = null;
if (!GEMINI) {
  const req = createRequire(path.join(KDIR, 'package.json'));
  const T = await import(pathToFileURL(req.resolve('@huggingface/transformers')).href);
  const env = T.env ?? T.default.env;
  env.cacheDir = path.join(KDIR, 'hf-cache');
  env.allowRemoteModels = false;
  const K = await import(pathToFileURL(req.resolve('kokoro-js')).href);
  const KokoroTTS = K.KokoroTTS ?? K.default.KokoroTTS;
  const t0 = Date.now();
  tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', {dtype: 'q8', device: 'cpu'});
  console.log(`narrate: model ready in ${((Date.now() - t0) / 1000).toFixed(1)} s (voice ${VOICE}, speed ${SPEED})`);
} else {
  console.log(`narrate: Gemini ${TTS.model ?? 'gemini-3.8-flash-tts'}, voice ${TTS.voice ?? 'Charon'}`);
}

// ---------- Gemini TTS ----------
const GKEY = () =>
  process.env.GEMINI_API_KEY ?? readFileSync(path.join(process.env.HOME, '.config/gemini/api_key'), 'utf8').trim();
const GAPI = 'https://generativelanguage.googleapis.com/v1beta';
/** fetch with a timeout; network failures come back as a fake 599 so callers retry */
async function tfetch(url, opts, ms = 45000) {
  try {
    return await fetch(url, {...opts, signal: AbortSignal.timeout(ms)});
  } catch (e) {
    return {ok: false, status: 599, text: async () => String(e?.cause?.code ?? e?.name ?? e)};
  }
}
async function gcall(url, body) {
  for (let a = 0; a < 9; a++) {
    const r = await tfetch(url, {method: 'POST', headers: {'x-goog-api-key': GKEY(), 'Content-Type': 'application/json'}, body: JSON.stringify(body)});
    if (r.ok) return r.json();
    const msg = (await r.text()).slice(0, 300);
    if ([429, 500, 502, 503, 504, 599].includes(r.status)) {
      const wait = Math.min(90, 6 * 2 ** a);
      console.log(`    (${r.status}, retry in ${wait} s)`);
      await new Promise(res => setTimeout(res, wait * 1000));
      continue;
    }
    throw new Error(`gemini ${r.status}: ${msg}`);
  }
  throw new Error('gemini: retries exhausted');
}
function wavToFloat(buf) {
  // 16-bit PCM WAV (Gemini returns 24 kHz mono)
  let o = 12;
  let sr = 24000, ch = 1, data = null;
  while (o + 8 <= buf.length) {
    const id = buf.toString('ascii', o, o + 4);
    const n = buf.readUInt32LE(o + 4);
    if (id === 'fmt ') { ch = buf.readUInt16LE(o + 10); sr = buf.readUInt32LE(o + 12); }
    if (id === 'data') { data = buf.subarray(o + 8, Math.min(buf.length, o + 8 + n)); break; }
    o += 8 + n + (n % 2);
  }
  if (!data) throw new Error('gemini: no data chunk');
  const f = new Float32Array(Math.floor(data.length / 2 / ch));
  for (let i = 0; i < f.length; i++) f[i] = data.readInt16LE(i * 2 * ch) / 32768;
  return {x: f, sr};
}
// Spell digits as words so "40", "1%", "100th" and "2008" match the script's "forty", "one percent"...
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = ' ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const spell = n => n < 20 ? ONES[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '')
  : n < 1000 ? ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + spell(n % 100) : '')
  : n < 1e6 ? spell(Math.floor(n / 1000)) + ' thousand' + (n % 1000 ? ' ' + spell(n % 1000) : '')
  : spell(Math.floor(n / 1e6)) + ' million' + (n % 1e6 ? ' ' + spell(n % 1e6) : '');
const ORD = {one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth'};
const words = t => t.toLowerCase().replace(/[’']/g, "'").replace(/,(?=\d{3})/g, '').replace(/%/g, ' percent').replace(/'ve\b/g, ' have').replace(/'re\b/g, ' are').replace(/'ll\b/g, ' will')
  .replace(/\b(1[1-9]|20)(\d\d)\b(?!\s*(?:st|nd|rd|th|percent|%))/g, (m, a, b) =>
    // years are spoken in pairs: 1975 -> nineteen seventy five, 2008 -> two thousand eight, 2012 -> twenty twelve
    ' ' + (a === '20' && +b < 10 ? 'two thousand' + (+b ? ' ' + spell(+b) : '') : spell(+a) + ' ' + (+b === 0 ? 'hundred' : +b < 10 ? 'oh ' + spell(+b) : spell(+b))) + ' ')
  .replace(/\d+(st|nd|rd|th)?/g, (m, suf) => {
    const w = spell(parseInt(m, 10));
    if (!suf) return ' ' + w + ' ';
    const parts = w.split(' '), last = parts.pop();
    return ' ' + [...parts, ORD[last] ?? (last.endsWith('y') ? last.slice(0, -1) + 'ieth' : last + 'th')].join(' ') + ' ';
  });
const norm = t => words(t).replace(/[^a-z' ]+/g, ' ')
  .replace(/\ba (hundred|thousand|million)\b/g, 'one $1').replace(/\b(hundred|thousand) and\b/g, '$1')
  .replace(/\btwo thousand (ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)\b/g, 'twenty $1')
  .split(/\s+/).filter(Boolean);
const NUM = {};
async function transcribe(buf) {
  // a busy model answers 503: try the next one rather than wait
  const models = TTS.checkModels ?? ['gemini-3.5-flash', 'gemini-2.5-flash', 'gemini-3.8-flash', 'gemini-flash-latest'];
  for (let round = 0; round < 3; round++) {
    for (const m of models) {
      const r = await tfetch(`${GAPI}/models/${m}:generateContent`, {
        method: 'POST', headers: {'x-goog-api-key': GKEY(), 'Content-Type': 'application/json'},
        body: JSON.stringify({contents: [{parts: [{inlineData: {mimeType: 'audio/wav', data: buf.toString('base64')}},
          {text: 'Transcribe this audio exactly, word for word, spelling numbers as words. Output only the transcript.'}]}]}),
      }, 30000);
      if (r.ok) {
        const d = await r.json();
        return d.candidates?.[0]?.content?.parts?.map(p => p.text ?? '').join(' ') ?? '';
      }
    }
    await new Promise(res => setTimeout(res, 10000));
  }
  console.log('    (check skipped: transcription models busy)');
  return null;
}
function sameWords(want, got) {
  const a = norm(want), b = norm(got);
  // every expected word must be heard in order (names may be spelled differently: allow 1 miss per 8 words)
  let j = 0, miss = 0;
  for (const w of a) {
    const k = b.indexOf(w, j);
    if (k >= 0 && k - j <= 2) j = k + 1; else miss++;
  }
  return {ok: miss <= Math.floor(a.length / 8) && b.length <= a.length + 4, miss};
}
async function geminiLine(text, line) {
  const voice = line.voice ?? TTS.voice ?? 'Charon';
  const style = line.style ?? TTS.style ?? 'warm, curious documentary narrator, speaking briskly';
  const model = TTS.model ?? 'gemini-3.8-flash-tts';
  const cacheDir = path.join(EP, '.tts-cache');
  mkdirSync(cacheDir, {recursive: true});
  const key = createHash('sha1').update(JSON.stringify({text, voice, style, model, take: line.take ?? 0})).digest('hex').slice(0, 16);
  const file = path.join(cacheDir, `${line.id}-${key}.wav`);
  if (existsSync(file)) return wavToFloat(readFileSync(file));
  let best = null;
  for (let take = 0; take < 4; take++) {
    const d = await gcall(`${GAPI}/interactions`, {
      model, input: [{type: 'text', text, annotations: [{type: 'speech_metadata', style}]}],
      response_format: {type: 'audio'}, generation_config: {speech_config: [{voice}]},
    });
    const c = d.steps.flatMap(s => s.content ?? []).find(c => c.data);
    const buf = Buffer.from(c.data, 'base64');
    const heard = await transcribe(buf);
    if (heard === null) { best = {buf, miss: 0, heard: '(unchecked)'}; break; }
    const chk = sameWords(text, heard);
    if (!best || chk.miss < best.miss) best = {buf, miss: chk.miss, heard};
    if (chk.ok) break;
    console.log(`    retake ${line.id}: heard "${heard.trim()}"`);
  }
  if (best.miss > 0) console.log(`    note ${line.id}: best take heard "${best.heard.trim()}"`);
  writeFileSync(file, best.buf);
  return wavToFloat(best.buf);
}

// Whole-script take: the free tier allows ~10 speech requests a day per model, so each episode is
// voiced in ONE request (lines joined by long pauses), then split back into lines: a text model
// listens and reports each line's start/end, and every cut snaps to the silence it falls in.
// The same reply carries what it heard per line, which is checked against the script.
async function geminiScript(texts) {
  const voice = TTS.voice ?? 'Charon';
  const style = TTS.style ?? 'warm, curious documentary narrator, speaking briskly';
  const model = TTS.model ?? 'gemini-3.8-flash-tts';
  const SEP = '\n\n<long pause> <long pause>\n\n';
  const cacheDir = path.join(EP, '.tts-cache');
  mkdirSync(cacheDir, {recursive: true});
  for (let take = TTS.take ?? 0; take < (TTS.take ?? 0) + 3; take++) {
    const key = createHash('sha1').update(JSON.stringify({texts, voice, style, model, take, src: TTS.source ? createHash('sha1').update(readFileSync(path.join(EP, TTS.source))).digest('hex') : null})).digest('hex').slice(0, 16);
    const file = path.join(cacheDir, `script-${key}.wav`);
    let buf;
    if (TTS.source) {
      // a take made by hand in AI Studio (Speech playground) and downloaded into the episode folder
      const src = path.join(EP, TTS.source);
      if (!existsSync(src)) throw new Error(`narrate: tts.source ${src} not found`);
      const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', src, '-ar', '24000', '-ac', '1', '-c:a', 'pcm_s16le', file]);
      if (r.status !== 0) throw new Error('narrate: could not read tts.source ' + r.stderr);
      buf = readFileSync(file);
    } else if (existsSync(file)) buf = readFileSync(file);
    else {
      const d = await gcall(`${GAPI}/interactions`, {
        model, input: [{type: 'text', text: texts.join(SEP), annotations: [{type: 'speech_metadata', style}]}],
        response_format: {type: 'audio'}, generation_config: {speech_config: [{voice}]},
      });
      const c = d.steps.flatMap(s => s.content ?? []).find(c => c.data);
      buf = Buffer.from(c.data, 'base64');
      writeFileSync(file, buf);
    }
    if ((TTS.tempo ?? 1) !== 1) {
      // gentle time-stretch (pitch kept) when the voice runs slower than the edit needs
      const tmp = path.join(cacheDir, `tempo-${key}-${TTS.tempo}.wav`);
      if (!existsSync(tmp)) {
        const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', file, '-af', `atempo=${TTS.tempo}`, '-ar', '24000', '-ac', '1', '-c:a', 'pcm_s16le', tmp]);
        if (r.status !== 0) throw new Error('narrate: ffmpeg atempo failed ' + r.stderr);
      }
      buf = readFileSync(tmp);
    }
    const {x, sr} = wavToFloat(buf);
    const res = await splitTake(buf, x, sr, texts);
    if (res.ok) return {segs: res.segs, sr};
    console.log(`    take ${take} rejected: ${res.why}`);
    if (TTS.source) throw new Error(`narrate: the AI Studio take ${TTS.source} doesn't match the script (${res.why}); make a new take`);
  }
  throw new Error('narrate: no clean take after 3 tries (see notes above)');
}

async function alignLines(buf, texts) {
  const prompt = 'This audio is a narrator reading these numbered lines in order:\n' +
    texts.map((t, i) => `${i + 1}. ${t}`).join('\n') +
    '\nFor each line give the time in seconds (2 decimals) where its first word starts and its last word ends, ' +
    'and write exactly what the narrator said for that line. Reply only with JSON: ' +
    '[{"line":1,"start":0.0,"end":0.0,"heard":"..."}, ...]';
  const models = TTS.alignModels ?? ['gemini-3.8-flash', 'gemini-flash-latest', 'gemini-3.5-flash'];
  for (let round = 0; round < 3; round++) {
    for (const m of models) {
      const r = await tfetch(`${GAPI}/models/${m}:generateContent`, {
        method: 'POST', headers: {'x-goog-api-key': GKEY(), 'Content-Type': 'application/json'},
        body: JSON.stringify({contents: [{parts: [{inlineData: {mimeType: 'audio/wav', data: buf.toString('base64')}}, {text: prompt}]}],
          generationConfig: {responseMimeType: 'application/json', temperature: 0}}),
      }, 150000);
      if (!r.ok) continue;
      try {
        const d = await r.json();
        const a = JSON.parse(d.candidates[0].content.parts.map(p => p.text ?? '').join(''));
        if (Array.isArray(a) && a.length === texts.length) return a;
      } catch {}
    }
    await new Promise(res => setTimeout(res, 15000));
  }
  return null;
}

async function transcribeParts(buf, n) {
  const prompt = `This audio holds ${n} spoken clips separated by ${n - 1} beep tones. Only the beeps separate clips; pauses inside a clip do not. Transcribe each clip exactly as spoken, ` +
    `in order, one array entry per clip, spelling numbers as words. Reply only with a JSON array of ${n} strings.`;
  for (let round = 0; round < 3; round++) {
    for (const m of TTS.alignModels ?? ['gemini-3.8-flash', 'gemini-flash-latest', 'gemini-3.5-flash']) {
      const r = await tfetch(`${GAPI}/models/${m}:generateContent`, {
        method: 'POST', headers: {'x-goog-api-key': GKEY(), 'Content-Type': 'application/json'},
        body: JSON.stringify({contents: [{parts: [{inlineData: {mimeType: 'audio/wav', data: buf.toString('base64')}}, {text: prompt}]}],
          generationConfig: {responseMimeType: 'application/json', temperature: 0}}),
      }, 150000);
      if (!r.ok) continue;
      try {
        const d = await r.json();
        const a = JSON.parse(d.candidates[0].content.parts.map(p => p.text ?? '').join(''));
        if (Array.isArray(a) && a.length === n) return a.map(String);
      } catch {}
    }
    await new Promise(res => setTimeout(res, 15000));
  }
  return null;
}

// Most reliable split: cut the take at EVERY pause into short clips, have the clips transcribed once
// (joined by beeps), then give each script line the run of clips whose words match it. The cuts come
// from the transcript itself, so no timing guess is trusted. Offline (API quota spent), the clip file
// is written to .tts-cache/clips-<hash>.wav; transcribe it in AI Studio and save the JSON array of
// clip texts as clips-<hash>.json next to it.
function wordDist(a, b) {
  const d = Array.from({length: a.length + 1}, (_, i) => [i, ...new Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
async function splitByClips(buf, x, sr, sil, texts) {
  const dur = x.length / sr;
  const cuts0 = sil.filter(q => q.a > 0.15 && q.b < dur - 0.15 && q.b - q.a >= 0.2).map(q => (q.a + q.b) / 2);
  if (cuts0.length < texts.length - 1) return null;
  const edges = [0, ...cuts0.map(c => Math.round(c * sr)), x.length];
  const clips = edges.slice(0, -1).map((e, i) => x.slice(e, edges[i + 1]));
  const gap = new Float32Array(Math.round(0.5 * sr));
  const beep = Float32Array.from({length: Math.round(0.35 * sr)}, (_, k) => 0.3 * Math.sin(2 * Math.PI * 1000 * k / sr));
  const tag = createHash('sha1').update(buf).digest('hex').slice(0, 16);
  // Long takes are sent in batches of at most 40 clips (one file each: clips-<hash>[-pN].wav/.json).
  const BATCH = 40, nb = Math.ceil(clips.length / BATCH);
  let heard = [];
  const missing = [];
  for (let bi = 0; bi < nb; bi++) {
    const part = clips.slice(bi * BATCH, (bi + 1) * BATCH);
    const pieces = part.flatMap((g, i) => i < part.length - 1 ? [g, gap, beep, gap] : [g, gap]);
    const spaced = new Float32Array(pieces.reduce((n, g) => n + g.length, 0));
    pieces.reduce((o, g) => (spaced.set(g, o), o + g.length), 0);
    const cw = path.join(EP, '.tts-cache', `clips-${tag}${nb > 1 ? '-p' + (bi + 1) : ''}.wav`), cj = cw.replace(/\.wav$/, '.json');
    writeFileSync(cw, wavBytes(spaced, sr));
    let h = existsSync(cj) ? JSON.parse(readFileSync(cj, 'utf8')) : null;
    if (!h && !process.env.NARRATE_OFFLINE) h = await transcribeParts(wavBytes(spaced, sr), part.length);
    if (!h) { missing.push(`${path.relative(EP, cw)} (${part.length} clips, ${part.length - 1} beeps) -> ${path.relative(EP, cj)}`); continue; }
    if (h.length !== part.length) return {ok: false, why: `${path.relative(EP, cj)} has ${h.length} entries for ${part.length} clips`};
    writeFileSync(cj, JSON.stringify(h));
    heard = heard.concat(h);
  }
  if (missing.length) {
    if (process.env.NARRATE_OFFLINE) return {ok: false, why: 'transcribe ' + missing.join('; ')};
    return null;
  }
  if (heard.length !== clips.length) return {ok: false, why: `clip transcript has ${heard.length} entries for ${clips.length} clips`};
  const cwds = heard.map(h => norm(String(h)));
  const lw = texts.map(t => norm(t));
  const L = texts.length, C = clips.length;
  // F[i][j]: best total mismatch for lines 0..i-1 using clips 0..j-1
  const F = Array.from({length: L + 1}, () => new Array(C + 1).fill(Infinity)), B = Array.from({length: L + 1}, () => new Array(C + 1).fill(-1));
  // A clip that belongs to no line (the voice sometimes ad-libs whole sentences) can be skipped
  // between lines at 0.9 per word: cheaper than counting it as wrong words, dearer than dropping
  // a real line's words. Skipped clips are cut out of the voice and reported.
  const skipCost = j => 0.9 * Math.max(1, cwds[j].length);
  F[0][0] = 0;
  for (let j = 1; j <= C; j++) { F[0][j] = F[0][j - 1] + skipCost(j - 1); B[0][j] = -2; }
  for (let i = 1; i <= L; i++) for (let j = i; j <= C; j++) {
    for (let k = i - 1; k < j; k++) {
      if (F[i - 1][k] === Infinity) continue;
      const c = F[i - 1][k] + wordDist(lw[i - 1], cwds.slice(k, j).flat());
      if (c < F[i][j]) { F[i][j] = c; B[i][j] = k; }
    }
    if (F[i][j - 1] + skipCost(j - 1) < F[i][j]) { F[i][j] = F[i][j - 1] + skipCost(j - 1); B[i][j] = -2; }
  }
  const groups = [], skipped = [];
  for (let i = L, j = C; j > 0 || i > 0;) {
    if (B[i][j] === -2) { skipped.unshift(j - 1); j--; continue; }
    if (i === 0) break;
    const k = B[i][j]; groups.unshift([k, j]); j = k; i--;
  }
  if (skipped.length) console.log(`    NOTE: ${skipped.length} clip(s) match no script line and were cut out: ` + skipped.map(c => `"${heard[c]}"`).join(' / '));
  const bad = groups.map(([k, j], i) => [i, wordDist(lw[i], cwds.slice(k, j).flat()), heard.slice(k, j).join(' ')])
    .filter(([i, d]) => d > Math.max(1, Math.floor(lw[i].length / 8)));
  if (process.env.NARRATE_DEBUG) groups.forEach(([k, j], i) => console.log(`    line ${i + 1} <- clips ${k + 1}-${j}: ${heard.slice(k, j).join(' | ')}`));
  if (bad.length) return {ok: false, why: bad.map(([i, d, h]) => `line ${i + 1} best match "${h}" (${d} words off)`).join('; ')};
  const segs = groups.map(([k, j]) => x.slice(edges[k], edges[j]));
  console.log(`    split: ${C} clips matched to ${L} lines by their words`);
  return {ok: true, segs};
}

async function splitTake(buf, x, sr, texts) {
  const fr = rmsFrames(x, sr);
  const peak = Math.max(...fr, 1e-6);
  const sil = [];
  let s0 = -1;
  for (let i = 0; i <= fr.length; i++) {
    const quiet = i < fr.length && fr[i] < peak * 0.03;
    if (quiet && s0 < 0) s0 = i;
    if (!quiet && s0 >= 0) { if (i - s0 >= 8) sil.push({a: s0 * 0.01, b: i * 0.01}); s0 = -1; }
  }
  const byClips = await splitByClips(buf, x, sr, sil, texts);
  if (byClips) return byClips;
  // The text model's line timings are cached per take, since the free API quota is small.
  const alFile = path.join(EP, '.tts-cache', `align-${createHash('sha1').update(buf).digest('hex').slice(0, 16)}.json`);
  let al = existsSync(alFile) ? JSON.parse(readFileSync(alFile, 'utf8')) : process.env.NARRATE_OFFLINE ? null : await alignLines(buf, texts);
  if (al) writeFileSync(alFile, JSON.stringify(al));
  else if (process.env.NARRATE_OFFLINE) console.log('    (no line timings from Google: splitting by pauses and syllables only; the clip check decides)');
  else return {ok: false, why: 'alignment models unavailable'};
  // Candidate pauses -> choose texts.length-1 of them in order (dynamic programming). Each line end
  // has two estimates: the text model's timing, and the line's share of syllables over the take.
  // A pause close to either estimate is cheap; longer pauses are preferred.
  const syl = t => t.toLowerCase().split(/\s+/).reduce((n, w) => n + Math.max(1, (w.match(/[aeiouy]+/g) ?? []).length), 0);
  const sy = texts.map(syl), tot = sy.reduce((a, b) => a + b, 0);
  const t0 = sil.length && sil[0].a < 0.05 ? sil[0].b : 0, t1 = sil.length && sil.at(-1).b > x.length / sr - 0.05 ? sil.at(-1).a : x.length / sr;
  let acc = 0;
  const est = texts.slice(0, -1).map((_, i) => {
    acc += sy[i];
    const prop = t0 + (t1 - t0) * acc / tot;
    return {prop, model: al ? (al[i].end + al[i + 1].start) / 2 : prop};
  });
  // Model timings run early or late by a steady amount: shift them by the median distance from each
  // next-line start to its nearest pause.
  if (al) {
    const pm = sil.map(q => (q.a + q.b) / 2);
    const offs = est.map((_, i) => { const t = al[i + 1].start; const n = pm.reduce((b, m) => Math.abs(m - t) < Math.abs(b - t) ? m : b, Infinity); return n - t; }).sort((a, b) => a - b);
    const off = offs[Math.floor(offs.length / 2)] ?? 0;
    est.forEach((e, i) => { e.model = al[i + 1].start + off; });
  }
  const cand = sil.filter(q => q.a > t0 + 0.2 && q.b < t1 - 0.2).map(q => ({...q, mid: (q.a + q.b) / 2, len: q.b - q.a}));
  const cost = (q, e) => Math.abs(q.mid - e.model) + 0.3 * Math.abs(q.mid - e.prop) - 0.8 * Math.min(q.len, 0.8);
  const K = est.length, M = cand.length;
  if (M < K) return {ok: false, why: `only ${M} pauses for ${K} line breaks`};
  const D = Array.from({length: K}, () => new Array(M).fill(Infinity)), P = Array.from({length: K}, () => new Array(M).fill(-1));
  for (let j = 0; j < M; j++) D[0][j] = cost(cand[j], est[0]);
  for (let i = 1; i < K; i++) {
    let best = Infinity, bi = -1;
    for (let j = i; j < M; j++) {
      if (D[i - 1][j - 1] < best) { best = D[i - 1][j - 1]; bi = j - 1; }
      D[i][j] = best + cost(cand[j], est[i]); P[i][j] = bi;
    }
  }
  let j = D[K - 1].indexOf(Math.min(...D[K - 1]));
  const cuts = new Array(K);
  for (let i = K - 1; i >= 0; i--) { cuts[i] = cand[j].mid; j = P[i][j]; }
  // sanity: every line's pace (syllables per second) within 0.6-1.6x of the take's median
  const edges0 = [t0, ...cuts, t1];
  if (process.env.NARRATE_DEBUG) texts.forEach((t, i) => console.log(`    ${edges0[i].toFixed(2)}-${edges0[i + 1].toFixed(2)} model ${al ? al[i].start + '-' + al[i].end : '?'} ${t}`));
  // internal sentence ends and ellipses earn a dramatic pause (up to 0.7 s each) before judging pace
  const brk = texts.map(t => (t.replace(/[.?!…]+\s*$/, '').match(/[.?!…]+(?=\s)|\.\.\./g) ?? []).length);
  const rate = sy.map((n, i) => {
    const d = Math.max(0.2, edges0[i + 1] - edges0[i]);
    const r = n / d, r2 = n / Math.max(0.2, d - 0.7 * brk[i]);
    return Math.abs(Math.log(r)) < Math.abs(Math.log(r2)) ? r : r2;  // the reading closest to normal
  });
  const med = [...rate].sort((a, b) => a - b)[Math.floor(rate.length / 2)];
  const far = i => [i > 0 ? Math.abs(cuts[i - 1] - est[i - 1].model) : 0, i < K ? Math.abs(cuts[i] - est[i].model) : 0].some(d => d > 0.5);
  const odd = rate.map((r, i) => [r / med, i]).filter(([q, i]) => (q < 0.6 || q > 1.6) && far(i));
  if (odd.length) console.log('    note: ' + odd.map(([q, i]) => `line ${i + 1} pace x${q.toFixed(2)} (bad cut?)`).join('; '));
  const bad = [];
  if (al) texts.forEach((t, i) => {
    const chk = sameWords(t, al[i].heard ?? '');
    if (!chk.ok) bad.push(`line ${i + 1} heard "${al[i].heard}"`);
  });
  if (bad.length) return {ok: false, why: bad.join('; ')};
  // Plans to try, best first: the K longest pauses (pause tags make every line break the longest
  // gap), then the estimate-based choice. Each must pass the beep check below.
  const longest = [...cand].sort((p, q) => q.len - p.len).slice(0, K).map(q => q.mid).sort((p, q) => p - q);
  // hybrid: long pauses first, guided only loosely by each line's share of syllables
  const cost2 = (q, e) => -2 * Math.min(q.len, 1.2) + 0.25 * Math.abs(q.mid - e.prop);
  const D2 = Array.from({length: K}, () => new Array(M).fill(Infinity)), P2 = Array.from({length: K}, () => new Array(M).fill(-1));
  for (let j = 0; j < M; j++) D2[0][j] = cost2(cand[j], est[0]);
  for (let i = 1; i < K; i++) {
    let best = Infinity, bi = -1;
    for (let j = i; j < M; j++) {
      if (D2[i - 1][j - 1] < best) { best = D2[i - 1][j - 1]; bi = j - 1; }
      D2[i][j] = best + cost2(cand[j], est[i]); P2[i][j] = bi;
    }
  }
  let j2 = D2[K - 1].indexOf(Math.min(...D2[K - 1]));
  const hybrid = new Array(K);
  for (let i = K - 1; i >= 0; i--) { hybrid[i] = cand[j2].mid; j2 = P2[i][j2]; }
  const plans = [];
  for (const p of [longest, hybrid, cuts]) if (!plans.some(q => q.every((c, i) => Math.abs(c - p[i]) < 0.01))) plans.push(p);
  if (process.env.NARRATE_DEBUG) plans.forEach((p, i) => console.log(`    plan ${i + 1} cuts: ${p.map(c => c.toFixed(2)).join(' ')}`));
  let why = '';
  for (const [pi, plan] of plans.entries()) {
    const edges = [0, ...plan.map(c => Math.round(c * sr)), x.length];
    const segs = edges.slice(0, -1).map((e, i) => x.slice(e, edges[i + 1]));
    // Final check: join the cut lines with beeps and have each clip transcribed. A word that landed
    // on the wrong side of a cut shows up as a mismatch here.
    const gap = new Float32Array(Math.round(0.5 * sr));
    const beep = Float32Array.from({length: Math.round(0.35 * sr)}, (_, k) => 0.3 * Math.sin(2 * Math.PI * 1000 * k / sr));
    const parts = segs.flatMap((g, i) => i < segs.length - 1 ? [g, gap, beep, gap] : [g, gap]);
    const spaced = new Float32Array(parts.reduce((n, g) => n + g.length, 0));
    parts.reduce((o, g) => (spaced.set(g, o), o + g.length), 0);
    // Offline route (API quota spent): the clip file is written next to the takes; transcribe it in
    // AI Studio and save the JSON array of clip texts as check-plan<N>.json beside it.
    const chkWav = path.join(EP, '.tts-cache', `check-plan${pi + 1}.wav`), chkJson = chkWav.replace(/\.wav$/, '.json');
    writeFileSync(chkWav, wavBytes(spaced, sr));
    const heard = existsSync(chkJson) ? JSON.parse(readFileSync(chkJson, 'utf8'))
      : process.env.NARRATE_OFFLINE ? null : await transcribeParts(wavBytes(spaced, sr), texts.length);
    if (!heard && process.env.NARRATE_OFFLINE) { why = `no ${path.relative(EP, chkJson)} yet`; continue; }
    if (!heard) return {ok: false, why: 'line check could not run (Google text models busy); run narrate again later'};
    if (process.env.NARRATE_DEBUG) heard.forEach((h, i) => console.log(`    plan ${pi + 1} seg ${i + 1}: ${h}`));
    const wrong = texts.map((t, i) => [t, heard[i] ?? '', i]).filter(([t, h]) => !sameWords(t, h).ok || !sameWords(h, t).ok);
    if (!wrong.length) { console.log(`    split: plan ${pi + 1}, every line checked`); return {ok: true, segs}; }
    why = wrong.map(([t, h, i]) => `segment ${i + 1} sounds like "${h}"`).join('; ');
  }
  return {ok: false, why};
}

const SR = 24000;
const chunks = [];
const lines = [];
const beats = {};
let cursor = script.lead ?? 0.25; // a breath of room tone before the first word
chunks.push(new Float32Array(Math.round(cursor * SR)));
const SEGS = GEMINI ? await geminiScript(script.lines.map(l => parseLine(l.text).words.map(w => w.w).join(' '))) : null;
for (const [li, line] of script.lines.entries()) {
  const {words, spoken} = parseLine(line.text);
  const voice = line.voice ?? VOICE;
  const speed = line.speed ?? SPEED;
  let x;
  if (GEMINI) {
    if (SEGS.sr !== SR) throw new Error(`gemini returned ${SEGS.sr} Hz`);
    x = trimSilence(SEGS.segs[li], SR);
  } else {
    const audio = await tts.generate(spoken, {voice, speed});
    x = trimSilence(audio.audio, audio.sampling_rate ?? SR);
  }
  const timed = timeWords(words, x, SR).map(w => ({
    w: w.w,
    start: +(cursor + w.start).toFixed(3),
    end: +(cursor + w.end).toFixed(3),
    ...(w.key ? {key: true} : {}),
    ...(w.beat ? {beat: w.beat} : {}),
  }));
  for (const w of timed) if (w.beat) beats[w.beat] = w.start;
  const start = cursor;
  const end = cursor + x.length / SR;
  lines.push({id: line.id, text: line.text.replace(/\[[\w-]+\]/g, ''), start: +start.toFixed(3), end: +end.toFixed(3), words: timed});
  chunks.push(x);
  const gap = line.pause ?? (/[.?!]$/.test(spoken) ? 0.32 : 0.16);
  chunks.push(new Float32Array(Math.round(gap * SR)));
  cursor = end + gap;
  console.log(`  ${line.id.padEnd(10)} ${start.toFixed(2)}-${end.toFixed(2)}  ${spoken}`);
}
const tail = script.tail ?? 0.6;
chunks.push(new Float32Array(Math.round(tail * SR)));
const total = chunks.reduce((s, c) => s + c.length, 0);
const all = new Float32Array(total);
let o = 0;
for (const c of chunks) {
  all.set(c, o);
  o += c.length;
}
// peak-normalise the voice to -3 dBFS (loudness is set at mastering)
let pk = 0;
for (const v of all) pk = Math.max(pk, Math.abs(v));
const g = pk > 0 ? 0.708 / pk : 1;
for (let i = 0; i < all.length; i++) all[i] *= g;

// resolve sfx cues: {at: "beat" | "line" | "line.end" | seconds, id, gain?, offset?}
const resolve = at => {
  if (typeof at === 'number') return at;
  if (at in beats) return beats[at];
  const [id, edge] = at.split('.');
  const l = lines.find(x => x.id === id);
  if (l) return edge === 'end' ? l.end : l.start;
  throw new Error(`narrate: unknown cue time "${at}"`);
};
const sfx = (script.sfx ?? []).map(c => ({...c, t: +(resolve(c.at) + (c.offset ?? 0)).toFixed(3)}));
for (const l of lines) {
  beats[l.id] ??= l.start;
}

mkdirSync(EP, {recursive: true});
writeFileSync(path.join(EP, 'voice.wav'), wavBytes(all, SR));
const timeline = {version: 1, slug, voice: GEMINI ? `gemini:${TTS.voice ?? 'Charon'}` : VOICE, duration: +(total / SR).toFixed(3), lines, beats, sfx};
writeFileSync(path.join(EP, 'timeline.json'), JSON.stringify(timeline, null, 1));
console.log(`narrate: ${lines.length} lines, ${(total / SR).toFixed(2)} s -> episodes/${slug}/voice.wav + timeline.json`);
