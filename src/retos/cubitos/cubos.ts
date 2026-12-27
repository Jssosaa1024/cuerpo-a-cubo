import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { suave } from '../../taller/reto.ts';
import { clave, type Celda } from './logica.ts';

const GEO = new RoundedBoxGeometry(0.97, 0.97, 0.97, 2, 0.07);
/** Muchos cubitos en una sola llamada de dibujo. Aparecen con un pequeño salto. */
export class Cubos {
  malla: THREE.InstancedMesh; private escala = new Map<string, number>(); private celdas: Celda[] = [];
  constructor(color: string, max = 400, opacidad = 1) {
    this.malla = new THREE.InstancedMesh(GEO, new THREE.MeshStandardMaterial({ color, roughness: 0.6, transparent: opacidad < 1, opacity: opacidad, depthWrite: opacidad === 1 }), max);
    this.malla.count = 0; this.malla.castShadow = this.malla.receiveShadow = opacidad === 1; this.malla.frustumCulled = false;
  }
  pon(celdas: Celda[], color?: (c: Celda) => THREE.ColorRepresentation) {
    const k = new Set(celdas.map(clave)); for (const c of [...this.escala.keys()]) if (!k.has(c)) this.escala.delete(c);
    this.celdas = celdas;
    if (color) { const t = new THREE.Color(); celdas.forEach((c, i) => this.malla.setColorAt(i, t.set(color(c)))); if (this.malla.instanceColor) this.malla.instanceColor.needsUpdate = true; }
  }
  actualiza(dt: number) {
    const m = new THREE.Matrix4();
    this.celdas.forEach((c, i) => { const k = clave(c), e = this.escala.get(k) ?? 0.4, n = e + (1 - e) * suave(dt, 22); this.escala.set(k, n); this.malla.setMatrixAt(i, m.makeScale(n, n, n).setPosition(c[0] + 0.5, c[1] + 0.5, c[2] + 0.5)); });
    this.malla.count = this.celdas.length; this.malla.instanceMatrix.needsUpdate = true;
  }
  quita() { (this.malla.material as THREE.Material).dispose(); this.malla.dispose(); }
}
export interface Toque { celda: Celda; normal: Celda; d: number }
/** El cubito que atraviesa el rayo, y por qué cara entra. */
export function tocaCubo(rayo: THREE.Ray, celdas: Celda[]): Toque | null {
  const b = new THREE.Box3(), h = new THREE.Vector3(); let mejor: Toque | null = null;
  for (const c of celdas) {
    b.min.set(...c); b.max.set(c[0] + 1, c[1] + 1, c[2] + 1);
    if (!rayo.intersectBox(b, h)) continue;
    const d = h.distanceTo(rayo.origin); if (mejor && d >= mejor.d) continue;
    const l = [h.x - c[0] - 0.5, h.y - c[1] - 0.5, h.z - c[2] - 0.5], e = l.reduce((m, v, i) => (Math.abs(v) > Math.abs(l[m]!) ? i : m), 0);
    const n = [0, 0, 0]; n[e] = Math.sign(l[e]!); mejor = { celda: c, normal: n as unknown as Celda, d };
  }
  return mejor;
}
/** Dónde corta el rayo el plano `eje = valor`. */
export function enPlano(rayo: THREE.Ray, eje: 0 | 1 | 2, valor: number) {
  const o = rayo.origin.getComponent(eje), v = rayo.direction.getComponent(eje), t = (valor - o) / v;
  return Number.isFinite(t) && t > 0 ? rayo.at(t, new THREE.Vector3()) : null;
}
export function rejilla(nx: number, nz: number, color: string, grosor = 0.035) {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color });
  for (let i = 0; i <= nx; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(grosor, 0.012, nz), m); l.position.set(i, 0, nz / 2); g.add(l); }
  for (let i = 0; i <= nz; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(nx, 0.012, grosor), m); l.position.set(nx / 2, 0, i); g.add(l); }
  return g;
}
