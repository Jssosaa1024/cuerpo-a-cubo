import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { bloque, pinta, plano, RetoFichas } from '../../taller/fichas.ts';
import { suave, type Contexto, type FichaReto } from '../../taller/reto.ts';
import { cumple, inclinacion, lista, MAX, mediana, MIN, MUESTRAS, type Muestra } from './logica.ts';

const LADO = 0.88, N = MAX - MIN + 1, EJE = new THREE.Vector3(0, 0, 1);
class RetoDatos extends RetoFichas {
  caja: THREE.Box3; mirada = { yaw: 0.16, pitch: 0.2 };
  private m: Muestra; private regla = new THREE.Group(); private ang = 0; private fijas: { v: number; piso: number; b: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> }[] = []; private luz: THREE.Mesh; private cubos: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] = [];
  constructor(ctx: Contexto, m: Muestra) {
    super(ctx); this.m = m; this.cabe = 9;
    const izq = MIN - m.media, der = MAX - m.media, medio = (izq + der) / 2;
    this.regla.add(bloque(N + 0.1, 0.22, 1.2, pinta('#fbf3df'), medio, -0.11)); this.regla.children[0]!.receiveShadow = true;
    for (let v = MIN; v <= MAX; v++) this.regla.add(bloque(0.92, 0.012, 1.05, plano(v % 2 ? '#d5eae6' : '#e9f4f1'), v - m.media, 0.006));
    // La bandera marca dónde debe quedar la ficha de la mitad.
    const x = m.mediana - m.media; this.regla.add(bloque(0.09, 4.5, 0.09, pinta('#1d2742'), x, 2.25, -0.75), bloque(0.95, 0.6, 0.05, pinta('#2c4bd8'), x + 0.5, 4.2, -0.75));
    const cuna = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.85, 1.15, 4, 1), pinta('#f4b52e')); cuna.rotation.y = Math.PI / 4; cuna.position.y = -0.8; cuna.castShadow = true;
    this.grupo.add(this.regla, cuna, bloque(N + 1, 0.2, 2.4, pinta('#cfe0d8'), medio, -1.48));
    const geo = () => new RoundedBoxGeometry(LADO - 0.03, LADO - 0.03, LADO - 0.03, 2, 0.07);
    m.fijas.forEach((v, i) => { const b = new THREE.Mesh(geo(), pinta('#5b6682')), piso = m.fijas.slice(0, i).filter((w) => w === v).length; b.position.set(v - m.media, piso * LADO + LADO / 2, 0); b.castShadow = b.receiveShadow = true; for (const s of [-1, 1]) b.add(bloque(0.16, 0.16, 0.05, pinta('#1d2742'), s * 0.26, 0.26, LADO / 2)); this.fijas.push({ v, piso, b }); this.regla.add(b); });
    for (let i = 0; i < m.libres; i++) { const g = new THREE.Group(), b = new THREE.Mesh(geo(), pinta('#f2503b')); b.receiveShadow = true; g.add(b); this.cubos.push(b); this.nueva(g, 0.72); }
    this.luz = bloque(0.92, 0.02, 1.05, plano('#f4b52e'), 0, 0.02); this.luz.visible = false; this.regla.add(this.luz);
    this.caja = new THREE.Box3(new THREE.Vector3(izq - 0.75, -1.5, -0.9), new THREE.Vector3(der + 0.75, 4.6, 0.9));
  }
  private valores() { return this.fichas.flatMap((f) => (f.lugar === null ? [] : [f.lugar + MIN])); }
  private todos() { return [...this.m.fijas, ...this.valores()]; }
  private punto(v: number, y: number) { return new THREE.Vector3(v - this.m.media, y, 0).applyAxisAngle(EJE, this.ang); }
  private alto(v: number) { return this.m.fijas.filter((x) => x === v).length; }
  ranuras() { return Array.from({ length: N }, (_, i) => this.punto(i + MIN, LADO / 2)); }
  /** Vale apuntar a cualquier altura de la columna. */
  protected override ranuraEn(x: number, y: number) {
    const m = this.ctx.mesa; let d = Math.max(30, 1 / m.unidad(m.distancia())), mejor: number | null = null;
    for (let r = 0; r < N; r++) for (let k = -1; k < 6; k++) { const q = m.enPixeles(this.punto(r + MIN, k + 0.5)), e = Math.hypot(q.x - x, q.y - y); if (e < d) { d = e; mejor = r; } }
    return mejor;
  }
  sitio(i: number, r: number) {
    const f = this.fichas[i]!, v = r + MIN, otros = this.en(r).filter((j) => j !== i && (f.lugar !== r || this.fichas[j]!.turno < f.turno)).length;
    return { p: this.punto(v, (this.alto(v) + otros + 0.5) * LADO), q: new THREE.Quaternion().setFromAxisAngle(EJE, this.ang) };
  }
  protected override cuadro(dt: number) {
    const d = this.todos(), s = d.length ? inclinacion(this.m, d) : 0, meta = -Math.sign(s) * (s ? Math.min(0.2, 0.05 + 0.008 * Math.abs(s)) : 0);
    this.ang += (meta - this.ang) * suave(dt, 6); this.regla.rotation.z = this.ang;
    const r = this.arrastre?.ranura ?? null; this.luz.visible = r !== null; if (r !== null) this.luz.position.x = r + MIN - this.m.media;
    // Con todas puestas se ilumina la ficha de la mitad.
    const llena = d.length === this.m.fijas.length + this.m.libres;
    const fila = [...this.fijas.map((f) => ({ v: f.v, piso: f.piso, b: f.b, fija: true })), ...this.fichas.map((f, i) => ({ v: f.lugar === null ? 99 : f.lugar + MIN, piso: f.lugar === null ? i : this.alto(f.lugar + MIN) + this.en(f.lugar).indexOf(i), b: this.cubos[i]!, fija: false }))].sort((a, b) => a.v - b.v || a.piso - b.piso);
    fila.forEach((f, i) => f.b.material.color.set(llena && i === fila.length >> 1 ? '#2c4bd8' : f.fija ? '#5b6682' : '#f2503b'));
    if (this.fin >= 0) this.ctx.mesa.gira(Math.cos(this.fin * 1.3) * dt * 40, 0);
  }
  protected override masEtiquetas() {
    return [...Array.from({ length: N }, (_, i) => ({ texto: String(i + MIN), en: this.punto(i + MIN, -0.12).add(new THREE.Vector3(0, 0, 0.75)), clase: 'nota' })), { texto: 'La de la mitad', en: this.punto(this.m.mediana, 4.95).add(new THREE.Vector3(0.4, 0, -0.75)), clase: '' }];
  }
  mensaje() {
    const l = this.valores(), faltan = this.m.libres - l.length, c = cumple(this.m, l), s = inclinacion(this.m, this.todos());
    if (faltan === this.m.libres) return { texto: `Pon las ${faltan} fichas para que la regla quede derecha y la ficha de la mitad quede en la bandera.` };
    if (faltan) return { texto: `Te ${faltan === 1 ? 'queda 1 ficha' : `quedan ${faltan} fichas`}. ${s ? `La regla se va hacia la ${s > 0 ? 'derecha' : 'izquierda'}.` : 'Por ahora la regla está derecha.'}` };
    if (!c.mediana) return { texto: `Contando en fila, la ficha de la mitad quedó en el ${mediana(this.todos())}, no en el ${this.m.mediana}.`, alerta: true };
    return { texto: `La ficha de la mitad está bien, pero la regla se va hacia la ${s > 0 ? 'derecha' : 'izquierda'}.`, alerta: true };
  }
  completo() { return !this.arrastre && lista(this.m, this.valores()); }
  cierre() { const n = this.m.libres, m = this.movidas; return { estrellas: (m <= n + 2 ? 3 : m <= n * 3 ? 2 : 1) as 1 | 2 | 3, dato: `${m} movimientos` }; }
}
export const fichaDatos: FichaReto = {
  id: 'datos', nombre: 'La balanza de los datos', que: 'Acomoda fichas sobre una regla para que quede derecha y la ficha de la mitad caiga en la bandera.',
  tema: 'Media y mediana', objetivo: 'Construir un grupo de datos con la media y la mediana pedidas, y ver que un dato lejano mueve una y no la otra.',
  error: 'Creer que la media siempre queda en la mitad de los datos.', companero: 'Cómo asegurar primero la ficha de la mitad y después mover las demás en parejas para equilibrar.',
  idea: (v) => MUESTRAS[v]!.idea,
  controles: {
    dedo: ['Arrastra una ficha a un número, o toca la ficha y luego el número.', 'También puedes pasar una ficha de un número a otro.', 'Las fichas grises están fijas.', 'Arrastra el fondo para girar la vista. Con dos dedos acercas.'],
    raton: ['Arrastra una ficha, o escógela con las teclas 1 a 5.', 'Las flechas la corren un número. Suprimir la devuelve.', 'Las fichas grises están fijas.', 'Arrastra el fondo o usa el botón derecho para girar la vista. La rueda acerca.'],
  },
  muestra: JSON.stringify({ l: [1, 1, 4, null], t: [0, 1, 2, 3], x: 0 }),
  versiones: MUESTRAS.map((m) => m.nombre), crea: (c, v) => new RetoDatos(c, MUESTRAS[v]!),
};
