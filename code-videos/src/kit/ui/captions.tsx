// Captions: bold white words with a dark ink outline, 1-3 words at a time, synced to the voice.
// The key word of a line (marked *like this* in script.json) takes the episode accent colour,
// sits a touch larger and pops in with a small overshoot. No boxes, no tape: the words sit
// straight on the picture like anime title cards, with a hard offset shadow for separation.
import {Node, Txt} from '@motion-canvas/2d';
import {ThreadGenerator, all, easeInCubic, easeOutBack, easeOutCubic, useTime, waitFor} from '@motion-canvas/core';
import {FONTS, Style} from '../theme';
import {Word} from '../timeline';

const measureCtx = document.createElement('canvas').getContext('2d')!;

/** Width in px of `text` in a font (fonts must be loaded first: see fonts.ts). */
export function measure(text: string, size: number, weight = 800, family: string = FONTS.caption, spacing = 0) {
  measureCtx.font = `${weight} ${size}px "${family}"`;
  (measureCtx as any).letterSpacing = `${spacing}px`;
  return measureCtx.measureText(text).width;
}

export interface Chunk {
  words: Word[];
  start: number;
  end: number;
  key: boolean;
}

/** Group words into readable 1-3 word chunks. Key words always stand alone or lead a chunk. */
export function chunkWords(words: Word[], maxChars = 16, maxWords = 3): Chunk[] {
  const chunks: Chunk[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (!cur.length) return;
    chunks.push({words: cur, start: cur[0].start, end: cur[cur.length - 1].end, key: cur.some(w => w.key)});
    cur = [];
  };
  for (const w of words) {
    if (w.key) {
      flush();
      cur.push(w);
      if (/[.,!?;:]$/.test(w.w)) flush();
      continue;
    }
    const next = [...cur, w].map(x => x.w).join(' ');
    if (cur.length >= maxWords || next.length > maxChars) flush();
    cur.push(w);
    if (/[.,!?;:]$/.test(w.w)) flush();
  }
  flush();
  return chunks;
}

export interface CaptionOptions {
  style: Style;
  size?: number;
  /** Key word scale relative to the rest. */
  keyScale?: number;
  fill?: string;
  ink?: string;
  /** Outline width in px (the stroke is centred, so half shows outside the glyph). */
  line?: number;
  /** 'as-is' keeps the script's casing. */
  case?: 'as-is' | 'lower' | 'upper';
  maxChars?: number;
  maxWords?: number;
  /** Hide when the pause to the next chunk is longer than this (s). */
  gapHide?: number;
  /** Show each chunk this much before its first word (s). */
  lead?: number;
  /** Max line width before the chunk is scaled down to fit (px). */
  maxWidth?: number;
}

const clean = (w: string) => w.replace(/[*]/g, '').replace(/[.,;:]+$/, '');

/** Build one chunk: a centred row of word nodes. */
export function captionChunk(c: Chunk, o: CaptionOptions) {
  const size = o.size ?? 92;
  const ks = o.keyScale ?? 1.14;
  const ink = o.ink ?? '#17121F';
  const line = o.line ?? size * 0.2;
  const tf = (s: string) => (o.case === 'lower' ? s.toLowerCase() : o.case === 'upper' ? s.toUpperCase() : s);
  const words = c.words.map(w => ({text: tf(clean(w.w)), key: !!w.key}));
  const space = size * 0.26;
  const widths = words.map(w => measure(w.text, size * (w.key ? ks : 1), 800) + line * 0.5);
  const total = widths.reduce((a, b) => a + b, 0) + space * (words.length - 1);
  const fit = Math.min(1, (o.maxWidth ?? 940) / total);
  const root = new Node({scale: fit});
  let x = -total / 2;
  const nodes: Txt[] = [];
  words.forEach((w, i) => {
    const t = new Txt({
      text: w.text,
      x: x + widths[i] / 2,
      fontFamily: FONTS.caption,
      fontWeight: 800,
      fontSize: size * (w.key ? ks : 1),
      fill: w.key ? o.style.accent : o.fill ?? '#FFFFFF',
      stroke: ink,
      lineWidth: line,
      lineJoin: 'round',
      strokeFirst: true,
      shadowColor: 'rgba(12,8,22,0.55)',
      shadowOffset: [0, size * 0.07],
      shadowBlur: 0,
      rotation: w.key ? -2.5 : 0,
    });
    root.add(t);
    nodes.push(t);
    x += widths[i] + space;
  });
  return {
    node: root,
    *in(): ThreadGenerator {
      // Visible from its first frame: the pop is the scale. An opacity ramp here left two
      // blank frames at every chunk swap (the tween's first frame lands a frame late).
      root.opacity(1).scale(fit * 0.84).y(size * 0.12);
      const keys = nodes.filter((_, i) => words[i].key);
      keys.forEach(k => k.scale(1.3));
      yield* all(
        root.scale(fit, 0.16, easeOutBack),
        root.y(0, 0.16, easeOutCubic),
        ...keys.map(k => k.scale(1, 0.26, easeOutBack)),
      );
    },
    *out(): ThreadGenerator {
      yield* all(root.opacity(0, 0.1, easeInCubic), root.scale(fit * 0.94, 0.1, easeInCubic));
    },
  };
}

/**
 * Caption track: a background task that shows each chunk in sync with the voice.
 * `yield captions(layer, tl.words, {style})` where layer is a Node placed at the caption line.
 */
export function* captions(layer: Node, words: Word[], o: CaptionOptions): ThreadGenerator {
  const chunks = chunkWords(words, o.maxChars ?? 16, o.maxWords ?? 3);
  const lead = o.lead ?? 0.04;
  const gapHide = o.gapHide ?? 0.65;
  const t0 = useTime();
  const until = function* (t: number): ThreadGenerator {
    const d = t - (useTime() - t0);
    if (d > 0) yield* waitFor(d);
  };
  let shown: ReturnType<typeof captionChunk> | null = null;
  for (let i = 0; i < chunks.length; i++) {
    const c = chunks[i];
    const next = chunks[i + 1];
    yield* until(c.start - lead);
    shown?.node.remove();
    const cc = captionChunk(c, o);
    layer.add(cc.node);
    shown = cc;
    yield* cc.in();
    const longGap = !next || next.start - c.end > gapHide;
    yield* until(longGap ? c.end + 0.3 : next.start - lead);
    if (longGap) {
      yield* cc.out();
      cc.node.remove();
      shown = null;
    }
  }
  shown?.node.remove();
}
