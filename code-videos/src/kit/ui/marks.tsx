// Manga marks: little inked symbols pinned to a 3D point (a head, a mug, a hand) and drawn in
// screen space, so they keep their size whatever the lens: anger veins, a sweat drop, zzz,
// sparkles, an idea bulb, "+1" pops and steam. A mark pops in (reveal 0..1), then moves on the
// video clock (tick()), so every frame is a pure function of time.
//   const m = (<Mark rig={rig} at={() => who.headTop()} kind={'anger'} offset={[60, -10]} />) as Mark;
//   layer.add(m);
//   yield* m.pop();
// Clear them at cuts with layer.removeChildren() (synchronous, like hideNow()).
import {Node, NodeProps, initial, signal} from '@motion-canvas/2d';
import {SimpleSignal, ThreadGenerator, easeInCubic, easeOutBack} from '@motion-canvas/core';
import type * as THREE from 'three';
import {FONTS} from '../theme';
import {tick} from '../tick';
import type {Rig} from '../world/rig';

export type MarkKind = 'anger' | 'sweat' | 'zzz' | 'spark' | 'bulb' | 'plus' | 'steam';

export interface MarkProps extends NodeProps {
  rig: Rig;
  /** World point the mark rides on (re-evaluated every frame). */
  at: () => THREE.Vector3Like;
  kind: MarkKind;
  /** Screen offset from the projected point (px). */
  offset?: [number, number];
  /** Glyph size (px). */
  size?: number;
  /** Fill colour (defaults per kind). */
  color?: string;
  /** Text for 'plus' (default "+1"). */
  text?: string;
  ink?: string;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const TAU = Math.PI * 2;

export class Mark extends Node {
  /** 0..1: the mark pops in. */
  @initial(0)
  @signal()
  public declare readonly reveal: SimpleSignal<number, this>;

  private readonly o: MarkProps;
  private born = 0;

  public constructor(props: MarkProps) {
    super(props);
    this.o = props;
  }

  public *pop(duration = 0.3): ThreadGenerator {
    this.born = tick();
    yield* this.reveal(1, duration, easeOutBack);
  }

  public *hide(duration = 0.2): ThreadGenerator {
    yield* this.reveal(0, duration, easeInCubic);
  }

  public hideNow() {
    this.reveal(0);
  }

  protected override draw(ctx: CanvasRenderingContext2D) {
    const t = tick();
    const r = this.reveal();
    if (r <= 0.001) return;
    const o = this.o;
    const [px, py] = o.rig.project(o.at());
    const [ox, oy] = o.offset ?? [0, 0];
    const s = o.size ?? 64;
    const ink = o.ink ?? '#17121F';
    const age = Math.max(0, t - this.born);
    ctx.save();
    ctx.translate(px + ox, py + oy);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const inked = (path: Path2D, fill: string | null, stroke: string | null, w: number) => {
      ctx.strokeStyle = ink;
      ctx.lineWidth = w + 7;
      ctx.stroke(path);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill(path);
      }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = w;
        ctx.stroke(path);
      }
    };
    switch (o.kind) {
      case 'anger': {
        // four curved corners round a centre, throbbing
        const k = r * (1 + 0.1 * Math.sin(age * TAU * 3.2));
        ctx.scale(k, k);
        const p = new Path2D();
        for (let q = 0; q < 4; q++) {
          const a = (q * Math.PI) / 2;
          const R = (x: number, y: number): [number, number] => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
          const [x0, y0] = R(0.13 * s, -0.48 * s);
          const [cx, cy] = R(0.13 * s, -0.13 * s);
          const [x1, y1] = R(0.48 * s, -0.13 * s);
          p.moveTo(x0, y0);
          p.quadraticCurveTo(cx, cy, x1, y1);
        }
        inked(p, null, o.color ?? '#E8384F', s * 0.13);
        break;
      }
      case 'sweat': {
        // a drop that slides a little way down
        ctx.translate(0, s * 0.18 * clamp01(age / 0.9));
        ctx.scale(r, r);
        const p = new Path2D();
        p.moveTo(0, -0.5 * s);
        p.bezierCurveTo(0.34 * s, -0.04 * s, 0.34 * s, 0.42 * s, 0, 0.42 * s);
        p.bezierCurveTo(-0.34 * s, 0.42 * s, -0.34 * s, -0.04 * s, 0, -0.5 * s);
        p.closePath();
        inked(p, o.color ?? '#9ADCF5', null, 1);
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.ellipse(-0.08 * s, 0.14 * s, 0.05 * s, 0.1 * s, -0.4, 0, TAU);
        ctx.fill();
        break;
      }
      case 'zzz': {
        // three Zs drifting up and out, fading in and out on a loop
        ctx.font = `800 ${s}px "${FONTS.caption}"`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < 3; i++) {
          const ph = (age * 0.65 + i / 3) % 1;
          const a = Math.sin(ph * Math.PI) * r;
          if (a < 0.02) continue;
          const sz = 0.45 + 0.4 * ph;
          ctx.save();
          ctx.globalAlpha = a;
          ctx.translate(ph * 0.55 * s, -ph * 1.1 * s);
          ctx.rotate(-0.15);
          ctx.scale(sz, sz);
          ctx.lineWidth = 0.16 * s;
          ctx.strokeStyle = ink;
          ctx.strokeText('Z', 0, 0);
          ctx.fillStyle = o.color ?? '#F4F1EA';
          ctx.fillText('Z', 0, 0);
          ctx.restore();
        }
        break;
      }
      case 'spark': {
        // three four-point stars, twinkling out of step
        const stars: [number, number, number][] = [[-0.5, -0.05, 0.55], [0.42, -0.5, 0.85], [0.28, 0.42, 0.45]];
        stars.forEach(([x, y, z], j) => {
          const k = r * z * (0.6 + 0.4 * Math.sin(TAU * (1.7 * age + j / 3)));
          if (k < 0.02) return;
          const R = s * 0.5 * k;
          const p = new Path2D();
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * TAU - Math.PI / 2;
            const rad = i % 2 ? R * 0.3 : R;
            const vx = x * s + Math.cos(a) * rad;
            const vy = y * s + Math.sin(a) * rad;
            if (i) p.lineTo(vx, vy);
            else p.moveTo(vx, vy);
          }
          p.closePath();
          ctx.lineWidth = 6;
          ctx.strokeStyle = ink;
          ctx.stroke(p);
          ctx.fillStyle = o.color ?? '#FFE680';
          ctx.fill(p);
        });
        break;
      }
      case 'bulb': {
        // an idea bulb with flashing rays
        ctx.scale(r, r);
        const rays = 0.55 + 0.45 * Math.sin(age * TAU * 2.2);
        ctx.strokeStyle = o.color ?? '#FFD23F';
        ctx.lineWidth = s * 0.07;
        ctx.globalAlpha = rays;
        for (let i = 0; i < 7; i++) {
          const a = -Math.PI / 2 + (i - 3) * 0.48;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 0.5 * s, -0.1 * s + Math.sin(a) * 0.5 * s);
          ctx.lineTo(Math.cos(a) * 0.68 * s, -0.1 * s + Math.sin(a) * 0.68 * s);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        const g = new Path2D();
        g.arc(0, -0.1 * s, 0.33 * s, Math.PI * 0.78, Math.PI * 2.22);
        g.lineTo(0.14 * s, 0.3 * s);
        g.lineTo(-0.14 * s, 0.3 * s);
        g.closePath();
        inked(g, o.color ?? '#FFE066', null, 1);
        const base = new Path2D();
        base.roundRect(-0.15 * s, 0.3 * s, 0.3 * s, 0.18 * s, 0.04 * s);
        inked(base, '#B9C0CC', null, 1);
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 0.06 * s;
        ctx.beginPath();
        ctx.arc(0, -0.1 * s, 0.2 * s, Math.PI * 1.1, Math.PI * 1.45);
        ctx.stroke();
        break;
      }
      case 'plus': {
        // "+1" floats up, then fades
        const rise = 1 - (1 - clamp01(age / 0.7)) ** 3;
        const a = 1 - clamp01((age - 0.95) / 0.35);
        if (a <= 0.001) break;
        ctx.globalAlpha = a;
        ctx.translate(0, -0.55 * s * rise);
        ctx.scale(r, r);
        ctx.rotate(-0.08);
        ctx.font = `800 ${s}px "${FONTS.caption}"`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 0.2 * s;
        ctx.strokeStyle = ink;
        ctx.strokeText(o.text ?? '+1', 0, 0);
        ctx.fillStyle = o.color ?? '#7CF0A6';
        ctx.fillText(o.text ?? '+1', 0, 0);
        break;
      }
      case 'steam': {
        // three wisps curling up
        ctx.globalAlpha = r;
        ctx.lineWidth = 0.09 * s;
        for (let i = 0; i < 3; i++) {
          const x0 = (i - 1) * 0.26 * s;
          const N = 14;
          for (let k = 0; k < N; k++) {
            const y0 = -(k / N) * s;
            const y1 = -((k + 1) / N) * s;
            const wx = (y: number) => x0 + 0.09 * s * Math.sin(TAU * (-y / s) * 1.3 - age * 4.2 + i * 2.1);
            ctx.strokeStyle = `rgba(255,255,255,${(0.85 * (1 - k / N)).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(wx(y0), y0);
            ctx.lineTo(wx(y1), y1);
            ctx.stroke();
          }
        }
        break;
      }
    }
    ctx.restore();
    this.drawChildren(ctx);
  }
}
