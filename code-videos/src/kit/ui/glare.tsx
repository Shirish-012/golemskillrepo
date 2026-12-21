// Sun glare: the "shooting into the sun" look of golden-hour anime cinematography. A soft
// additive bloom around the sun, a thin anamorphic streak, and faint ghosts mirrored through
// the frame centre. Follows the sun's true screen position every frame; fades out when the sun
// leaves the frame or a prop/hill blocks it. Strength comes from the mood (sky.sunGlow).
import {Node, NodeProps} from '@motion-canvas/2d';
import * as THREE from 'three';
import {tick} from '../tick';
import type {World} from '../world/env';
import type {Rig} from '../world/rig';

export interface GlareProps extends NodeProps {
  world: World;
  rig: Rig;
  /** Overall multiplier (0 disables). */
  strength?: number;
}

export class SunGlare extends Node {
  private readonly world: World;
  private readonly rig: Rig;
  public strength: number;
  private readonly ray = new THREE.Raycaster();

  public constructor(props: GlareProps) {
    super(props);
    this.world = props.world;
    this.rig = props.rig;
    this.strength = props.strength ?? 1;
  }

  protected override draw(ctx: CanvasRenderingContext2D) {
    tick();
    const w = this.world;
    const sky = w.sky0;
    const k0 = this.strength * sky.sunGlow;
    if (k0 <= 0.01 || sky.sunElev < -1) return;
    const cam = this.rig.camera;
    const dir = w.sunDir();
    const sunPos = cam.position.clone().addScaledVector(dir, 900);
    if (!this.rig.inFront(sunPos)) return;
    const [x, y] = this.rig.project(sunPos);
    const {w: W, h: H} = this.rig.view;
    // fade as the sun nears / leaves the frame edges
    const ex = Math.max(0, Math.abs(x) - W / 2) / 260;
    const ey = Math.max(0, Math.abs(y) - H / 2) / 260;
    const edge = Math.max(0, 1 - Math.hypot(ex, ey));
    if (edge <= 0) return;
    // occlusion by hills and props (one ray per frame)
    this.ray.set(cam.position, dir);
    this.ray.far = 880;
    const hit = this.ray.intersectObjects([w.hills, w.root], true).some(h => !h.object.userData.isOutline);
    if (hit) return;
    const k = k0 * edge;
    const c = new THREE.Color(sky.sun);
    const rgb = (a: number, m = 1) => `rgba(${Math.round(c.r * 255 * m)},${Math.round(c.g * 255 * m)},${Math.round(c.b * 255 * m)},${a})`;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // bloom
    const g = ctx.createRadialGradient(x, y, 0, x, y, 560);
    g.addColorStop(0, rgb(0.42 * k));
    g.addColorStop(0.18, rgb(0.16 * k));
    g.addColorStop(1, rgb(0));
    ctx.fillStyle = g;
    ctx.fillRect(x - 560, y - 560, 1120, 1120);
    // anamorphic streak
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.018);
    const s = ctx.createRadialGradient(0, 0, 0, 0, 0, 900);
    s.addColorStop(0, rgb(0.5 * k));
    s.addColorStop(0.4, rgb(0.12 * k));
    s.addColorStop(1, rgb(0));
    ctx.fillStyle = s;
    ctx.beginPath();
    ctx.arc(0, 0, 900, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // ghosts mirrored through the centre
    const ghosts: [number, number, number][] = [[0.38, 46, 0.05], [-0.42, 92, 0.035], [-0.95, 150, 0.03]];
    for (const [f, r, a] of ghosts) {
      const gx = x * f;
      const gy = y * f;
      const gg = ctx.createRadialGradient(gx, gy, r * 0.6, gx, gy, r);
      gg.addColorStop(0, rgb(a * k, 0.8));
      gg.addColorStop(1, rgb(0));
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(gx, gy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
