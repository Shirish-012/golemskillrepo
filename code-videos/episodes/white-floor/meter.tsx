// The 1% Marginal Gains meter (white-floor): a sleek strip of six +1% cells tucked under the
// split-flap board (matching the board's housing and width, 12 px below).
// Each cell carries a hand-drawn inked pictogram for one of the six tweaks named in the script:
//   0: saddle (lighter seats)
//   1: gel    (better massage gel)
//   2: tire   (alcohol on tires)
//   3: pillow (best pillow for each rider)
//   4: hands  (surgeon handwashing)
//   5: floor  (white truck floor / paint roller)
// Shots pass a pure function `model(t) -> GainCell[]` so every frame is deterministic.
import {Node, NodeProps} from '@motion-canvas/2d';
import {tick} from '@kit/tick';

export type GainIcon = 'saddle' | 'gel' | 'tire' | 'pillow' | 'hands' | 'floor';
export const GAIN_ICONS: GainIcon[] = ['saddle', 'gel', 'tire', 'pillow', 'hands', 'floor'];

export interface GainCell {
  icon: GainIcon;
  /** 0 = off/pending, 1 = active (+1% locked in). */
  fill: number;
  /** 0..1 flash pulse when this gain lands on a beat. */
  pulse?: number;
  /** Highlight colour when filled (default golden yellow; stack pass turns emerald). */
  color?: string;
}

const INK = '#17121F';
const EMPTY = '#1D1B2C';
const GOLD = '#FFD23F';

export interface GainsMeterProps extends NodeProps {
  cellWidth?: number;
  cellHeight?: number;
  gap?: number;
}

export class GainsMeter extends Node {
  public model: (t: number) => GainCell[] = () => [];
  private readonly cw: number;
  private readonly ch: number;
  private readonly gap: number;

  public constructor(props: GainsMeterProps) {
    super(props);
    // 6 cells x 108 + 5 x 10 = 698 px inner width (matches 8-cell 80px FlipBoard: 696 px!)
    this.cw = props.cellWidth ?? 108;
    this.ch = props.cellHeight ?? 48;
    this.gap = props.gap ?? 10;
  }

  /** Helper: build six cells where `count` (can be fractional) are filled, with an optional pulse on index `hit`. */
  public static count(count: number, o: {hit?: number; pulse?: number; color?: string} = {}): GainCell[] {
    return GAIN_ICONS.map((icon, i) => ({
      icon,
      fill: Math.min(1, Math.max(0, count - i)),
      pulse: o.hit === i || o.hit === -1 ? (o.pulse ?? 0) : 0,
      color: o.color,
    }));
  }

  protected override draw(ctx: CanvasRenderingContext2D) {
    const t = tick();
    const cells = this.model(t);
    const n = GAIN_ICONS.length;
    const {cw, ch, gap} = this;
    const W = n * cw + (n - 1) * gap + 44;
    const H = ch + 22;
    ctx.save();
    // matching FlipBoard dark ink housing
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
      const c = cells[i] ?? {icon: GAIN_ICONS[i], fill: 0};
      const x = x0 + i * (cw + gap);
      const y = -ch / 2;
      const box = new Path2D();
      box.roundRect(x, y, cw, ch, 10);
      ctx.fillStyle = EMPTY;
      ctx.fill(box);
      // faint dim pictogram when pending
      this.drawIcon(ctx, c.icon, x + cw / 2, 0, 'rgba(255,255,255,0.22)');

      if (c.fill > 0.001) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y - 2, cw * Math.min(1, c.fill), ch + 4);
        ctx.clip();
        ctx.fillStyle = c.color ?? GOLD;
        ctx.fill(box);
        this.drawIcon(ctx, c.icon, x + cw / 2, 0, INK);
        ctx.restore();
      }
      if (c.pulse && c.pulse > 0.001) {
        ctx.fillStyle = `rgba(255,255,255,${(0.55 * c.pulse).toFixed(3)})`;
        ctx.fill(box);
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.38)';
      ctx.lineWidth = 2;
      ctx.stroke(box);
    }
    ctx.restore();
    this.drawChildren(ctx);
  }

  private drawIcon(ctx: CanvasRenderingContext2D, icon: GainIcon, cx: number, cy: number, color: string) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.6;

    if (icon === 'saddle') {
      // sleek bike saddle silhouette + post
      ctx.beginPath();
      ctx.moveTo(-18, -3);
      ctx.quadraticCurveTo(-2, -10, 18, -4);
      ctx.quadraticCurveTo(14, 3, -12, 3);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-4, 3);
      ctx.lineTo(-8, 15);
      ctx.stroke();
    } else if (icon === 'gel') {
      // pump bottle
      ctx.beginPath();
      ctx.roundRect(-8, -4, 16, 18, 4);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(0, -12);
      ctx.lineTo(9, -12);
      ctx.stroke();
    } else if (icon === 'tire') {
      // road wheel with hub + 4 spokes
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2.4;
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * -12, Math.sin(a) * -12);
        ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12);
        ctx.stroke();
      }
    } else if (icon === 'pillow') {
      // plump rounded pillow with middle stitch dimple
      ctx.beginPath();
      ctx.roundRect(-18, -10, 36, 20, 8);
      ctx.fill();
      ctx.strokeStyle = color === INK ? GOLD : '#1D1B2C';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.lineTo(9, 0);
      ctx.stroke();
    } else if (icon === 'hands') {
      // soap bubbles + clean palm sparkle
      ctx.beginPath();
      ctx.arc(-8, 4, 7.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(8, -2, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(2, -11, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (icon === 'floor') {
      // paint roller icon
      ctx.beginPath();
      ctx.roundRect(-14, -13, 24, 9, 3);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(10, -8.5);
      ctx.lineTo(15, -8.5);
      ctx.lineTo(15, 0);
      ctx.lineTo(0, 0);
      ctx.lineTo(0, 13);
      ctx.stroke();
    }
    ctx.restore();
  }
}
