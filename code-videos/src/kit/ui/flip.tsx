// Split-flap counter: the GOLDEN HOUR signature for every number that matters
// (days, odds, scores, money, time). Each cell is a real two-leaf flap: the top leaf folds
// down over the hinge, the next character's bottom leaf drops into place. It always rattles
// through the in-between characters, like the real thing.
import {Node, NodeProps, Rect, Txt} from '@motion-canvas/2d';
import {ThreadGenerator, all, easeInQuad, easeOutQuad, tween, waitFor} from '@motion-canvas/core';
import {FONTS, Style, mix} from '../theme';
import {measure} from './captions';

const DIGITS = '0123456789';
const ALPHA = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,:/%$-+!?°£';

export interface FlipBoardProps extends NodeProps {
  style: Style;
  value: string;
  /** Number of cells (pads on the left with spaces / zeros). Default: value length. */
  cells?: number;
  cellWidth?: number;
  cellHeight?: number;
  gap?: number;
  /** Small caps label printed on the housing under the cells. */
  label?: string;
  /** Colour of the label text and the little status lamp. */
  labelColor?: string;
  /** Pad numbers with zeros instead of blanks. */
  zeros?: boolean;
  /** Housing colour (default: deep night ink). */
  housing?: string;
}

class Cell {
  public readonly node: Node;
  private readonly topStatic: Txt;
  private readonly bottomStatic: Txt;
  private readonly topFlapText: Txt;
  private readonly bottomFlapText: Txt;
  private readonly topFlap: Node;
  private readonly bottomFlap: Node;
  private readonly topShade: Rect;
  private readonly bottomShade: Rect;
  public char: string;

  public constructor(char: string, w: number, h: number, card: string, ink: string) {
    this.char = char;
    const r = Math.min(14, w * 0.12);
    const fontSize = h * 0.86;
    const ty = h * 0.035; // optical centring for Barlow digits
    const half = (top: boolean, text: Txt, fill: string) => (
      <Rect y={top ? -h / 4 : h / 4} width={w} height={h / 2} fill={fill} clip radius={top ? [r, r, 0, 0] : [0, 0, r, r]}>
        {text}
      </Rect>
    );
    const mk = (c: string, top: boolean) =>
      (<Txt text={c} y={(top ? h / 4 : -h / 4) + ty} fontFamily={FONTS.tape} fontWeight={800} fontSize={fontSize} fill={ink} />) as Txt;
    const cardTop = card;
    const cardBottom = mix(card, '#000000', 0.12);
    this.topStatic = mk(char, true);
    this.bottomStatic = mk(char, false);
    this.topFlapText = mk(char, true);
    this.bottomFlapText = mk(char, false);
    this.topShade = (<Rect y={-h / 4} width={w} height={h / 2} fill={'#000000'} opacity={0} radius={[r, r, 0, 0]} />) as Rect;
    this.bottomShade = (<Rect y={h / 4} width={w} height={h / 2} fill={'#000000'} opacity={0} radius={[0, 0, r, r]} />) as Rect;
    this.topFlap = (
      <Node>
        {half(true, this.topFlapText, cardTop)}
        {this.topShade}
      </Node>
    ) as Node;
    this.bottomFlap = (
      <Node scale={[1, 0]}>
        {half(false, this.bottomFlapText, cardBottom)}
        {this.bottomShade}
      </Node>
    ) as Node;
    this.node = (
      <Node>
        {half(true, this.topStatic, cardTop)}
        {half(false, this.bottomStatic, cardBottom)}
        {this.topFlap}
        {this.bottomFlap}
        {/* hinge gap + pins */}
        <Rect width={w + 2} height={Math.max(3, h * 0.025)} fill={'rgba(0,0,0,0.55)'} />
        <Rect x={-w / 2 + 3} width={5} height={h * 0.09} radius={2} fill={mix(card, '#ffffff', 0.25)} />
        <Rect x={w / 2 - 3} width={5} height={h * 0.09} radius={2} fill={mix(card, '#ffffff', 0.25)} />
      </Node>
    ) as Node;
  }

  /** One flap step from the current char to `next`. */
  public *step(next: string, duration: number): ThreadGenerator {
    const cur = this.char;
    this.topStatic.text(next);
    this.bottomStatic.text(cur);
    this.topFlapText.text(cur);
    this.bottomFlapText.text(next);
    this.topFlap.scale([1, 1]);
    this.bottomFlap.scale([1, 0]);
    yield* tween(duration * 0.5, v => {
      const t = easeInQuad(v);
      this.topFlap.scale([1, 1 - t]);
      this.topShade.opacity(t * 0.45);
    });
    this.topFlap.scale([1, 0]);
    yield* tween(duration * 0.5, v => {
      const t = easeOutQuad(v);
      this.bottomFlap.scale([1, t]);
      this.bottomShade.opacity((1 - t) * 0.4);
    });
    this.bottomStatic.text(next);
    this.topFlapText.text(next);
    this.topFlap.scale([1, 1]);
    this.topShade.opacity(0);
    this.bottomFlap.scale([1, 0]);
    this.char = next;
  }

  public set(c: string) {
    this.char = c;
    for (const t of [this.topStatic, this.bottomStatic, this.topFlapText, this.bottomFlapText]) t.text(c);
  }
}

export class FlipBoard extends Node {
  private readonly cellList: Cell[] = [];
  private labelNode: Txt | null = null;
  private readonly n: number;
  private readonly zeros: boolean;
  public value: string;

  public constructor(props: FlipBoardProps) {
    super(props);
    const s = props.style;
    const n = props.cells ?? props.value.length;
    const w = props.cellWidth ?? 120;
    const h = props.cellHeight ?? 168;
    const gap = props.gap ?? 12;
    this.n = n;
    this.zeros = !!props.zeros;
    this.value = this.pad(props.value);
    const night = props.housing ?? '#1C1A2A';
    const housing = mix(night, '#000000', 0.35);
    const card = mix(night, '#000000', 0.1);
    const ink = '#F7F1E4';
    const pad = 22;
    const labelText = props.label?.toUpperCase() ?? '';
    const labelW = labelText ? measure(labelText, 34, 700, FONTS.tape, 5) + 110 : 0;
    const W = Math.max(n * w + (n - 1) * gap + pad * 2, labelW);
    const labelH = props.label ? 58 : 0;
    const H = h + pad * 2 + labelH;
    this.add(
      <Rect
        width={W}
        height={H}
        y={labelH / 2}
        radius={26}
        fill={housing}
        shadowColor={'rgba(10,6,20,0.38)'}
        shadowBlur={40}
        shadowOffset={[0, 18]}
      />,
    );
    // housing bevel highlight
    this.add(<Rect width={W - 8} height={H - 8} y={labelH / 2} radius={22} stroke={'rgba(255,255,255,0.09)'} lineWidth={3} />);
    const x0 = -(n * w + (n - 1) * gap) / 2 + w / 2;
    for (let i = 0; i < n; i++) {
      const c = new Cell(this.value[i], w, h, card, ink);
      c.node.x(x0 + i * (w + gap));
      this.add(c.node);
      this.cellList.push(c);
    }
    if (props.label) {
      const lc = props.labelColor ?? s.accent;
      this.add(
        <Txt
          ref={(t: Txt) => (this.labelNode = t)}
          y={h / 2 + pad + labelH / 2 - 4}
          text={labelText}
          fontFamily={FONTS.tape}
          fontWeight={700}
          fontSize={34}
          letterSpacing={5}
          fill={mix(ink, housing, 0.25)}
        />,
      );
      // status lamp
      this.add(<Rect x={-W / 2 + 30} y={h / 2 + pad + labelH / 2 - 4} width={14} height={14} radius={7} fill={lc} />);
    }
  }

  private pad(v: string) {
    const s = v.toUpperCase();
    if (s.length >= this.n) return s.slice(-this.n);
    return (this.zeros ? '0' : ' ').repeat(this.n - s.length) + s;
  }

  public set(value: string) {
    this.value = this.pad(value);
    this.cellList.forEach((c, i) => c.set(this.value[i]));
  }

  /**
   * Flip to a new value. Each cell rattles through the characters in between
   * (capped at `maxSteps`, then it jumps), staggered left to right.
   */
  public *flipTo(value: string, step = 0.075, stagger = 0.04, maxSteps = 6): ThreadGenerator {
    const target = this.pad(value);
    this.value = target;
    yield* all(
      ...this.cellList.map((cell, i) =>
        (function* () {
          if (cell.char === target[i]) return;
          yield* waitFor(i * stagger);
          // a digit always flips in through the digits before it (never through letters)
          const alphabet = DIGITS.includes(target[i]) ? DIGITS : ALPHA;
          let a = alphabet.indexOf(cell.char);
          const b = alphabet.indexOf(target[i]);
          // to a blank, or to a glyph outside the alphabet: one flap (never a run through symbols)
          if (b < 0 || target[i] === ' ') {
            yield* cell.step(target[i], step * 1.4);
            return;
          }
          if (a < 0) a = (b - Math.min(maxSteps, 3) + alphabet.length) % alphabet.length;
          let dist = (b - a + alphabet.length) % alphabet.length;
          if (dist > maxSteps) {
            a = (b - maxSteps + alphabet.length) % alphabet.length;
            dist = maxSteps;
          }
          for (let k = 1; k <= dist; k++) {
            const c = alphabet[(a + k) % alphabet.length];
            yield* cell.step(c, k === dist ? step * 1.5 : step);
          }
        })(),
      ),
    );
  }

  /** Swap the label at once (at cuts: a spawned relabel starts a frame late and shows the old one). */
  public setLabel(text: string) {
    if (!this.labelNode) return;
    this.labelNode.text(text.toUpperCase());
    this.labelNode.opacity(1);
  }

  /** Swap the label text (keep it no longer than the original, the housing does not resize). */
  public *relabel(text: string, duration = 0.3): ThreadGenerator {
    const t = this.labelNode;
    if (!t) return;
    yield* t.opacity(0, duration / 2);
    t.text(text.toUpperCase());
    yield* t.opacity(1, duration / 2);
  }

  /** Count a number up/down through intermediate values over `duration`. */
  public *countTo(to: number, duration = 1, steps = 10): ThreadGenerator {
    const from = parseInt(this.value.trim() || '0', 10) || 0;
    const n = Math.max(1, Math.min(steps, Math.abs(to - from)));
    const each = duration / n;
    for (let k = 1; k <= n; k++) {
      const v = Math.round(from + ((to - from) * k) / n);
      yield* this.flipTo(String(v), Math.min(0.075, each / 2.2), 0.02, 2);
    }
  }
}
