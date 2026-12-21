// Cartoon physics accents, all 3D and lit (no 2D stickers over the world):
// puffs of dust, an impact ring, confetti, rain. Deterministic (useRandom).
import * as THREE from 'three';
import {ThreadGenerator, easeOutCubic, tween, useRandom, useTime} from '@motion-canvas/core';
import {toon} from './toon';

/** Dust/smoke puff: soft balls that pop out, rise a little and shrink away. */
export function* puff(parent: THREE.Object3D, at: THREE.Vector3Like, color = '#fff6ea', n = 9, size = 0.28, duration = 0.7): ThreadGenerator {
  const rnd = useRandom();
  const g = new THREE.Group();
  g.position.set(at.x, at.y, at.z);
  parent.add(g);
  const balls = Array.from({length: n}, () => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(size * (0.6 + rnd.nextFloat() * 0.6), 2), toon(color, {shade: 'soft', rim: 0.6}));
    const a = rnd.nextFloat() * Math.PI * 2;
    const dir = new THREE.Vector3(Math.cos(a), 0.25 + rnd.nextFloat() * 0.5, Math.sin(a));
    m.castShadow = true;
    g.add(m);
    return {m, dir, sp: 0.6 + rnd.nextFloat() * 0.8};
  });
  yield* tween(duration, v => {
    const t = easeOutCubic(v);
    for (const b of balls) {
      b.m.position.copy(b.dir).multiplyScalar(t * b.sp);
      const s = Math.sin(Math.min(1, v * 1.6) * Math.PI) * (1 - v * 0.4);
      b.m.scale.setScalar(Math.max(0.001, s));
    }
  });
  parent.remove(g);
}

/** Flat ring that expands on the ground at an impact. */
export function* ring(parent: THREE.Object3D, at: THREE.Vector3Like, color = '#ffffff', radius = 1.4, duration = 0.45): ThreadGenerator {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1, 48),
    new THREE.MeshBasicMaterial({color, transparent: true, side: THREE.DoubleSide}),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(at.x, at.y + 0.02, at.z);
  parent.add(m);
  yield* tween(duration, v => {
    const t = easeOutCubic(v);
    m.scale.setScalar(0.1 + t * radius);
    (m.material as THREE.MeshBasicMaterial).opacity = 1 - v;
  });
  parent.remove(m);
}

/** Paper confetti burst (celebration / "you win" beats). */
export function* confetti(parent: THREE.Object3D, at: THREE.Vector3Like, colors: string[], n = 40, duration = 1.6): ThreadGenerator {
  const rnd = useRandom();
  const geo = new THREE.PlaneGeometry(0.09, 0.14);
  const bits = Array.from({length: n}, () => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color: colors[rnd.nextInt(0, colors.length)], side: THREE.DoubleSide, roughness: 0.6}));
    m.position.set(at.x, at.y, at.z);
    parent.add(m);
    const a = rnd.nextFloat() * Math.PI * 2;
    return {
      m,
      v: new THREE.Vector3(Math.cos(a) * (0.6 + rnd.nextFloat()), 3 + rnd.nextFloat() * 2.5, Math.sin(a) * (0.6 + rnd.nextFloat())),
      spin: new THREE.Vector3(rnd.nextFloat() * 9, rnd.nextFloat() * 9, rnd.nextFloat() * 9),
    };
  });
  yield* tween(duration, v => {
    const t = v * duration;
    for (const b of bits) {
      b.m.position.set(at.x + b.v.x * t, at.y + b.v.y * t - 4.5 * t * t, at.z + b.v.z * t);
      b.m.rotation.set(b.spin.x * t, b.spin.y * t, b.spin.z * t);
    }
  });
  for (const b of bits) parent.remove(b.m);
}

/** Rain: thin streaks falling in a box around `center`. Background task: `yield rain(...)`. */
export function* rain(parent: THREE.Object3D, center: THREE.Vector3Like, size = 10, n = 400, color = '#cfd9ff'): ThreadGenerator {
  const rnd = useRandom();
  const geo = new THREE.CylinderGeometry(0.008, 0.008, 0.45, 4);
  const mat = new THREE.MeshBasicMaterial({color, transparent: true, opacity: 0.55});
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  const seeds = Array.from({length: n}, () => [rnd.nextFloat(), rnd.nextFloat(), rnd.nextFloat(), 0.7 + rnd.nextFloat() * 0.6]);
  parent.add(mesh);
  const m4 = new THREE.Matrix4();
  while (true) {
    const t = useTime();
    seeds.forEach(([x, z, ph, sp], i) => {
      const y = 9 - (((t * sp * 9 + ph * 9) % 9) + 9) % 9;
      m4.makeTranslation(center.x + (x - 0.5) * size, center.y + y, center.z + (z - 0.5) * size);
      mesh.setMatrixAt(i, m4);
    });
    mesh.instanceMatrix.needsUpdate = true;
    yield;
  }
}
