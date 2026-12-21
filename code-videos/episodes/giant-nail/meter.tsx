// The Quota vs Useful meter (giant-nail): a sleek dark-ink double status bar tucked 12 px
// beneath the 8-cell FlipBoard (exact same 740 px outer housing width as the board).
// Left gauge:  TARGET  (fills cleanly 0 -> 100% with crisp emerald checkmark when quota is met)
// Right gauge: USEFUL  (stays tragically empty at 0 with coral X, pulsing red on irony beats!)
// Strictly faithful to the narration: zero invented numbers.
import {Node, NodeProps} from '@motion-canvas/2d';
import {tick} from '@kit/tick';

export interface QuotaState {
  /** 0..1 fill of the TARGET quota bar (1 = quota beaten -> checkmark!). */
  target: number;
  /** Optional subtitle inside TARGET pill (e.g. 'COUNT' or 'WEIGHT'). */
  rule?: string;
  /** 0..1 flash pulse on the TARGET bar when quota hits. */
  targetPulse?: number;
  /** 0..1 warning pulse on the USEFUL 0 bar when the irony lands. */
  usefulPulse?: number;
}

const INK = '#16121F';
const SLOT = '#1E1B2B';
const GOOD = '#7CF0A6';
const ACCENT = '#FF8A3D';
const CORAL = '#E84855';

export class QuotaMeter extends Node {
  public model: (t: number) => QuotaState = () => ({target: 0});

  public constructor(props: NodeProps) {
    super(props);
  }

  protected override draw(ctx: CanvasRenderingContext2D) {
    const s = this.model(tick());
    const W = 740;
    const H = 72;
    const pad = 22;
    const gap = 14;
    const cellW = (W - pad * 2 - gap) / 2;
    const cellH = 48;
    const y0 = -cellH / 2;

    ctx.save();
    // Dark ink housing matching FlipBoard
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

    // ---------------- LEFT GAUGE: TARGET
    const lx = -W / 2 + pad;
    const tf = Math.min(1, Math.max(0, s.target));
    const hit = tf >= 0.99;
    const lBox = new Path2D();
    lBox.roundRect(lx, y0, cellW, cellH, 11);
    ctx.fillStyle = SLOT;
    ctx.fill(lBox);

    if (tf > 0.001) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(lx, y0 - 2, cellW * tf, cellH + 4);
      ctx.clip();
      ctx.fillStyle = hit ? GOOD : ACCENT;
      ctx.fill(lBox);
      ctx.restore();
    }
    if (s.targetPulse && s.targetPulse > 0.001) {
      ctx.fillStyle = `rgba(255,255,255,${(0.55 * s.targetPulse).toFixed(3)})`;
      ctx.fill(lBox);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 2;
    ctx.stroke(lBox);

    const tLabel = s.rule ? `TARGET: ${s.rule}` : 'TARGET';
    ctx.font = '800 25px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = tf > 0.45 ? INK : '#EAE6F2';
    ctx.fillText(tLabel, lx + 16, 1);

    // Checkmark or target dot on right side of TARGET cell
    const cxL = lx + cellW - 26;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (hit) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cxL - 10, 1);
      ctx.lineTo(cxL - 2, 9);
      ctx.lineTo(cxL + 12, -9);
      ctx.stroke();
    } else {
      ctx.strokeStyle = tf > 0.85 ? INK : 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(cxL, 0, 9, 0, Math.PI * 2);
      ctx.stroke();
    }

    // ---------------- RIGHT GAUGE: USEFUL (always 0!)
    const rx = lx + cellW + gap;
    const up = Math.min(1, Math.max(0, s.usefulPulse ?? 0));
    const rBox = new Path2D();
    rBox.roundRect(rx, y0, cellW, cellH, 11);
    ctx.fillStyle = SLOT;
    ctx.fill(rBox);
    if (up > 0.001) {
      ctx.fillStyle = `rgba(232,72,85,${(0.75 * up).toFixed(3)})`;
      ctx.fill(rBox);
    }
    ctx.strokeStyle = up > 0.15 ? CORAL : 'rgba(232,72,85,0.42)';
    ctx.lineWidth = 2.5;
    ctx.stroke(rBox);

    ctx.font = '800 25px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#F6EEF2';
    ctx.fillText('USEFUL NAILS', rx + 16, 1);

    // Big bold "0" + crimson X badge on right side
    ctx.font = '900 30px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = up > 0.35 ? '#FFFFFF' : CORAL;
    ctx.fillText('0', rx + cellW - 44, 1);

    const cxR = rx + cellW - 22;
    ctx.strokeStyle = up > 0.35 ? '#FFFFFF' : CORAL;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cxR - 8, -8);
    ctx.lineTo(cxR + 8, 8);
    ctx.moveTo(cxR + 8, -8);
    ctx.lineTo(cxR - 8, 8);
    ctx.stroke();

    ctx.restore();
    this.drawChildren(ctx);
  }
}
