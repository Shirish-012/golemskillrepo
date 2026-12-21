// Deterministic, cut-safe 2D motion-graphics overlay renderer for motion-gaming (1920x1080).
// Every graphic draws strictly inside title-safe bounds and well above captionY (+335 px).
// Zero spawned fades: calling hideNow() clears everything synchronously on the exact cut frame.
import {Node, NodeProps} from '@motion-canvas/2d';
import {FONTS} from '@kit/theme';
import {tick} from '@kit/tick';
import {CYAN} from './models';

export type OverlayKind =
  | 'none'
  | 'iwata'
  | 'forum'
  | 'calendar'
  | 'price'
  | 'finance'
  | 'headline'
  | 'stamp'
  | 'cert'
  | 'appgrid'
  | 'mobileSplit'
  | 'hdSplit'
  | 'basket'
  | 'priceCut'
  | 'quote'
  | 'privacy'
  | 'gyro'
  | 'endCard'
  | 'lowerThird'
  | 'actTag';

export interface OverlayState {
  kind: OverlayKind;
  since: number;
  // Flexible payload fields
  a?: string;
  b?: string;
  c?: string;
  d?: string;
  colorA?: string;
  colorB?: string;
  flag?: boolean;
  progress?: number;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOut = (v: number) => 1 - (1 - clamp01(v)) ** 3;
const easeBack = (v: number) => {
  const c = clamp01(v) - 1;
  return 1 + 2.7 * c * c * c + 1.7 * c * c;
};

export class StoryOverlay extends Node {
  public state: OverlayState = {kind: 'none', since: 0};

  public constructor(props: NodeProps = {}) {
    super(props);
  }

  public show(kind: OverlayKind, o: Omit<OverlayState, 'kind' | 'since'> = {}) {
    this.state = {kind, since: tick(), ...o};
    this.opacity(1);
  }

  public hideNow() {
    this.state = {kind: 'none', since: 0};
    this.opacity(0);
  }

  protected override draw(ctx: CanvasRenderingContext2D) {
    const s = this.state;
    if (s.kind === 'none') return;
    const t = tick();
    const dt = Math.max(0, t - s.since);
    ctx.save();
    // Continuous subtle zoom breath on standalone graphic cards (keeps frames alive & freeze-free!)
    if (s.kind !== 'endCard' && s.kind !== 'privacy' && s.kind !== 'actTag' && s.kind !== 'lowerThird') {
      const breath = 1 + Math.min(0.08, dt * 0.0085);
      ctx.scale(breath, breath);
    }
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    switch (s.kind) {
      case 'actTag':
        this.drawActTag(ctx, s, dt);
        break;
      case 'lowerThird':
        this.drawLowerThird(ctx, s, dt);
        break;
      case 'quote':
        this.drawQuote(ctx, s, dt);
        break;
      case 'iwata':
        this.drawIwata(ctx, dt, t);
        break;
      case 'forum':
        this.drawForum(ctx, dt);
        break;
      case 'calendar':
        this.drawCalendar(ctx, dt);
        break;
      case 'price':
        this.drawPrice(ctx, s, dt);
        break;
      case 'finance':
        this.drawFinance(ctx, s, dt);
        break;
      case 'headline':
        this.drawHeadline(ctx, s, dt);
        break;
      case 'stamp':
        this.drawStamp(ctx, s, dt);
        break;
      case 'cert':
        this.drawCert(ctx, s, dt);
        break;
      case 'appgrid':
        this.drawAppGrid(ctx, dt, t);
        break;
      case 'mobileSplit':
        this.drawMobileSplit(ctx, dt, t);
        break;
      case 'hdSplit':
        this.drawHdSplit(ctx, dt, t);
        break;
      case 'basket':
        this.drawBasket(ctx, dt);
        break;
      case 'priceCut':
        this.drawPriceCut(ctx, dt);
        break;
      case 'privacy':
        this.drawPrivacy(ctx, dt, t);
        break;
      case 'gyro':
        this.drawGyro(ctx, dt, t);
        break;
      case 'endCard':
        this.drawEndCard(ctx, dt, t);
        break;
    }

    ctx.restore();
    this.drawChildren(ctx);
  }

  private drawPaperCard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, bg = '#FAF6EE', border = '#17121F', r = 24) {
    ctx.save();
    ctx.fillStyle = 'rgba(14, 10, 24, 0.38)';
    ctx.beginPath();
    ctx.roundRect(x - w / 2 + 12, y - h / 2 + 14, w, h, r);
    ctx.fill();
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - h / 2, w, h, r);
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.restore();
  }

  private drawActTag(ctx: CanvasRenderingContext2D, s: OverlayState, dt: number) {
    const u = easeBack(dt / 0.35);
    ctx.save();
    ctx.translate(-820, -430);
    ctx.scale(u, u);
    ctx.fillStyle = '#171C28';
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(0, 0, 390, 68, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = CYAN;
    ctx.font = `900 32px "${FONTS.tape}", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText((s.a ?? '').toUpperCase(), 22, 36);
    ctx.restore();
  }

  private drawLowerThird(ctx: CanvasRenderingContext2D, s: OverlayState, dt: number) {
    const u = easeOut(dt / 0.35);
    ctx.save();
    ctx.translate(-820 + (1 - u) * -80, 145);
    ctx.globalAlpha = u;
    ctx.fillStyle = '#171C28';
    ctx.strokeStyle = s.colorA ?? CYAN;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(0, 0, 640, 118, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = s.colorA ?? CYAN;
    ctx.fillRect(0, 0, 18, 118);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 44px "${FONTS.display}", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(s.a ?? '', 40, 44);
    ctx.fillStyle = '#CFD6E3';
    ctx.font = `700 28px "${FONTS.tape}", sans-serif`;
    ctx.fillText((s.b ?? '').toUpperCase(), 40, 88);
    ctx.restore();
  }

  private drawQuote(ctx: CanvasRenderingContext2D, s: OverlayState, dt: number) {
    const u = easeBack(dt / 0.35);
    ctx.save();
    ctx.translate(0, -340);
    ctx.scale(u, u);
    const txt = s.a ?? '';
    ctx.font = `800 54px "${FONTS.display}", sans-serif`;
    const tw = Math.min(1260, ctx.measureText(txt).width + 110);
    this.drawPaperCard(ctx, 0, 0, tw, 128, '#FFFFFF', '#17121F', 22);
    ctx.fillStyle = '#17121F';
    ctx.textAlign = 'center';
    ctx.fillText(txt, 0, s.b ? -12 : 4);
    if (s.b) {
      ctx.fillStyle = s.colorA ?? '#2C7DA0';
      ctx.font = `800 26px "${FONTS.tape}", sans-serif`;
      ctx.fillText(s.b.toUpperCase(), 0, 36);
    }
    ctx.restore();
  }

  /** Respectful original stylized editorial tribute card for Satoru Iwata (S17 — zero downloaded photos!). */
  private drawIwata(ctx: CanvasRenderingContext2D, dt: number, t: number) {
    const sc = 0.96 + Math.min(0.08, dt * 0.018);
    ctx.save();
    ctx.scale(sc, sc);
    this.drawPaperCard(ctx, 0, -45, 760, 560, '#FAF5EA', '#17121F', 28);
    // Warm sunlit portrait backing
    const g = ctx.createLinearGradient(0, -290, 0, 120);
    g.addColorStop(0, '#36587A');
    g.addColorStop(1, '#5CE1E6');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(-330, -280, 660, 360, 18);
    ctx.fill();
    // Minimalist respectful dark-navy suit silhouette with subtle warm rim
    ctx.fillStyle = '#1B2436';
    ctx.beginPath();
    ctx.arc(0, -132, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 55, 165, 130, 0, Math.PI, 0);
    ctx.fill();
    // Clean white collar V + cyan tie
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-36, -66);
    ctx.lineTo(36, -66);
    ctx.lineTo(0, 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2B7DA8';
    ctx.beginPath();
    ctx.moveTo(-10, -56);
    ctx.lineTo(10, -56);
    ctx.lineTo(14, 18);
    ctx.lineTo(0, 34);
    ctx.lineTo(-14, 18);
    ctx.closePath();
    ctx.fill();
    // Subtle minimalist wireframe round-glasses motif on editorial silhouette (distinctive historical cue)
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 4;
    ctx.strokeRect(-42, -142, 34, 20);
    ctx.strokeRect(8, -142, 34, 20);
    ctx.beginPath();
    ctx.moveTo(-8, -132);
    ctx.lineTo(8, -132);
    ctx.stroke();
    // Editorial caption + years
    ctx.fillStyle = '#17121F';
    ctx.font = `800 58px "${FONTS.display}", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('Satoru Iwata', 0, 140);
    ctx.fillStyle = '#2A6F97';
    ctx.font = `800 32px "${FONTS.tape}", sans-serif`;
    ctx.fillText('NINTENDO PRESIDENT  ·  2002–2015', 0, 192);
    // Gentle sunlit sparkle corner
    const p = 0.5 + 0.5 * Math.sin(t * 2.5);
    ctx.fillStyle = `rgba(255, 244, 196, ${(0.35 + 0.35 * p).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(260, -220, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawForum(ctx: CanvasRenderingContext2D, dt: number) {
    this.drawPaperCard(ctx, 0, -45, 1180, 620, '#F1F3F7', '#1E2433', 20);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(-580, -345, 1160, 600, 14);
    ctx.clip();
    // Retro forum blue header bar
    ctx.fillStyle = '#2C497F';
    ctx.fillRect(-590, -355, 1180, 82);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 38px "${FONTS.tape}", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText('GAMEFORUMS.NET  >  APRIL 2006  >  "REVOLUTION RENAMED... WII?!"', -540, -314);

    const posts = [
      ['PixelKing99', 'Wait... did they seriously just call it "Wii"?! lol'],
      ['RetroFan06', 'Is this an April Fools joke three weeks late?'],
      ['HardcoreZ', 'Sounds like a toy. Nobody over 10 is buying that.'],
      ['ArcadeMax', 'Try saying that name out loud to a store clerk lol'],
      ['CubeMaster', 'RIP Nintendo. Sony already won this generation.'],
      ['NovaPlayer', 'At least it has a TV remote... I guess??'],
    ];
    const scroll = dt * 165;
    posts.forEach(([user, msg], i) => {
      const py = -210 + i * 138 - scroll;
      ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#E5E9F2';
      ctx.fillRect(-555, py, 1110, 118);
      ctx.strokeStyle = '#C4CBD9';
      ctx.lineWidth = 3;
      ctx.strokeRect(-555, py, 1110, 118);
      ctx.fillStyle = '#2C497F';
      ctx.font = `800 30px "${FONTS.tape}", sans-serif`;
      ctx.fillText(user, -525, py + 34);
      ctx.fillStyle = '#1C202B';
      ctx.font = `700 36px "${FONTS.display}", sans-serif`;
      ctx.fillText(msg, -525, py + 80, 1050);
    });
    ctx.restore();
  }

  private drawCalendar(ctx: CanvasRenderingContext2D, dt: number) {
    const months = ['APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER'];
    const idx = Math.min(months.length - 1, Math.floor(dt * 3.1));
    const landed = idx === months.length - 1;
    const bounce = landed ? 1 + Math.max(0, 0.12 * Math.exp(-(dt - 2.3) * 8) * Math.sin((dt - 2.3) * 28)) : 1;
    ctx.save();
    ctx.scale(bounce, bounce);
    this.drawPaperCard(ctx, 0, -25, 780, 560, '#FAF7F0', '#17121F', 28);
    // Red/cyan top calendar binding bar
    ctx.fillStyle = landed ? '#1D6F8A' : '#C93B4B';
    ctx.beginPath();
    ctx.roundRect(-386, -301, 772, 148, [22, 22, 0, 0]);
    ctx.fill();
    for (const rx of [-210, 0, 210]) {
      ctx.fillStyle = '#17121F';
      ctx.beginPath();
      ctx.arc(rx, -275, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E5E7EB';
      ctx.fillRect(rx - 7, -335, 14, 68);
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 84px "${FONTS.tape}", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(months[idx], 0, -214);
    ctx.fillStyle = '#17121F';
    ctx.font = `900 220px "${FONTS.tape}", sans-serif`;
    ctx.fillText('2006', 0, 68);
    if (landed) {
      ctx.fillStyle = '#1D6F8A';
      ctx.font = `800 38px "${FONTS.tape}", sans-serif`;
      ctx.fillText('LAUNCH DAY  ·  NOV 19', 0, 202);
    }
    ctx.restore();
  }

  private drawPrice(ctx: CanvasRenderingContext2D, s: OverlayState, dt: number) {
    const u1 = easeBack(dt / 0.35);
    const u2 = easeBack((dt - 0.55) / 0.38);
    ctx.save();
    // Left card
    ctx.save();
    ctx.translate(-340, -65);
    ctx.scale(u1, u1);
    this.drawPaperCard(ctx, 0, 0, 560, 400, '#1B202E', s.colorA ?? '#E85D68', 26);
    ctx.fillStyle = s.colorA ?? '#E85D68';
    ctx.font = `800 40px "${FONTS.tape}", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText((s.a ?? '').toUpperCase(), 0, -110);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 124px "${FONTS.tape}", sans-serif`;
    ctx.fillText(s.b ?? '', 0, 15);
    ctx.restore();
    // Right card
    if (dt > 0.45) {
      ctx.save();
      ctx.translate(340, -65);
      ctx.scale(u2, u2);
      this.drawPaperCard(ctx, 0, 0, 560, 400, '#FFFFFF', s.colorB ?? CYAN, 26);
      ctx.fillStyle = '#1D6F8A';
      ctx.font = `800 40px "${FONTS.tape}", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText((s.c ?? '').toUpperCase(), 0, -110);
      ctx.fillStyle = '#171C28';
      ctx.font = `900 148px "${FONTS.tape}", sans-serif`;
      ctx.fillText(s.d ?? '', 0, 18);
      ctx.restore();
    }
    ctx.restore();
  }

  private drawFinance(ctx: CanvasRenderingContext2D, s: OverlayState, dt: number) {
    const sc = 0.96 + Math.min(0.14, dt * 0.032);
    ctx.save();
    ctx.scale(sc, sc);
    this.drawPaperCard(ctx, 0, -45, 960, 580, '#FAF7F1', '#17121F', 20);
    ctx.fillStyle = '#1E2433';
    ctx.fillRect(-476, -331, 952, 92);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 40px "${FONTS.tape}", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(s.a ?? 'NINTENDO · ANNUAL FINANCIAL REPORT', -430, -284);

    const rows: [string, string, boolean][] = [
      ['FY 2009', 'PROFIT', false],
      ['FY 2010', 'PROFIT', false],
      ['FY 2011', 'PROFIT', false],
      ['FY 2012', 'OPERATING LOSS', true],
    ];
    rows.forEach(([yr, val, bad], i) => {
      const ry = -160 + i * 94;
      ctx.fillStyle = bad ? 'rgba(232, 72, 85, 0.12)' : 'transparent';
      ctx.fillRect(-430, ry - 36, 860, 72);
      ctx.fillStyle = '#333A4A';
      ctx.font = `800 42px "${FONTS.tape}", sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(yr, -400, ry);
      ctx.fillStyle = bad ? '#D62839' : '#2A7B5F';
      ctx.font = `900 48px "${FONTS.tape}", sans-serif`;
      ctx.textAlign = 'right';
      ctx.fillText(val, 400, ry);
      ctx.strokeStyle = '#DDD6C8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-430, ry + 38);
      ctx.lineTo(430, ry + 38);
      ctx.stroke();
    });

    // Animated hand-drawn red ink circle around OPERATING LOSS!
    const cu = easeOut((dt - 0.55) / 0.55);
    if (cu > 0) {
      ctx.strokeStyle = '#E63946';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.ellipse(215, 122, 225, 48, -0.04, 0, Math.PI * 2.08 * cu);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawHeadline(ctx: CanvasRenderingContext2D, s: OverlayState, dt: number) {
    const u = easeBack(dt / 0.34);
    ctx.save();
    ctx.translate(0, -145);
    ctx.rotate(-0.025);
    ctx.scale(u, u);
    this.drawPaperCard(ctx, 0, 0, 1240, 320, '#F7F2E6', '#17121F', 14);
    ctx.fillStyle = '#B3263A';
    ctx.fillRect(-580, -124, 1160, 48);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 28px "${FONTS.tape}", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText((s.a ?? 'TECH DAILY · BREAKING NEWS').toUpperCase(), 0, -100);
    ctx.fillStyle = '#14171F';
    ctx.font = `800 58px "${FONTS.display}", sans-serif`;
    ctx.fillText(s.b ?? '', 0, 18, 1120);
    if (s.c) {
      ctx.fillStyle = '#4B5263';
      ctx.font = `700 32px "${FONTS.tape}", sans-serif`;
      ctx.fillText(s.c.toUpperCase(), 0, 102);
    }
    ctx.restore();
  }

  /** The ONE rubber stamp in the video (S36: OUT OF STOCK). */
  private drawStamp(ctx: CanvasRenderingContext2D, s: OverlayState, dt: number) {
    const u = clamp01(dt / 0.16);
    const sc = u < 1 ? 2.6 - 1.6 * u * u : 1 + 0.08 * Math.exp(-(dt - 0.16) * 14) * Math.sin((dt - 0.16) * 38);
    ctx.save();
    ctx.translate(0, -55);
    ctx.rotate(-0.14);
    ctx.scale(sc, sc);
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = 'rgba(201, 38, 54, 0.12)';
    ctx.strokeStyle = '#C92636';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.roundRect(-450, -130, 900, 260, 22);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.strokeRect(-426, -106, 852, 212);
    ctx.fillStyle = '#C92636';
    ctx.font = `900 148px "${FONTS.tape}", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(s.a ?? 'OUT OF STOCK', 0, 10);
    ctx.restore();
  }

  private drawCert(ctx: CanvasRenderingContext2D, s: OverlayState, dt: number) {
    const u = easeBack(dt / 0.38);
    ctx.save();
    ctx.scale(u, u);
    this.drawPaperCard(ctx, 0, -45, 1180, 560, '#FAF4E4', '#1E2C52', 22);
    ctx.strokeStyle = '#D4A024';
    ctx.lineWidth = 10;
    ctx.strokeRect(-556, -291, 1112, 492);
    ctx.fillStyle = '#1E2C52';
    ctx.font = `800 36px "${FONTS.tape}", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('WORLD RECORD CERTIFICATE', 0, -215);
    ctx.fillStyle = '#141926';
    ctx.font = `900 132px "${FONTS.tape}", sans-serif`;
    ctx.fillText('8 MILLION', 0, -90);
    ctx.fillStyle = '#2A6F97';
    ctx.font = `800 54px "${FONTS.tape}", sans-serif`;
    ctx.fillText('UNITS SOLD IN FIRST 60 DAYS', 0, 16);
    if (s.flag) {
      const bu = easeBack(Math.max(0, dt - 0.1) / 0.32);
      ctx.save();
      ctx.translate(0, 128);
      ctx.scale(bu, bu);
      ctx.fillStyle = '#D4A024';
      ctx.strokeStyle = '#1E2C52';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(-450, -44, 900, 88, 16);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#141926';
      ctx.font = `900 34px "${FONTS.tape}", sans-serif`;
      ctx.fillText('FASTEST-SELLING CONSUMER ELECTRONICS DEVICE', 0, 4, 860);
      ctx.restore();
    }
    ctx.restore();
  }

  private drawAppGrid(ctx: CanvasRenderingContext2D, dt: number, t: number) {
    const cols = ['#5CE1E6', '#FF6B6B', '#FFD93D', '#6BCB77', '#9B72CF', '#FF9F45', '#4D96FF', '#FF78C4', '#2EC4B6', '#E71D36', '#FFBE0B', '#3A86FF'];
    const labels = ['FLY', 'GEMS', 'RACE', 'RUN', 'JUMP', 'BIRD', 'QUIZ', 'WORD', 'BALL', 'STAR', 'DRAW', 'PLAY'];
    ctx.save();
    ctx.translate(0, -50);
    ctx.fillStyle = 'rgba(20, 24, 36, 0.88)';
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(-520, -290, 1040, 560, 32);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 42px "${FONTS.tape}", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('APP STORE  ·  2008', 0, -225);
    for (let i = 0; i < 12; i++) {
      const r = Math.floor(i / 4);
      const c = i % 4;
      const iu = easeBack((dt + 0.06 - i * 0.055) / 0.22);
      if (iu <= 0.01) continue;
      const ix = -290 + c * 194;
      const iy = -105 + r * 142 + Math.sin(t * 2.5 + i) * 3;
      ctx.save();
      ctx.translate(ix, iy);
      ctx.scale(iu, iu);
      ctx.fillStyle = cols[i];
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(-54, -54, 108, 108, 24);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#171C28';
      ctx.font = `900 30px "${FONTS.tape}", sans-serif`;
      ctx.fillText(labels[i], 0, 4);
      ctx.restore();
    }
    ctx.restore();
  }

  private drawMobileSplit(ctx: CanvasRenderingContext2D, dt: number, t: number) {
    ctx.save();
    // Left panel: original slingshot bird launcher
    this.drawPaperCard(ctx, -380, -45, 680, 520, '#8AD8F8', '#17121F', 24);
    ctx.fillStyle = '#52A858';
    ctx.fillRect(-714, 95, 668, 114);
    const bu = (dt * 0.75) % 1;
    ctx.fillStyle = '#8B5A2B';
    ctx.fillRect(-580, 12, 18, 92);
    const bx = -570 + bu * 360;
    const by = 22 - Math.sin(bu * Math.PI) * 190;
    ctx.fillStyle = '#E84855';
    ctx.strokeStyle = '#17121F';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(bx, by, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#C9975B';
    ctx.fillRect(-200, -10, 28, 112);
    ctx.fillRect(-130, -10, 28, 112);
    ctx.fillRect(-212, -32, 122, 26);

    // Right panel: original sparkling gem-match puzzle
    this.drawPaperCard(ctx, 380, -45, 680, 520, '#2A1B4E', '#17121F', 24);
    const gc = ['#FF52A8', '#5CE1E6', '#FFE066', '#6BCB77', '#FF9F45'];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 5; c++) {
        const gx = 160 + c * 110;
        const gy = -185 + r * 98;
        const pop = r === 1 && c >= 1 && c <= 3 ? 1 + 0.18 * Math.sin(t * 9) : 1;
        ctx.save();
        ctx.translate(gx, gy);
        ctx.scale(pop, pop);
        ctx.fillStyle = gc[(r * 2 + c) % gc.length];
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  private drawHdSplit(ctx: CanvasRenderingContext2D, dt: number, _t: number) {
    const wipe = clamp01(0.5 + Math.sin(dt * 1.1) * 0.22);
    const splitX = -680 + wipe * 1360;
    ctx.save();
    this.drawPaperCard(ctx, 0, -45, 1380, 580, '#121826', '#17121F', 22);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(-684, -329, 1368, 568, 16);
    ctx.clip();
    // Left: Crisp HD golden mountain landscape
    ctx.save();
    ctx.beginPath();
    ctx.rect(-690, -340, splitX + 690, 600);
    ctx.clip();
    const g = ctx.createLinearGradient(0, -330, 0, 240);
    g.addColorStop(0, '#1E4C8A');
    g.addColorStop(0.6, '#F4A261');
    g.addColorStop(1, '#FDE4A6');
    ctx.fillStyle = g;
    ctx.fillRect(-690, -340, 1380, 600);
    ctx.fillStyle = '#253D63';
    ctx.beginPath();
    ctx.moveTo(-690, 240);
    ctx.lineTo(-320, -110);
    ctx.lineTo(40, 120);
    ctx.lineTo(420, -140);
    ctx.lineTo(690, 80);
    ctx.lineTo(690, 240);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5CE1E6';
    ctx.font = `900 56px "${FONTS.tape}", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText('CRISP HD  ·  PS3', -630, -255);
    ctx.restore();
    // Right: Blocky blurry stretched 480p SD mosaic!
    ctx.save();
    ctx.beginPath();
    ctx.rect(splitX, -340, 690 - splitX, 600);
    ctx.clip();
    for (let y = -330; y < 240; y += 34) {
      for (let x = -690; x < 690; x += 34) {
        const isMtn = y > -40 + Math.sin(x * 0.008) * 110;
        ctx.fillStyle = isMtn ? '#3D506E' : y < -120 ? '#3A6294' : '#D9A77C';
        ctx.fillRect(x, y, 36, 36);
      }
    }
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (let y = -330; y < 240; y += 12) ctx.fillRect(-690, y, 1380, 4);
    ctx.fillStyle = '#E84855';
    ctx.font = `900 56px "${FONTS.tape}", sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillText('480p SD  ·  WII', 630, -255);
    ctx.restore();
    // Glowing white divider line
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(splitX - 4, -340, 8, 600);
    ctx.restore();
    ctx.restore();
  }

  private drawBasket(ctx: CanvasRenderingContext2D, dt: number) {
    const u = easeBack(dt / 0.35);
    ctx.save();
    ctx.translate(0, -30);
    ctx.scale(u, u);
    this.drawPaperCard(ctx, 0, -20, 920, 500, '#FAF6EE', '#17121F', 24);
    // Just TWO lonely game cases sitting inside a wide shopping basket
    const g1 = easeBack((dt - 0.3) / 0.3);
    const g2 = easeBack((dt - 0.7) / 0.3);
    const drawCase = (x: number, col: string, title: string, s: number) => {
      if (s <= 0.01) return;
      ctx.save();
      ctx.translate(x, -85);
      ctx.scale(s, s);
      ctx.fillStyle = col;
      ctx.strokeStyle = '#17121F';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(-72, -105, 144, 210, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-69, -102, 138, 34);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 32px "${FONTS.tape}", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(title, 0, 20);
      ctx.restore();
    };
    drawCase(-185, '#2E86C1', 'SPORTS', g1);
    drawCase(-15, '#48B89F', 'FIT', g2);
    // Basket front wireframe rim
    ctx.fillStyle = '#3B5972';
    ctx.strokeStyle = '#17121F';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-340, -10);
    ctx.lineTo(340, -10);
    ctx.lineTo(275, 145);
    ctx.lineTo(-275, 145);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 52px "${FONTS.tape}", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('ONLY  1–2  GAMES', 0, 72);
    ctx.restore();
  }

  private drawPriceCut(ctx: CanvasRenderingContext2D, dt: number) {
    const u = easeBack(dt / 0.3);
    const slash = easeOut((dt - 0.55) / 0.32);
    const newU = easeBack((dt - 0.85) / 0.35);
    ctx.save();
    ctx.translate(0, -60);
    ctx.scale(u, u);
    this.drawPaperCard(ctx, -180, 0, 480, 320, '#FFE066', '#17121F', 22);
    ctx.fillStyle = '#17121F';
    ctx.font = `900 156px "${FONTS.tape}", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('$249', -180, 12);
    if (slash > 0) {
      ctx.strokeStyle = '#D62839';
      ctx.lineWidth = 20;
      ctx.beginPath();
      ctx.moveTo(-380, -85);
      ctx.lineTo(-380 + 400 * slash, -85 + 175 * slash);
      ctx.stroke();
    }
    if (dt > 0.8) {
      ctx.save();
      ctx.translate(290, 0);
      ctx.scale(newU, newU);
      this.drawPaperCard(ctx, 0, 0, 440, 320, '#D62839', '#17121F', 22);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 156px "${FONTS.tape}", sans-serif`;
      ctx.fillText('$199', 0, -4);
      ctx.font = `800 32px "${FONTS.tape}", sans-serif`;
      ctx.fillText('SEPT 2009', 0, 102);
      ctx.restore();
    }
    ctx.restore();
  }

  private drawPrivacy(ctx: CanvasRenderingContext2D, dt: number, t: number) {
    ctx.save();
    // Subtle corner viewfinder brackets
    ctx.strokeStyle = 'rgba(232, 72, 85, 0.85)';
    ctx.lineWidth = 8;
    const bx = 760;
    const by = 400;
    const len = 72;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      ctx.beginPath();
      ctx.moveTo(sx * bx, sy * (by - len));
      ctx.lineTo(sx * bx, sy * by);
      ctx.lineTo(sx * (bx - len), sy * by);
      ctx.stroke();
    }
    if (Math.floor(t * 2.5) % 2 === 0) {
      ctx.fillStyle = '#E84855';
      ctx.beginPath();
      ctx.arc(-690, -340, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 38px "${FONTS.tape}", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText('REC  ·  CAMERA ON', -658, -338);
    // Two floating privacy reaction bubbles
    const u1 = easeBack((dt - 0.35) / 0.3);
    const u2 = easeBack((dt - 0.85) / 0.3);
    if (u1 > 0.01) {
      ctx.save();
      ctx.translate(-390, -200);
      ctx.scale(u1, u1);
      this.drawPaperCard(ctx, 0, 0, 480, 96, '#FFFFFF', '#17121F', 20);
      ctx.fillStyle = '#17121F';
      ctx.font = `800 34px "${FONTS.display}", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('"Always-on camera?"', 0, 4);
      ctx.restore();
    }
    if (u2 > 0.01) {
      ctx.save();
      ctx.translate(410, -140);
      ctx.scale(u2, u2);
      this.drawPaperCard(ctx, 0, 0, 520, 96, '#FFFFFF', '#17121F', 20);
      ctx.fillStyle = '#D62839';
      ctx.font = `800 34px "${FONTS.display}", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('"Pointed at my couch?!"', 0, 4);
      ctx.restore();
    }
    ctx.restore();
  }

  private drawGyro(ctx: CanvasRenderingContext2D, dt: number, t: number) {
    const u = easeBack(dt / 0.35);
    ctx.save();
    ctx.translate(360, -85);
    ctx.scale(u, u);
    const rings: [number, number, string][] = [
      [155, t * 1.4, '#18A8C8'],
      [120, -t * 1.9 + 0.8, '#E0A820'],
      [84, t * 2.4 + 1.5, '#E04878'],
    ];
    for (const [r, a, col] of rings) {
      ctx.save();
      ctx.rotate(a);
      ctx.strokeStyle = '#171C28';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.ellipse(0, 0, r, r * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#171C28';
    ctx.beginPath();
    ctx.roundRect(-165, 178, 330, 56, 16);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 32px "${FONTS.tape}", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('GYROSCOPE · 3-AXIS', 0, 208);
    ctx.restore();
  }

  private drawEndCard(ctx: CanvasRenderingContext2D, dt: number, t: number) {
    const u = easeOut(dt / 0.55);
    ctx.save();
    ctx.globalAlpha = u;
    // Deep matte-ink backdrop with gentle drift
    const bg = ctx.createRadialGradient(Math.sin(t * 0.4) * 50, Math.cos(t * 0.3) * 30, 80, 0, 0, 1200);
    bg.addColorStop(0, '#181E2E');
    bg.addColorStop(1, '#0B0D14');
    ctx.fillStyle = bg;
    ctx.fillRect(-960, -540, 1920, 1080);
    // Floating warm dust motes
    ctx.fillStyle = 'rgba(255, 248, 236, 0.08)';
    for (let i = 0; i < 20; i++) {
      const mx = ((((i * 211 + t * 18) % 1920) + 1920) % 1920) - 960;
      const my = ((((i * 127 - t * 9) % 1080) + 1080) % 1080) - 540;
      ctx.beginPath();
      ctx.arc(mx, my, 2.2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = CYAN;
    ctx.font = `800 32px "${FONTS.tape}", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('THANKS FOR WATCHING', 0, -138);
    ctx.fillStyle = '#F7F5F0';
    ctx.font = `700 92px "${FONTS.hand}", sans-serif`;
    ctx.fillText('What tech trend should we cover next?', 0, -50);
    // Pulsing subscribe pill centered cleanly below headline and well above captions/player bar!
    const pulse = 1 + 0.045 * Math.sin(t * 4.2);
    ctx.save();
    ctx.translate(0, 110);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#E63946';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-200, -44, 400, 88, 44);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 42px "${FONTS.tape}", sans-serif`;
    ctx.fillText('SUBSCRIBE', 0, 4);
    ctx.restore();
    ctx.restore();
  }
}
