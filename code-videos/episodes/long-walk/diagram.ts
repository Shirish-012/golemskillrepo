// Floor diagrams for long-walk: a walking route drawn on the floor as a bright ribbon with an ink
// edge, marching chevrons and round caps. Unlit and never outlined (a graphic inside the world,
// like the kit's LaneFlow), drawn just above the floor and under the people.
//
//   const r = new RouteLine(points, {color})   points: a floor polyline (y ignored)
//   r.draw(u, t)                               reveal the first u (0..1); chevrons march with t
//   r.at(u)                                    the point at fraction u (for pins and walkers)
//   r.widen(k)                                 draw k times as wide (chevrons keep their shape),
//                                              e.g. growing with the camera height on a pull-up
import * as THREE from 'three';

function chevrons(color: string, ink: string) {
  const W = 256;
  const H = 128;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = color;
  g.fillRect(0, 0, W, H);
  // one chevron per tile, pointing along +u (the walking direction)
  g.fillStyle = ink;
  g.globalAlpha = 0.85;
  g.beginPath();
  g.moveTo(W * 0.62, H * 0.5);
  g.lineTo(W * 0.4, H * 0.14);
  g.lineTo(W * 0.27, H * 0.14);
  g.lineTo(W * 0.49, H * 0.5);
  g.lineTo(W * 0.27, H * 0.86);
  g.lineTo(W * 0.4, H * 0.86);
  g.closePath();
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class RouteLine {
  public readonly group = new THREE.Group();
  public readonly length: number;
  private readonly pts: THREE.Vector3[] = [];
  private readonly cum: number[] = [];
  private readonly top: THREE.BufferGeometry;
  private readonly under: THREE.BufferGeometry;
  private readonly tex: THREE.Texture;
  private readonly tile: number;
  private readonly head: THREE.Mesh;
  private readonly headInk: THREE.Mesh;
  private readonly startCap = new THREE.Group();
  /** Width multiplier, read by the ribbons' vertex shader. */
  private readonly widenU = {value: 1};
  private k = 1;

  public constructor(path: THREE.Vector3[], o: {width?: number; color?: string; ink?: string; y?: number; tile?: number; step?: number} = {}) {
    const w = o.width ?? 1.6;
    const y = o.y ?? 0.06;
    const step = o.step ?? 0.25;
    this.tile = o.tile ?? w * 2;
    // resample the polyline evenly so the reveal moves at a constant speed
    let L = 0;
    const seg: number[] = [0];
    for (let i = 1; i < path.length; i++) seg.push((L += path[i].distanceTo(path[i - 1])));
    this.length = L;
    const n = Math.max(2, Math.ceil(L / step));
    let j = 0;
    for (let i = 0; i <= n; i++) {
      const s = (i / n) * L;
      while (j < path.length - 2 && seg[j + 1] < s) j++;
      const u = (s - seg[j]) / Math.max(1e-6, seg[j + 1] - seg[j]);
      this.pts.push(path[j].clone().lerp(path[j + 1], u).setY(y));
      this.cum.push(s);
    }
    // ribbon vertices sit on the centre line; 'offs' holds each one's half-width offset, scaled in
    // the vertex shader so the ribbon can widen without rebuilding (see widen)
    const ribbon = (width: number, dy: number) => {
      const pos: number[] = [];
      const offs: number[] = [];
      const uv: number[] = [];
      const idx: number[] = [];
      for (let i = 0; i < this.pts.length; i++) {
        const a = this.pts[Math.max(0, i - 1)];
        const b = this.pts[Math.min(this.pts.length - 1, i + 1)];
        const d = b.clone().sub(a).setY(0).normalize();
        const nx = -d.z;
        const nz = d.x;
        const p = this.pts[i];
        pos.push(p.x, p.y + dy, p.z, p.x, p.y + dy, p.z);
        offs.push(nx * width * 0.5, 0, nz * width * 0.5, -nx * width * 0.5, 0, -nz * width * 0.5);
        uv.push(this.cum[i] / this.tile, 1, this.cum[i] / this.tile, 0);
        if (i < this.pts.length - 1) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('offs', new THREE.Float32BufferAttribute(offs, 3));
      g.setIndex(idx);
      return g;
    };
    const color = o.color ?? '#FFD23F';
    const ink = o.ink ?? '#2A1C2C';
    this.tex = chevrons(color, ink);
    const topMat = new THREE.MeshBasicMaterial({map: this.tex, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4});
    const inkMat = new THREE.MeshBasicMaterial({color: ink, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
    this.top = ribbon(w, 0.004);
    this.under = ribbon(w + Math.max(0.3, w * 0.35), 0);
    const widenU = this.widenU;
    for (const m of [topMat, inkMat]) {
      m.onBeforeCompile = sh => {
        sh.uniforms.uWiden = widenU;
        sh.vertexShader =
          'attribute vec3 offs;\nuniform float uWiden;\n' +
          sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = vec3(position) + offs * uWiden;');
      };
    }
    const topMesh = new THREE.Mesh(this.top, topMat);
    const underMesh = new THREE.Mesh(this.under, inkMat);
    // the bounds only cover the centre line
    topMesh.frustumCulled = false;
    underMesh.frustumCulled = false;
    // round caps: a start dot and a head dot that rides the reveal
    const capTop = new THREE.MeshBasicMaterial({color, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4});
    const capInk = new THREE.MeshBasicMaterial({color: ink, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
    const disc = (r: number, mat: THREE.Material, dy: number) => {
      const d = new THREE.Mesh(new THREE.CircleGeometry(r, 32).rotateX(-Math.PI / 2), mat);
      d.position.y = dy;
      return d;
    };
    const start = this.startCap;
    start.add(disc(w * 0.5 + Math.max(0.15, w * 0.175), capInk, 0), disc(w * 0.5, capTop, 0.004));
    start.position.copy(this.pts[0]);
    this.headInk = disc(w * 0.5 + Math.max(0.15, w * 0.175), capInk, 0);
    this.head = disc(w * 0.5, capTop, 0.004);
    this.group.add(underMesh, topMesh, start, this.headInk, this.head);
    this.group.traverse(c => {
      c.userData.noOutline = true;
      c.renderOrder = 2;
      (c as THREE.Mesh).castShadow = false;
      (c as THREE.Mesh).receiveShadow = false;
      c.raycast = () => {};
    });
    this.draw(0);
  }

  /** Point at fraction u of the route (floor height of the ribbon). */
  public at(u: number) {
    const s = THREE.MathUtils.clamp(u, 0, 1) * this.length;
    let i = 0;
    while (i < this.cum.length - 2 && this.cum[i + 1] < s) i++;
    const f = (s - this.cum[i]) / Math.max(1e-6, this.cum[i + 1] - this.cum[i]);
    return this.pts[i].clone().lerp(this.pts[i + 1], THREE.MathUtils.clamp(f, 0, 1));
  }

  /** Reveal the first u of the route; the chevrons march along it at 1.2 m/s of time t. */
  public draw(u: number, t = 0) {
    const k = Math.round(THREE.MathUtils.clamp(u, 0, 1) * (this.pts.length - 1));
    this.group.visible = u > 0;
    this.top.setDrawRange(0, k * 6);
    this.under.setDrawRange(0, k * 6);
    const p = this.pts[k];
    this.head.position.set(p.x, p.y + 0.004, p.z);
    this.headInk.position.set(p.x, p.y, p.z);
    this.tex.offset.x = -(t * 1.2) / (this.tile * this.k);
  }

  /** Draw the route k times as wide (ribbons, ink edge and caps); the chevrons stretch with it. */
  public widen(k: number) {
    this.k = k;
    this.widenU.value = k;
    this.tex.repeat.x = 1 / k;
    this.startCap.scale.set(k, 1, k);
    this.head.scale.set(k, 1, k);
    this.headInk.scale.set(k, 1, k);
  }
}
