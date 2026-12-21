// The trip meter (long-walk): a strip of eight one-minute cells that tucks under the flip board,
// each cell lined up under a board cell. A cell is walking (green, a walking pictogram),
// standing (coral, a standing pictogram) or empty. Shots set `model(t) -> cells`, a pure
// function of time; the meter draws whatever it says every frame.
//   cell {a, b, u}: kind a everywhere, kind b swept in from the left over fraction u (0..1)
import {Node, NodeProps} from '@motion-canvas/2d';
import {tick} from '@kit/tick';

export type CellKind = 'empty' | 'walk' | 'stand';
export interface Cell {
  a: CellKind;
  b?: CellKind;
  u?: number;
  /** 0..1 flash (a beat lands on this cell). */
  pulse?: number;
}

const FILL: Record<CellKind, string> = {empty: '#1D1B2C', walk: '#7CF0A6', stand: '#FF7A59'};
const INK = '#17121F';

export interface TripMeterProps extends NodeProps {
  cells?: number;
  cellWidth?: number;
  cellHeight?: number;
  gap?: number;
}

export class TripMeter extends Node {
  public model: (t: number) => Cell[] = () => [];
  private readonly n: number;
  private readonly cw: number;
  private readonly ch: number;
  private readonly gap: number;

  public constructor(props: TripMeterProps) {
    super(props);
    this.n = props.cells ?? 8;
    this.cw = props.cellWidth ?? 80;
    this.ch = props.cellHeight ?? 44;
    this.gap = props.gap ?? 8;
  }

  /** Cells for the minutes: `walk` walking minutes then `stand` standing ones (fractions fill in). */
  public static minutes(walk: number, stand: number, n = 8): Cell[] {
    const out: Cell[] = [];
    for (let i = 0; i < n; i++) {
      const w = Math.min(1, Math.max(0, walk - i));
      const s = Math.min(1, Math.max(0, walk + stand - i)) - w;
      if (w >= 1) out.push({a: 'walk'});
      else if (w > 0) out.push({a: s > 0 ? 'stand' : 'empty', b: 'walk', u: w});
      else if (s > 0) out.push({a: 'empty', b: 'stand', u: s});
      else out.push({a: 'empty'});
    }
    return out;
  }

  protected override draw(ctx: CanvasRenderingContext2D) {
    const t = tick();
    const cells = this.model(t);
    const {n, cw, ch, gap} = this;
    const W = n * cw + (n - 1) * gap + 44;
    const H = ch + 20;
    ctx.save();
    // housing, like the board's
    ctx.shadowColor = 'rgba(10,6,20,0.38)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = '#12111B';
    ctx.beginPath();
    ctx.roundRect(-W / 2, -H / 2, W, H, 18);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(255,255,255,0.09)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-W / 2 + 4, -H / 2 + 4, W - 8, H - 8, 14);
    ctx.stroke();
    const x0 = -(n * cw + (n - 1) * gap) / 2;
    for (let i = 0; i < n; i++) {
      const c = cells[i] ?? {a: 'empty'};
      const x = x0 + i * (cw + gap);
      const y = -ch / 2;
      const box = new Path2D();
      box.roundRect(x, y, cw, ch, 9);
      ctx.fillStyle = FILL[c.a];
      ctx.fill(box);
      this.icon(ctx, c.a, x + cw / 2, 0);
      if (c.b && (c.u ?? 0) > 0.001) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y - 2, cw * Math.min(1, c.u ?? 0), ch + 4);
        ctx.clip();
        ctx.fillStyle = FILL[c.b];
        ctx.fill(box);
        this.icon(ctx, c.b, x + cw / 2, 0);
        ctx.restore();
      }
      if (c.pulse && c.pulse > 0.001) {
        ctx.fillStyle = `rgba(255,255,255,${(0.45 * c.pulse).toFixed(3)})`;
        ctx.fill(box);
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 2;
      ctx.stroke(box);
    }
    ctx.restore();
    this.drawChildren(ctx);
  }

  /** Airport-sign pictograms, 30 px tall: someone walking, someone standing. */
  private icon(ctx: CanvasRenderingContext2D, kind: CellKind, cx: number, cy: number) {
    if (kind === 'empty') return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const seg = (pts: [number, number][], w: number) => {
      ctx.lineWidth = w;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    };
    if (kind === 'walk') {
      ctx.beginPath();
      ctx.arc(2.5, -11.5, 4.2, 0, Math.PI * 2);
      ctx.fill();
      seg([[1.5, -5], [-0.5, 4]], 5.5);
      seg([[-0.5, 4], [3.5, 9], [5.5, 15]], 4.5);
      seg([[-0.5, 4], [-3.5, 9.5], [-8, 13.5]], 4.5);
      seg([[1.5, -3.5], [5.5, 0], [8, 3]], 3.6);
      seg([[1.5, -3.5], [-3, -0.5], [-6, 2.5]], 3.6);
    } else {
      ctx.beginPath();
      ctx.arc(0, -11.5, 4.2, 0, Math.PI * 2);
      ctx.fill();
      seg([[0, -5], [0, 4]], 6);
      seg([[-2.2, 4], [-2.2, 15]], 4.5);
      seg([[2.2, 4], [2.2, 15]], 4.5);
      seg([[-4, -3.5], [-5, 5]], 3.6);
      seg([[4, -3.5], [5, 5]], 3.6);
    }
    ctx.restore();
  }
}
