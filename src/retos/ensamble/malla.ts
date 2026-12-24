import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { cruz, punto, resta, type Poliedro } from '../../geo/entero.ts';

const ESCALA = 1 / 6; // 12 unidades enteras = lado 2
/** Convierte una pieza exacta en una malla con cantos biselados. Las caras quedan en su plano original. */
export function malla(p: Poliedro, bisel = 0.045): THREE.BufferGeometry {
  const planos = p.caras.map((c) => {
    const a = p.vertices[c[0]!]!;
    const n = cruz(resta(p.vertices[c[1]!]!, a), resta(p.vertices[c[2]!]!, a));
    const l = Math.sqrt(punto(n, n));
    return { n: new THREE.Vector3(n[0] / l, n[1] / l, n[2] / l), d: (punto(n, a) / l) * ESCALA };
  });
  const puntos: THREE.Vector3[] = [];
  const m = new THREE.Matrix3();
  for (let i = 0; i < planos.length; i++) for (let j = i + 1; j < planos.length; j++) for (let k = j + 1; k < planos.length; k++) {
    const t = [planos[i]!, planos[j]!, planos[k]!] as const;
    m.set(t[0].n.x, t[0].n.y, t[0].n.z, t[1].n.x, t[1].n.y, t[1].n.z, t[2].n.x, t[2].n.y, t[2].n.z);
    if (Math.abs(m.determinant()) < 1e-6) continue;
    const v = new THREE.Vector3(...(t.map((q) => q.d - bisel) as [number, number, number])).applyMatrix3(m.invert());
    if (planos.some((q) => q.n.dot(v) > q.d - bisel + 1e-6)) continue;
    const toca = planos.filter((q) => Math.abs(q.n.dot(v) - (q.d - bisel)) < 1e-6);
    for (const q of toca) puntos.push(v.clone().addScaledVector(q.n, bisel));
    for (let a = 0; a < toca.length; a++) for (let b = a + 1; b < toca.length; b++) {
      const s = toca[a]!.n.clone().add(toca[b]!.n);
      if (s.lengthSq() > 0.05) puntos.push(v.clone().addScaledVector(s.normalize(), bisel * 0.98));
    }
  }
  // Quita puntos repetidos, que confunden a la envolvente convexa.
  const unicos = puntos.filter((a, i) => !puntos.slice(0, i).some((b) => a.distanceToSquared(b) < 1e-8));
  return new ConvexGeometry(unicos);
}
export function centroide(p: Poliedro): THREE.Vector3 {
  const c = new THREE.Vector3();
  for (const v of p.vertices) c.add(new THREE.Vector3(...v));
  return c.multiplyScalar(ESCALA / p.vertices.length);
}
