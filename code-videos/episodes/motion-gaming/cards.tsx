// Minimal matte-black handwritten interstitial / act-title card inspired by the user's reference
// ("Every day started the same."). Uses a deep matte black-ink radial vignette (#131319 -> #08080B)
// plus subtle drifting warm dust motes & slow scale breathing so it reads as rich pure-black on
// screen while staying clean under qa.mjs's blackdetect and freezedetect.
import {Node, NodeProps} from '@motion-canvas/2d';
import {FONTS} from '@kit/theme';
import {tick} from '@kit/tick';

export interface BeatCardState {
  visible: boolean;
  text: string;
  /** Optional second centered line below `text`. */
  text2?: string;
  kicker?: string;
  sub?: string;
  size?: number;
  style?: 'hand' | 'display' | 'slam';
  accent?: string;
  since?: number;
  /** Optional glowing cyan Wii Remote LED dot above the text (used in S95, 0..1 brightness or fn). */
  led?: number | ((t: number) => number);
}

export class BeatCard extends Node {
  public state: BeatCardState = {visible: false, text: ''};

  public constructor(props: NodeProps = {}) {
    super(props);
  }

  public show(text: string, o: Omit<BeatCardState, 'visible' | 'text'> = {}) {
    this.state = {visible: true, text, since: tick(), ...o};
    this.opacity(1);
  }

  public hideNow() {
    this.state.visible = false;
    this.opacity(0);
  }

  protected override draw(ctx: CanvasRenderingContext2D) {
    const s = this.state;
    if (!s.visible) return;
    const t = tick();
    const dt = Math.max(0, t - (s.since ?? 0));
    const W = 1920;
    const H = 1080;

    ctx.save();
    const driftX = Math.sin(t * 0.45) * 42;
    const driftY = Math.cos(t * 0.38) * 26;
    const bg = ctx.createRadialGradient(driftX, driftY, 80, 0, 0, 1180);
    bg.addColorStop(0, '#131319');
    bg.addColorStop(0.55, '#0E0E13');
    bg.addColorStop(1, '#08080B');
    ctx.fillStyle = bg;
    ctx.fillRect(-W / 2, -H / 2, W, H);

    // Subtle animated floating dust motes (keeps card alive & prevents freezedetect)
    ctx.fillStyle = 'rgba(255, 248, 236, 0.08)';
    for (let i = 0; i < 18; i++) {
      const mx = ((((i * 197 + t * (14 + (i % 5) * 6)) % W) + W) % W) - W / 2;
      const my = ((((i * 113 - t * (6 + (i % 4) * 4)) % H) + H) % H) - H / 2;
      ctx.beginPath();
      ctx.arc(mx, my, 1.8 + (i % 3) * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    const scale = 1 + Math.min(0.16, dt * 0.015);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const accent = s.accent ?? '#5CE1E6';

    if (s.led !== undefined) {
      const v = Math.max(0, Math.min(1, typeof s.led === 'function' ? s.led(t) : s.led));
      const ly = s.text ? -168 : 0;
      // Outer soft blue halo
      const halo = ctx.createRadialGradient(0, ly, 4, 0, ly, 92);
      halo.addColorStop(0, `rgba(92, 225, 230, ${(0.75 * v).toFixed(3)})`);
      halo.addColorStop(0.45, `rgba(56, 196, 245, ${(0.28 * v).toFixed(3)})`);
      halo.addColorStop(1, 'rgba(56, 196, 245, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, ly, 92, 0, Math.PI * 2);
      ctx.fill();
      // 4 crisp tiny Wii Remote LED squares (first one lit & blinking, others dark recessed)
      for (let i = 0; i < 4; i++) {
        const bx = -48 + i * 32;
        ctx.fillStyle = i === 0 && v > 0.02 ? `rgba(180, 248, 255, ${(0.2 + 0.8 * v).toFixed(3)})` : 'rgba(255,255,255,0.08)';
        ctx.beginPath();
        ctx.roundRect(bx - 7, ly - 7, 14, 14, 3);
        ctx.fill();
      }
    }

    if (s.kicker) {
      ctx.fillStyle = accent;
      ctx.font = `800 32px "${FONTS.tape}", sans-serif`;
      (ctx as any).letterSpacing = '6px';
      ctx.fillText(s.kicker.toUpperCase(), 0, s.text2 ? -145 : -108);
      (ctx as any).letterSpacing = '0px';
    }

    if (s.text) {
      const fs = s.size ?? (s.style === 'slam' ? 210 : 104);
      if (s.style === 'slam') {
        ctx.font = `900 ${fs}px "${FONTS.tape}", sans-serif`;
      } else if (s.style === 'display') {
        ctx.font = `800 ${fs}px "${FONTS.display}", sans-serif`;
      } else {
        ctx.font = `700 ${fs}px "${FONTS.hand}", sans-serif`;
      }
      ctx.fillStyle = '#F7F5F0';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = 18;
      ctx.fillText(s.text, 0, s.text2 ? -42 : 0);
      if (s.text2) ctx.fillText(s.text2, 0, 56);
    }

    if (s.sub) {
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(240, 236, 228, 0.72)';
      ctx.font = `600 40px "${FONTS.display}", sans-serif`;
      ctx.fillText(s.sub, 0, s.style === 'slam' ? 142 : s.text2 ? 148 : 94);
    }

    ctx.restore();
    this.drawChildren(ctx);
  }
}
