// Explainer overlays for top-down shots. LaneFlow: a glowing strip over one lane with chevrons
// that scroll with that lane's actual travel, so speeds read at a glance (a stopped lane's
// chevrons stop). Unlit, no outline, drawn just above the asphalt and under the cars.
import * as THREE from 'three';

function chevronTexture(color: string) {
  const W = 128, H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  // soft-edged band
  const band = g.createLinearGradient(0, 0, W, 0);
  band.addColorStop(0, 'rgba(255,255,255,0)');
  band.addColorStop(0.16, 'rgba(255,255,255,0.32)');
  band.addColorStop(0.84, 'rgba(255,255,255,0.32)');
  band.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = band;
  g.fillRect(0, 0, W, H);
  // chevron pointing up (the travel direction)
  g.fillStyle = '#fff';
  g.beginPath();
  g.moveTo(W * 0.5, H * 0.22);
  g.lineTo(W * 0.86, H * 0.5);
  g.lineTo(W * 0.86, H * 0.66);
  g.lineTo(W * 0.5, H * 0.38);
  g.lineTo(W * 0.14, H * 0.66);
  g.lineTo(W * 0.14, H * 0.5);
  g.closePath();
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.colorSpace = THREE.NoColorSpace;
  return {tex, color: new THREE.Color(color)};
}

export class LaneFlow {
  public readonly mesh: THREE.Mesh;
  /** 0..1; animate it (e.g. with a tween in a thread) to show or hide the strip. */
  public opacity = 0;
  private readonly mat: THREE.MeshBasicMaterial;
  private readonly tex: THREE.Texture;

  public constructor(width: number, color: string, o: {length?: number; tile?: number} = {}) {
    const length = o.length ?? 160;
    const tile = o.tile ?? 7;
    const {tex, color: c} = chevronTexture(color);
    tex.repeat.set(1, length / tile);
    this.tex = tex;
    this.tile = tile;
    this.mat = new THREE.MeshBasicMaterial({map: tex, color: c, transparent: true, opacity: 0, depthWrite: false});
    this.mat.polygonOffset = true;
    this.mat.polygonOffsetFactor = -2;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.92, length).rotateX(-Math.PI / 2), this.mat);
    this.mesh.renderOrder = 2;
    this.mesh.userData.noOutline = true;
    this.mesh.visible = false;
  }

  private readonly tile: number;

  public setColor(color: string) {
    this.mat.color.set(color);
  }

  /** Place over the lane centred at (x, z) and scroll by the distance that lane has driven. */
  public update(x: number, z: number, distance: number) {
    this.mesh.position.set(x, 0.05, z);
    this.tex.offset.y = -distance / this.tile;
    this.mat.opacity = this.opacity;
    this.mesh.visible = this.opacity > 0.002;
  }
}
