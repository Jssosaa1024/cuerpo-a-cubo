import * as THREE from 'three';
import { bloque, pinta, plano, RetoFichas, type Sitio } from '../../taller/fichas.ts';
import { vibra, type Contexto, type FichaReto } from '../../taller/reto.ts';
import { final, llega, pasa, RUTAS, seHunde, uniones, type Ruta, type Tramo } from './logica.ts';

const FONDO = 1.5, GRUESO = 0.32, TINTES = ['#f2503b', '#2c4bd8', '#1b8a5f', '#7d3fa6'];
const sube = (n: number) => (n < 0 ? `baja ${-n}` : `sube ${n}`);
/** Un tablón inclinado, centrado en la mitad del tramo. */
function tablon([a, s]: Tramo, color: string) {
  const f = new THREE.Shape(); f.moveTo(-a / 2, -s / 2); f.lineTo(a / 2, s / 2); f.lineTo(a / 2, s / 2 - GRUESO); f.lineTo(-a / 2, -s / 2 - GRUESO); f.closePath();
  const geo = new THREE.ExtrudeGeometry(f, { depth: FONDO, bevelEnabled: false }); geo.translate(0, 0, -FONDO / 2);
  const g = new THREE.Group(), m = new THREE.Mesh(geo, pinta(color)); m.receiveShadow = true; g.add(m);
  for (const x of [-1, 1]) g.add(bloque(0.1, 0.1, FONDO + 0.06, pinta('#1d2742'), (x * (a - 0.12)) / 2, (x * s) / 2 - GRUESO / 2));
  return g;
}
/** Las fichas puestas forman una fila: el `lugar` es el puesto en la fila, sin huecos. */
class RetoRampa extends RetoFichas {
  caja: THREE.Box3; mirada = { yaw: 0.3, pitch: 0.22 };
  private r: Ruta; private pelota: THREE.Mesh; private aros: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] = []; private postes: THREE.Mesh[] = []; private nudos: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = []; private bandera: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  constructor(ctx: Contexto, r: Ruta) {
    super(ctx); this.r = r; this.alcance = 2.4; const [X, Y] = r.meta, alto = Math.max(Y, ...(r.aros ?? []).map((a) => a[1])) + 2;
    const piso = bloque(X + 5.4, 0.25, 3.4, pinta('#fbf3df'), X / 2, -0.46); piso.receiveShadow = true; this.grupo.add(piso);
    // Tablero de cuadros de 1 × 1, para contar avance y subida.
    this.grupo.add(bloque(X, alto, 0.1, pinta('#fffaf0'), X / 2, alto / 2 - 0.33, -1.25));
    for (let i = 0; i <= X; i++) this.grupo.add(bloque(i % 5 ? 0.03 : 0.07, alto - 0.33, 0.01, plano(i % 5 ? '#d9cba6' : '#a8b9b5'), i, (alto - 0.33) / 2, -1.19));
    for (let j = 0; j < alto; j++) this.grupo.add(bloque(X, j % 5 ? 0.03 : 0.07, 0.01, plano(j % 5 ? '#d9cba6' : '#a8b9b5'), X / 2, j, -1.19));
    const sal = bloque(2, 0.34, FONDO + 0.3, pinta('#1d2742'), -1, -0.17), lle = bloque(2, Y + 0.33, FONDO + 0.3, pinta('#1d2742'), X + 1, (Y - 0.33) / 2); sal.receiveShadow = lle.receiveShadow = true; this.grupo.add(sal, lle);
    this.grupo.add(bloque(0.09, 1.7, 0.09, pinta('#1d2742'), X + 1.6, Y + 0.85, -0.5)); this.bandera = bloque(0.9, 0.55, 0.05, pinta('#f4b52e'), X + 1.15, Y + 1.4, -0.5); this.grupo.add(this.bandera);
    for (const [x, y] of r.aros ?? []) { const a = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.11, 12, 40), pinta('#f4b52e')); a.rotation.y = Math.PI / 2; a.scale.set(0.95, 0.75, 1); a.position.set(x, y + 0.12, 0); this.aros.push(a); this.grupo.add(a); }
    const tipos = [...new Set(r.tramos.map(String))]; r.tramos.forEach((t) => this.nueva(tablon(t, TINTES[tipos.indexOf(String(t))]!), 2.2));
    for (let i = 0; i <= r.tramos.length; i++) { const p = bloque(0.16, 1, 0.16, pinta('#8a93a8')), n = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12), plano('#2c4bd8')); this.postes.push(p); this.nudos.push(n); this.grupo.add(p, n); }
    this.pelota = new THREE.Mesh(new THREE.SphereGeometry(0.34, 28, 20), pinta('#f07ba6', { roughness: 0.35 })); this.pelota.castShadow = true; this.grupo.add(this.pelota);
    this.caja = new THREE.Box3(new THREE.Vector3(-2.2, -0.6, -1.2), new THREE.Vector3(X + 2.2, alto - 0.2, 1));
  }
  /** Fichas de la rampa en orden; la que se está arrastrando no cuenta. */
  private fila() { return this.fichas.flatMap((f, i) => (f.lugar === null ? [] : [i])).sort((a, b) => this.fichas[a]!.lugar! - this.fichas[b]!.lugar!); }
  private tramos() { return this.fila().map((i) => this.r.tramos[i]!); }
  /** La fila como quedaría si se suelta aquí la ficha que va en el dedo. */
  private previa() { const l = this.fila(), a = this.arrastre; if (a && a.ranura !== null) l.splice(Math.min(a.ranura, l.length), 0, a.i); return l; }
  protected override lleva(i: number, r: number | null) { const l = this.fila().filter((j) => j !== i); if (r !== null) l.splice(Math.min(r, l.length), 0, i); this.fichas[i]!.lugar = null; l.forEach((j, k) => (this.fichas[j]!.lugar = k)); return true; }
  /** También se puede soltar donde va a quedar: con su mitad adelante de la punta. */
  protected tambien(v: THREE.Vector3, i: number | null) { const t = i === null ? null : this.r.tramos[i]; return t ? [new THREE.Vector3(v.x + t[0] / 2, v.y + t[1] / 2, 0)] : []; }
  ranuras() { const l = this.fila(); if (this.arrastre || this.elegida === null || this.fichas[this.elegida]!.lugar === null) return uniones(l.map((i) => this.r.tramos[i]!)).map(([x, y]) => new THREE.Vector3(x, y, 0)); return l.map((_, k) => { const [x, y] = uniones(l.slice(0, k).map((i) => this.r.tramos[i]!)).at(-1)!; return new THREE.Vector3(x, y, 0); }); }
  sitio(i: number): Sitio { const l = this.previa(), k = l.indexOf(i), [x, y] = final(l.slice(0, Math.max(0, k)).map((j) => this.r.tramos[j]!)), t = this.r.tramos[i]!; return { p: new THREE.Vector3(x + t[0] / 2, y + t[1] / 2, 0) }; }
  protected override rotulo(i: number) { const [a, s] = this.r.tramos[i]!; return this.fichas[i]!.lugar === null && this.arrastre?.i !== i ? { texto: `${a} y ${String(s).replace('-', '−')}` } : null; }
  protected override cuadro(dt: number) {
    const l = this.previa().map((i) => this.r.tramos[i]!), u = uniones(l), libres = this.ranuras(), marca = this.arrastre !== null || (this.elegida !== null && this.fichas[this.elegida]!.lugar === null);
    this.postes.forEach((p, i) => { const q = u[i], h = q ? q[1] - GRUESO + 0.33 : 0; p.visible = !!q && i > 0 && h > 0.1 && q[0] < this.r.meta[0] - 0.01; if (p.visible) { p.scale.y = h; p.position.set(q![0], h / 2 - 0.33, 0); } });
    this.nudos.forEach((n, i) => { const q = marca && !this.arrastre?.ranura && this.arrastre?.ranura !== 0 ? libres[i] : undefined; n.visible = !!q; if (q) n.position.copy(q).setZ(FONDO / 2 + 0.1); });
    const t = this.tramos(); this.aros.forEach((a, i) => a.material.color.set(t.length && !this.arrastre && pasa(t, this.r.aros![i]!) ? '#1b8a5f' : '#f4b52e')); this.bandera.material.color.set(this.fin >= 0 ? '#1b8a5f' : '#f4b52e');
    // Al terminar, la bola recorre la rampa.
    let x = -1.1, y = 0;
    if (this.fin >= 0) { const v = Math.max(0, this.fin - 0.25) * 9; x = Math.min(this.r.meta[0] + 0.7, -1.1 + v); if (x > 0) { const k = Math.min(u.length - 1, Math.max(1, u.findIndex((p) => p[0] >= x))), a = u[k - 1]!, b = u[k]!; y = x >= this.r.meta[0] ? this.r.meta[1] : a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); } this.ctx.mesa.gira(Math.cos(this.fin * 1.1) * dt * 22, 0); }
    this.pelota.position.set(x, y + 0.36, 0); this.pelota.rotation.z = -x / 0.34;
  }
  protected override masEtiquetas() {
    const [X, Y] = this.r.meta, t = this.tramos(), [x, y] = final(t), e: { texto: string; en: THREE.Vector3; clase?: string }[] = [
      { texto: `avance ${X}`, en: new THREE.Vector3(X / 2, -0.95, 1.2), clase: 'meta' }, { texto: `${sube(Y)}`, en: new THREE.Vector3(X + 1, Y / 2, 1.1), clase: 'meta' }];
    if (t.length && this.fin < 0) e.push({ texto: `${x} y ${String(y).replace('-', '−')}`, en: new THREE.Vector3(x, y + 0.75, 0.6), clase: x > X ? 'mal' : 'fuerte' });
    (this.r.aros ?? []).forEach(([a, b]) => e.push({ texto: `aro en ${a} y ${b}`, en: new THREE.Vector3(a, b + 1.25, 0), clase: '' })); return e;
  }
  mensaje() {
    const t = this.tramos(), [X, Y] = this.r.meta, [x, y] = final(t), aros = (this.r.aros ?? []).filter((a) => !pasa(t, a)).length, j = this.r.justos;
    if (!t.length) return { texto: `Une tramos hasta llegar justo a la plataforma: ${X} de avance y ${Y} de subida${j ? `, con exactamente ${j} tramos` : this.r.aros ? `, pasando por ${this.r.aros.length === 1 ? 'el aro' : 'los dos aros'}` : ''}.` };
    if (seHunde(t)) return { texto: 'La rampa se hunde en el piso. Sube antes de bajar.', alerta: true };
    if (x > X) return { texto: `Te pasaste: la rampa avanza ${x} y la plataforma está a ${X}.`, alerta: true };
    if (x === X && y !== Y) return { texto: `Llegaste al borde, pero ${Math.abs(y - Y)} ${y > Y ? 'por encima' : 'por debajo'} de la plataforma.`, alerta: true };
    if (x === X && aros) return { texto: `Llegaste, pero ${aros === 1 ? 'falta pasar por un aro' : 'sin pasar por los aros'}. Cambia el orden.`, alerta: true };
    if (x === X && j && t.length !== j) return { texto: `Llegaste con ${t.length} tramos, y deben ser ${j}.`, alerta: true };
    return { texto: `Van ${t.length === 1 ? '1 tramo' : `${t.length} tramos`}. Te ${X - x === 1 ? 'falta' : 'faltan'} ${X - x} de avance y ${y <= Y ? `${Y - y} de subida` : `bajar ${y - Y}`}.` };
  }
  completo() { return !this.arrastre && llega(this.r, this.tramos()); }
  cierre() { const n = this.tramos().length, m = this.movidas; return { estrellas: (m <= n + 2 ? 3 : m <= n * 2 + 2 ? 2 : 1) as 1 | 2 | 3, dato: `${m} movimientos` }; }
  override celebra() { super.celebra(); vibra(20); }
}
export const fichaRampa: FichaReto = {
  id: 'rampa', nombre: 'La rampa exacta', que: 'Une tramos de rampa hasta que la bola pueda llegar justo a la plataforma.',
  tema: 'Pendiente y sistemas de ecuaciones', objetivo: 'Controlar dos cantidades a la vez, el avance y la subida, y leer la pendiente de cada tramo como subida entre avance.',
  error: 'Promediar las pendientes sin mirar cuánto avanza cada tramo.', companero: 'Cómo cambiar un tramo por otro y mirar qué le pasa al avance y qué le pasa a la subida.',
  idea: (v) => RUTAS[v]!.idea,
  controles: {
    dedo: ['Arrastra un tramo hasta la punta de la rampa. También cabe entre dos tramos: los demás se corren.', 'O toca el tramo y luego un punto azul.', 'Cada tramo dice cuánto avanza y cuánto sube. Un número negativo baja.', 'Arrastra el fondo para girar la vista. Con dos dedos acercas.'],
    raton: ['Arrastra un tramo hasta la punta o entre otros dos, o escógelo con las teclas 1 a 8.', 'Flecha derecha lo pone; las flechas lo cambian de puesto. Suprimir lo devuelve.', 'Cada tramo dice cuánto avanza y cuánto sube. Un número negativo baja.', 'Arrastra el fondo o usa el botón derecho para girar la vista. La rueda acerca.'],
  },
  novedad: (v) => [, 'Hay tramos que bajan: avanzan, pero restan altura.', 'La bola tiene que pasar por el aro. Ahora también importa el orden de los tramos.', 'Hay tres clases de tramos, y debes usar exactamente seis.', 'Son dos aros. Uno puede caer a mitad de un tramo.'][v],
  muestra: JSON.stringify({ l: [0, 2, null, null, 1, null, null, null], t: 0, x: 0 }),
  versiones: RUTAS.map((r) => r.nombre), crea: (c, v) => new RetoRampa(c, RUTAS[v]!),
};
