// The build wave (slow-train S4): a fresh stretch of line laid in one sweep racing to the
// horizon. Sleepers drop onto the empty bed, the rails run out along them, masts spring up and
// the wires string out last. While it plays, hide the line's own sleepers, rails and catenary
// (LineSet.parts); everything here is a function of the wave front, so scrubbing is exact.
import * as THREE from 'three';
import {easeOutBack} from '@motion-canvas/core';
import {outline, shadows, toon} from '@kit/world/toon';
import {LINE} from './line';

const L = LINE;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export interface Wave {
  group: THREE.Group;
  /** Lay everything between `near` and the front (world z; the front runs from near toward far). */
  update(front: number): void;
}

export function buildWave(near: number, far: number): Wave {
  const g = new THREE.Group();
  g.visible = false;

  // sleepers: drop from above and settle (instanced, matrices rewritten per frame)
  const pitch = 0.65;
  const n = Math.floor((near - far) / pitch);
  const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(2.5, 0.16, 0.26), toon('#CFC8BC', {shade: 'soft', rim: 0.4}), n * L.tracks.length);
  sl.receiveShadow = true;
  sl.userData.noOutline = true;
  g.add(sl);

  // rails: unit-length bars from z = 0 toward -z, scaled to the laid length
  const railMat = toon('#B4B9C4', {shade: 'crisp', rim: 1.4, highlight: 0.6});
  const rails: THREE.Mesh[] = [];
  for (const x of L.tracks) {
    for (const s of [-1, 1]) {
      const geo = new THREE.BoxGeometry(0.075, L.rail - L.bed - 0.16, 1);
      geo.translate(0, 0, -0.5);
      const r = new THREE.Mesh(geo, railMat);
      r.position.set(x + (s * L.gauge) / 2, (L.rail + L.bed + 0.16) / 2, near);
      r.castShadow = true;
      r.userData.noOutline = true;
      g.add(r);
      rails.push(r);
    }
  }

  // masts: pole on a base with the cantilever, built once and cloned; they spring up from the ground
  const steel = toon('#5E6B6A', {shade: 'crisp', rim: 0.6});
  const white = toon('#F1EEE6', {shade: 'crisp', rim: 0.5});
  const reach = L.mastX - L.tracks[1] + 0.6;
  const mast = (s: number) => {
    const m = new THREE.Group();
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, rz = 0) => {
      const o = new THREE.Mesh(geo, mat);
      o.position.set(x, y, 0);
      o.rotation.z = rz;
      m.add(o);
    };
    add(new THREE.BoxGeometry(0.3, 7.4, 0.3), steel, 0, 3.7);
    add(new THREE.BoxGeometry(0.7, 0.5, 0.7), toon('#B9B2A6', {shade: 'soft', rim: 0.3}), 0, 0.25);
    add(new THREE.CylinderGeometry(0.06, 0.06, reach, 10), steel, -s * (reach / 2), L.messenger, Math.PI / 2);
    const stayLen = Math.hypot(reach * 0.75, 1.0);
    add(new THREE.CylinderGeometry(0.045, 0.045, stayLen, 8), steel, -s * ((reach * 0.75) / 2), L.messenger - 0.5, s * (Math.PI / 2 - Math.atan2(1.0, reach * 0.75)));
    add(new THREE.CylinderGeometry(0.09, 0.09, 0.42, 12), white, -s * 0.45, L.messenger, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.03, 0.03, L.messenger - L.contact, 6), steel, -s * (L.mastX - L.tracks[1]), (L.messenger + L.contact) / 2);
    shadows(m, true, true);
    outline(m, 2.2);
    return m;
  };
  const masts: {g: THREE.Group; z: number}[] = [];
  for (let z = near - 6; z > far; z -= L.mastEvery) {
    for (const s of [-1, 1]) {
      const m = mast(s);
      m.position.set(s * L.mastX, 0, z);
      m.scale.set(1, 0.0001, 1);
      g.add(m);
      masts.push({g: m, z});
    }
  }

  // contact wires: run out last, behind the masts
  const wireMat = toon('#2C2F38', {shade: 'crisp', rim: 0.2});
  const wires: THREE.Mesh[] = [];
  for (const x of L.tracks) {
    const geo = new THREE.CylinderGeometry(0.016, 0.016, 1, 5);
    geo.rotateX(Math.PI / 2);
    geo.translate(0, 0, -0.5);
    const w = new THREE.Mesh(geo, wireMat);
    w.position.set(x, L.contact, near);
    w.userData.noOutline = true;
    g.add(w);
    wires.push(w);
  }

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  return {
    group: g,
    update(front) {
      // sleepers settle over the 9 m behind the front
      let i = 0;
      for (const x of L.tracks) {
        for (let k = 0; k < n; k++) {
          const z = near - k * pitch;
          const u = clamp01((z - front) / 9);
          const e = u <= 0 ? 0 : easeOutBack(u);
          pos.set(x, L.bed + 0.08 + 1.1 * (1 - u) * (1 - u), z);
          scl.setScalar(Math.max(0.0001, Math.min(1.08, e)));
          sl.setMatrixAt(i++, m4.compose(pos, q, scl));
        }
      }
      sl.instanceMatrix.needsUpdate = true;
      // rails 6 m behind the front, wires 40 m behind
      const railLen = Math.max(0.0001, near - (front + 6));
      for (const r of rails) r.scale.z = railLen;
      const wireLen = Math.max(0.0001, near - (front + 40));
      for (const w of wires) w.scale.z = wireLen;
      // masts spring up over the 16 m behind a point 10 m behind the front
      for (const m of masts) {
        const u = clamp01((m.z - front - 10) / 16);
        m.g.scale.y = u <= 0 ? 0.0001 : Math.max(0.0001, easeOutBack(u));
        m.g.visible = u > 0;
      }
    },
  };
}
