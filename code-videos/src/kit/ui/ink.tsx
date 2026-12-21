// Ink layer: graphics drawn on top of the world.
//  - Pin:     a bold callout label on a two-tone leader line, pinned to a moving 3D point.
//  - pencil*: hand-drawn circles, underlines, arrows and crosses that draw themselves on.
//  - stamp:   a rubber stamp that slams down (DEBUNKED, 1 IN 3, CASH ONLY ...).
import {Line, Node, NodeProps, Rect, Txt, initial, signal} from '@motion-canvas/2d';
import {
  PossibleVector2, SimpleSignal, ThreadGenerator, Vector2, all, createRef, easeInCubic, easeInOutCubic,
  easeOutBack, easeOutCubic, waitFor,
} from '@motion-canvas/core';
import type * as THREE from 'three';
import {FONTS, Style, rng} from '../theme';
import {tick} from '../tick';
import type {Rig} from '../world/rig';

// ---------------------------------------------------------------- anchoring
/**
 * A position signal that sticks a 2D node to a 3D point (re-projected every frame, after the
 * camera moved): <Node position={anchored(rig, () => hero.headTop(), [0, -80])}>…</Node>
 */
export function anchored(rig: Rig, at: () => THREE.Vector3Like, offset: [number, number] = [0, 0]) {
  return () => {
    tick();
    const [x, y] = rig.project(at());
    return new Vector2(x + offset[0], y + offset[1]);
  };
}

// ---------------------------------------------------------------- Pin (3D callout)
export interface PinProps extends NodeProps {
  rig: Rig;
  /** World point to pin (re-evaluated every frame, so it can follow a moving object). */
  at: () => THREE.Vector3Like;
  label: string;
  /** Second line in small caps (units, a source, a detail). */
  sub?: string;
  /** Tag centre in view coordinates, or an offset from the pinned point when `follow`. */
  tag: PossibleVector2;
  follow?: boolean;
  ink?: string;
  paper?: string;
  accent?: string;
  fontSize?: number;
  tilt?: number;
}

export class Pin extends Node {
  /** 0..1: leader line drawing from the pinned point to the tag. */
  @initial(0)
  @signal()
  public declare readonly progress: SimpleSignal<number, this>;

  /** 0..1: tag pops in. */
  @initial(0)
  @signal()
  public declare readonly reveal: SimpleSignal<number, this>;

  private readonly o: PinProps;

  public constructor(props: PinProps) {
    super(props);
    this.o = props;
  }

  public *show(duration = 0.55): ThreadGenerator {
    yield* this.progress(1, duration, easeInOutCubic);
  }

  public *pop(duration = 0.35): ThreadGenerator {
    yield* all(this.progress(1, duration * 1.2, easeInOutCubic), this.reveal(1, duration, easeOutBack));
  }

  public *hide(duration = 0.25): ThreadGenerator {
    yield* all(this.reveal(0, duration, easeInCubic), this.progress(0, duration, easeInCubic));
  }

  /** Gone this frame. Use at cuts: a spawned hide() starts a frame late and hangs over the new shot. */
  public hideNow() {
    this.reveal(0);
    this.progress(0);
  }

  protected override draw(ctx: CanvasRenderingContext2D) {
    tick();
    const o = this.o;
    const p = this.progress();
    const r = this.reveal();
    if (p <= 0.001 && r <= 0.001) return;
    const ink = o.ink ?? '#17121F';
    const paper = o.paper ?? '#FFFFFF';
    const accent = o.accent ?? '#F2643C';
    const [px, py] = o.rig.project(o.at());
    const tag = new Vector2(o.tag);
    const [ax, ay] = o.follow ? [px + tag.x, py + tag.y] : [tag.x, tag.y];
    const fs = o.fontSize ?? 84;

    ctx.save();
    ctx.font = `800 ${fs * 0.78}px "${FONTS.caption}"`;
    const tw = ctx.measureText(o.label).width;
    let sw = 0;
    if (o.sub) {
      ctx.font = `700 ${fs * 0.42}px "${FONTS.tape}"`;
      sw = ctx.measureText(o.sub.toUpperCase()).width + o.sub.length * 2;
    }
    const w = Math.max(tw, sw) + fs * 0.9;
    const h = fs * (o.sub ? 1.55 : 1.15);

    // Leader: from the pinned point to the nearest tag edge, with a short elbow.
    const ex = px < ax ? ax - w / 2 : ax + w / 2;
    const ey = ay;
    const elbowX = ex + (px < ax ? -fs * 0.6 : fs * 0.6);
    const segs: [number, number][] = [[px, py], [elbowX, ey], [ex, ey]];
    const lens = [Math.hypot(segs[1][0] - px, segs[1][1] - py), Math.abs(ex - elbowX)];
    const total = lens[0] + lens[1];
    let left = total * p;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const lead = new Path2D();
    lead.moveTo(px, py);
    for (let i = 0; i < 2 && left > 0; i++) {
      const [x0, y0] = segs[i];
      const [x1, y1] = segs[i + 1];
      const k = Math.min(1, left / Math.max(1e-6, lens[i]));
      lead.lineTo(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k);
      left -= lens[i];
    }
    // two-tone leader: reads on bright sky and dark asphalt alike
    ctx.strokeStyle = ink;
    ctx.lineWidth = 10;
    ctx.stroke(lead);
    ctx.strokeStyle = paper;
    ctx.lineWidth = 4;
    ctx.stroke(lead);
    ctx.strokeStyle = ink;

    // Pin head: accent dot in a paper ring.
    const pr = 13 * Math.min(1, p * 3);
    ctx.fillStyle = paper;
    ctx.beginPath();
    ctx.arc(px, py, pr + 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(px, py, pr * 0.55, 0, Math.PI * 2);
    ctx.fill();

    // Tag
    if (r > 0.001) {
      ctx.translate(ax, ay);
      ctx.rotate(((o.tilt ?? -2.5) * Math.PI) / 180);
      ctx.scale(r, r);
      ctx.shadowColor = 'rgba(12,8,22,0.5)';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 8;
      ctx.fillStyle = paper;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 14);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = 6;
      ctx.strokeStyle = ink;
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${fs * 0.78}px "${FONTS.caption}"`;
      ctx.fillText(o.label, 0, o.sub ? -h * 0.14 : fs * 0.04);
      if (o.sub) {
        ctx.font = `700 ${fs * 0.42}px "${FONTS.tape}"`;
        (ctx as any).letterSpacing = '2px';
        ctx.fillStyle = accent;
        ctx.fillText(o.sub.toUpperCase(), 0, h * 0.27);
      }
    }
    ctx.restore();
    this.drawChildren(ctx);
  }
}

// ---------------------------------------------------------------- pencil marks
interface MarkOpts {
  color: string;
  width?: number;
  seed?: number;
}

function jitter(seed: number) {
  const r = rng(seed);
  return (a: number) => (r() * 2 - 1) * a;
}

/** Hand-drawn loop around (x, y) of size w×h; overshoots past the start like a real pen. */
export function pencilCircle(x: number, y: number, w: number, h: number, o: MarkOpts) {
  const j = jitter(o.seed ?? 3);
  const pts: [number, number][] = [];
  const a0 = -2.2 + j(0.3);
  const turns = 1.12;
  const N = 72;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const a = a0 + t * Math.PI * 2 * turns;
    const grow = 1 + t * 0.07 + j(0.012);
    pts.push([x + (Math.cos(a) * w * grow) / 2, y + (Math.sin(a) * h * grow) / 2]);
  }
  return (<Line points={pts} stroke={o.color} lineWidth={o.width ?? 9} lineCap={'round'} lineJoin={'round'} end={0} />) as Line;
}

export function pencilUnderline(x: number, y: number, w: number, o: MarkOpts) {
  const j = jitter(o.seed ?? 5);
  const pts: [number, number][] = [];
  const N = 24;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    pts.push([x - w / 2 + t * w, y + Math.sin(t * Math.PI) * -6 + j(1.5) + t * 8]);
  }
  return (<Line points={pts} stroke={o.color} lineWidth={o.width ?? 10} lineCap={'round'} lineJoin={'round'} end={0} />) as Line;
}

/** Curved arrow from a to b (bend: perpendicular bulge in px). Returns the node and a draw(). */
export function pencilArrow(a: [number, number], b: [number, number], bend: number, o: MarkOpts) {
  const pts: [number, number][] = [];
  const N = 40;
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const cx = mx + (-dy / len) * bend, cy = my + (dx / len) * bend;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    pts.push([
      (1 - t) ** 2 * a[0] + 2 * (1 - t) * t * cx + t * t * b[0],
      (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * cy + t * t * b[1],
    ]);
  }
  const [px, py] = pts[N - 3];
  const ang = Math.atan2(b[1] - py, b[0] - px);
  const hl = 34;
  const head: [number, number][] = [
    [b[0] + Math.cos(ang + 2.55) * hl, b[1] + Math.sin(ang + 2.55) * hl],
    [b[0], b[1]],
    [b[0] + Math.cos(ang - 2.55) * hl, b[1] + Math.sin(ang - 2.55) * hl],
  ];
  const shaft = createRef<Line>();
  const tip = createRef<Line>();
  const node = (
    <Node>
      <Line ref={shaft} points={pts} stroke={o.color} lineWidth={o.width ?? 9} lineCap={'round'} lineJoin={'round'} end={0} />
      <Line ref={tip} points={head} stroke={o.color} lineWidth={o.width ?? 9} lineCap={'round'} lineJoin={'round'} end={0} />
    </Node>
  ) as Node;
  return {
    node,
    *draw(duration = 0.45): ThreadGenerator {
      yield* shaft().end(1, duration * 0.78, easeInOutCubic);
      yield* tip().end(1, duration * 0.22, easeOutCubic);
    },
  };
}

export function pencilCross(x: number, y: number, s: number, o: MarkOpts) {
  const a = (<Line points={[[x - s / 2, y - s / 2], [x + s / 2, y + s / 2]]} stroke={o.color} lineWidth={o.width ?? 14} lineCap={'round'} end={0} />) as Line;
  const b = (<Line points={[[x + s / 2, y - s / 2], [x - s / 2, y + s / 2]]} stroke={o.color} lineWidth={o.width ?? 14} lineCap={'round'} end={0} />) as Line;
  const node = (<Node>{a}{b}</Node>) as Node;
  return {
    node,
    *draw(duration = 0.3): ThreadGenerator {
      yield* a.end(1, duration / 2, easeOutCubic);
      yield* b.end(1, duration / 2, easeOutCubic);
    },
  };
}

/** Draw a single pencil Line on. */
export function* drawOn(line: Line, duration = 0.5): ThreadGenerator {
  yield* line.end(1, duration, easeInOutCubic);
}

// ---------------------------------------------------------------- stamp
export interface StampOptions {
  style: Style;
  color?: string;
  size?: number;
  sub?: string;
  rotation?: number;
}

/** Rubber stamp with worn ink. `yield* s.slam()` lands it (pair with a thud + small shake). */
export function stamp(text: string, o: StampOptions) {
  const size = o.size ?? 120;
  const color = o.color ?? o.style.accent;
  const label = text.toUpperCase();
  const c = document.createElement('canvas').getContext('2d')!;
  c.font = `900 ${size}px "${FONTS.tape}"`;
  (c as any).letterSpacing = `${size * 0.04}px`;
  const tw = c.measureText(label).width;
  const subSize = size * 0.3;
  const w = tw + size * 0.9;
  const h = size * (o.sub ? 1.55 : 1.22);
  const r = rng((o.style.seed ^ label.length * 7919) >>> 0);
  const specks = Array.from({length: 46}, () => ({
    x: (r() - 0.5) * w,
    y: (r() - 0.5) * h,
    s: 2 + r() * 7,
  }));
  const root = createRef<Node>();
  const node = (
    <Node ref={root} rotation={o.rotation ?? -8} scale={2.4} opacity={0}>
      <Node cache>
        <Rect width={w} height={h} radius={18} stroke={color} lineWidth={size * 0.085} />
        <Rect width={w - size * 0.26} height={h - size * 0.26} radius={10} stroke={color} lineWidth={size * 0.03} />
        <Txt
          y={o.sub ? -h * 0.13 : size * 0.02}
          text={label}
          fontFamily={FONTS.tape}
          fontWeight={900}
          fontSize={size}
          letterSpacing={size * 0.04}
          fill={color}
        />
        {o.sub ? (
          <Txt y={h * 0.29} text={o.sub.toUpperCase()} fontFamily={FONTS.tape} fontWeight={700} fontSize={subSize} letterSpacing={subSize * 0.18} fill={color} />
        ) : null}
        {specks.map(s => (
          <Rect x={s.x} y={s.y} width={s.s} height={s.s * (0.5 + r())} radius={s.s / 2} fill={'#000'} compositeOperation={'destination-out'} />
        ))}
      </Node>
    </Node>
  ) as Node;
  return {
    node,
    *slam(duration = 0.16): ThreadGenerator {
      root().opacity(0.92);
      yield* root().scale(1, duration, easeInCubic);
      yield* root().scale(1.04, 0.05).to(1, 0.1);
    },
    *lift(duration = 0.2): ThreadGenerator {
      yield* all(root().opacity(0, duration), root().scale(1.1, duration));
    },
  };
}

export {waitFor};
