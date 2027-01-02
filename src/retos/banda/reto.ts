import * as THREE from 'three';
import { bloque, pinta, plano, RetoFichas } from '../../taller/fichas.ts';
import { COLORES, type Contexto, type FichaReto } from '../../taller/reto.ts';
import { BANDAS, da, nombre, pasos, sirve, type Banda, type Maquina } from './logica.ts';

const PASO = 1.95, ENTRA = 1.35;
const TINTE = { '+': '#1b8a5f', '−': '#f2503b', '×': '#2c4bd8', '÷': '#7d3fa6', '²': '#b9551f' };
const num = (n: number) => { const r = Math.round(n * 100) / 100; return String(r).replace('-', '−').replace('.', ','); };
/** Una máquina: un arco por donde pasa el bloque. */
function maquina(m: Maquina, fija = false) {
  const g = new THREE.Group(), c = pinta(fija ? '#5b6682' : TINTE[m.op]), o = pinta('#1d2742');
  g.add(bloque(1.6, 0.75, 1.5, c, 0, 0.95), bloque(0.22, 1.5, 1.5, c, -0.69, 0), bloque(0.22, 1.5, 1.5, c, 0.69, 0), bloque(0.5, 0.34, 0.5, o, 0, 1.45)); return g;
}
class RetoBanda extends RetoFichas {
  caja: THREE.Box3; mirada = { yaw: 0.2, pitch: 0.34 };
  private b: Banda; private f: Maquina[]; private largo: number; private cubos: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] = []; private huecos: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = []; private rodillos: THREE.Mesh[] = [];
  private fase: 'quieto' | 'corre' | 'llego' = 'quieto'; private espera = 0; private t = 0; private corridas = 0;
  constructor(ctx: Contexto, b: Banda) {
    super(ctx); this.b = b; this.f = b.fijas ?? []; this.alcance = 1.5; const n = this.f.length + b.puestos; this.largo = ENTRA + n * PASO + 0.55;
    const banda = bloque(this.largo + 2.2, 0.3, 1.7, pinta('#5b6682'), this.largo / 2, -0.15); banda.receiveShadow = true; this.grupo.add(banda, bloque(this.largo + 2.6, 0.5, 2.5, pinta('#cfe0d8'), this.largo / 2, -0.95));
    for (let i = 0; i * 0.9 < this.largo + 2; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.9, 14), pinta('#1d2742')); r.rotation.x = Math.PI / 2; r.position.set(-0.9 + i * 0.9, -0.42, 0); this.rodillos.push(r); this.grupo.add(r); }
    this.f.forEach((m, k) => { const g = maquina(m, true); g.position.set(this.x(k), 0.75, 0); g.children.forEach((c) => (c.castShadow = true)); this.grupo.add(g); });
    for (let k = 0; k < b.puestos; k++) { const h = bloque(1.6, 0.05, 1.5, plano('#cfe0d8'), this.x(this.f.length + k), 0.03); this.huecos.push(h); this.grupo.add(h); }
    b.maquinas.forEach((m) => this.nueva(maquina(m), 1.55));
    b.casos.forEach((_, i) => { const c = bloque(0.86, 0.86, 0.86, pinta(COLORES[[2, 6, 5][i]!]!)); c.castShadow = true; this.cubos.push(c); this.grupo.add(c); });
    const plato = bloque(1.5, 0.12, 1.5, pinta('#f4b52e'), this.largo + 0.1, 0.06); plato.receiveShadow = true; this.grupo.add(plato);
    this.caja = new THREE.Box3(new THREE.Vector3(-1.2, -1.2, -1), new THREE.Vector3(this.largo + 1.2, 1.9 + b.casos.length * 0.75, 1));
  }
  private x(k: number) { return ENTRA + k * PASO + 0.3; }
  private montadas() { return Array.from({ length: this.b.puestos }, (_, r) => { const i = this.enRanura(r); return i === null ? null : this.b.maquinas[i]!; }); }
  private lista() { const m = this.montadas(); return !this.arrastre && m.every(Boolean) ? (m as Maquina[]) : null; }
  ranuras() { return Array.from({ length: this.b.puestos }, (_, r) => new THREE.Vector3(this.x(this.f.length + r), 0.75, 0)); }
  sitio(_i: number, r: number) { return { p: new THREE.Vector3(this.x(this.f.length + r), 0.75, 0) }; }
  protected override cambio() { this.fase = 'quieto'; this.espera = 0; this.t = 0; }
  protected override rotulo(i: number) { return { texto: nombre(this.b.maquinas[i]!), sube: this.fichas[i]!.lugar === null ? 0 : 0.95 }; }
  /** Segundos que tarda un bloque en cruzar la banda. */
  private tarda() { return 0.5 + 0.42 * (this.f.length + this.b.puestos); }
  /** Dónde va el bloque i, en unidades de la banda, y cuánto vale ahí. */
  private bloque(i: number) {
    const t = this.fase === 'llego' ? 1 : Math.max(0, Math.min(1, this.t / this.tarda() - i)), x = t ? 0.1 + t * this.largo : 0.1 - 0.0 * i, m = this.lista(), v = m && this.fase !== 'quieto' ? pasos([...this.f, ...m], this.b.casos[i]![0]) : [this.b.casos[i]![0]];
    return { t, x, v: v[Math.min(v.length - 1, Math.max(0, Math.floor((x - ENTRA - 0.3) / PASO) + 1))]!, listo: t >= 1, fin: v.at(-1)! };
  }
  protected override cuadro(dt: number) {
    const m = this.lista();
    if (!m) { if (this.fase !== 'quieto') this.cambio(); this.espera = 0; }
    else if (this.fase === 'quieto' && (this.espera += dt) > 0.8) { this.fase = 'corre'; this.t = 0; this.ctx.refresca(); }
    if (this.fase === 'corre') { this.t += dt; if (this.t >= this.tarda() * this.b.casos.length + 0.15) { this.fase = 'llego'; this.corridas++; this.ctx.jugada(); this.ctx.refresca(); } }
    for (const r of this.rodillos) if (this.fase === 'corre') r.rotation.y += dt * 9;
    // Los bloques esperan en fila a la entrada y se apilan a la salida.
    this.cubos.forEach((c, i) => { const b = this.bloque(i), salto = this.fin >= 0 ? Math.max(0, 0.5 * Math.sin(this.fin * 6 - i)) * Math.exp(-this.fin * 0.7) : 0, antes = this.cubos.slice(0, i).filter((_, j) => this.bloque(j).t > 0).length; c.position.set(b.x, 0.45 + salto + (b.t ? 0 : (i - antes) * 0.9) + (b.listo ? i * 0.9 : 0), 0); });
    this.huecos.forEach((h, r) => { h.visible = this.enRanura(r) === null; h.material.color.set(this.arrastre?.ranura === r ? '#f4b52e' : this.elegida !== null && this.fichas[this.elegida]!.lugar === null ? '#7f9bff' : '#cfe0d8'); });
    if (this.fin >= 0) this.ctx.mesa.gira(Math.cos(this.fin * 1.3) * dt * 26, 0);
  }
  /** El primer bloque que salió mal, o el último. */
  private mira() { const i = this.b.casos.findIndex((c, k) => !da(this.bloque(k).fin, c[1])); return i < 0 ? this.b.casos.length - 1 : i; }
  protected override masEtiquetas() {
    const e: { texto: string; en: THREE.Vector3; clase?: string }[] = this.f.map((m, k) => ({ texto: nombre(m), en: new THREE.Vector3(this.x(k), 1.7, 0.8), clase: '' }));
    this.cubos.forEach((c, i) => e.push({ texto: num(this.bloque(i).v), en: c.position.clone().add(new THREE.Vector3(0, 0, 0.5)), clase: this.bloque(i).listo ? (da(this.bloque(i).fin, this.b.casos[i]![1]) ? 'bien' : 'mal') : 'fuerte' }));
    const n = this.b.casos.length; this.b.casos.forEach(([a, b], i) => e.push({ texto: n === 1 ? `Debe salir ${num(b)}` : `entra ${num(a)}, sale ${num(b)}`, en: new THREE.Vector3(this.largo / 2, 2.1 + n * 0.72 - i * 0.78 + 0.3, 0), clase: this.fase === 'llego' ? (da(this.bloque(i).fin, b) ? 'bien' : 'mal') : 'meta' }));
    // Después de correr, entre máquina y máquina queda escrito por dónde iba.
    const m = this.lista(); if (this.fase === 'llego' && m) pasos([...this.f, ...m], this.b.casos[this.mira()]![0]).slice(1, -1).forEach((v, k) => e.push({ texto: num(v), en: new THREE.Vector3(this.x(k) + PASO / 2, 0.1, 1.1), clase: '' }));
    return e;
  }
  mensaje() {
    const faltan = this.montadas().filter((m) => !m).length, n = this.b.casos.length;
    if (this.fase === 'llego') { const i = this.mira(), [a, b] = this.b.casos[i]!, v = this.bloque(i).fin; if (!da(v, b)) return { texto: `Entró ${num(a)} y salió ${num(v)}. Debía salir ${num(b)}.`, alerta: true }; return { texto: 'Salieron bien.' }; }
    if (this.fase === 'corre') return { texto: n === 1 ? 'La banda arranca. Mira cómo cambia el número.' : 'La banda arranca. Todos los bloques pasan por las mismas máquinas.' };
    if (!faltan) return { texto: 'Ya casi arranca la banda…' };
    if (faltan === this.b.puestos) return { texto: this.f.length ? `Las máquinas grises cambian los números. Pon ${faltan} que los devuelvan a como entraron.` : `Pon ${faltan} máquinas en orden para que ${n === 1 ? 'el bloque salga con el número pedido' : 'cada bloque salga con su número'}.` };
    return { texto: `${faltan === 1 ? 'Falta 1 máquina' : `Faltan ${faltan} máquinas`}. La banda arranca sola cuando esté completa.` };
  }
  completo() { const m = this.lista(); return this.fase === 'llego' && !!m && sirve(this.b, m); }
  cierre() { const n = this.corridas; return { estrellas: (n <= 2 ? 3 : n <= 5 ? 2 : 1) as 1 | 2 | 3, dato: n === 1 ? 'Al primer arranque' : `${n} arranques` }; }
}
export const fichaBanda: FichaReto = {
  id: 'banda', nombre: 'La banda de máquinas', que: 'Ordena máquinas que suman, multiplican o elevan al cuadrado para que salga el número pedido.',
  tema: 'Composición de funciones', objetivo: 'Ver una función como una cadena de pasos, notar que el orden importa y construir la función que la deshace.',
  error: 'Creer que el orden de las operaciones no importa.', companero: 'Cómo empezar por el final: qué número tenía que entrar a la última máquina para que saliera la meta.',
  idea: (v) => BANDAS[v]!.idea,
  controles: {
    dedo: ['Arrastra una máquina a su puesto, o toca la máquina y luego el puesto.', 'Si el puesto está ocupado, las dos máquinas se cambian.', 'La banda arranca sola cuando está completa, y deja escrito qué salió de cada máquina.', 'Arrastra el fondo para girar la vista. Con dos dedos acercas.'],
    raton: ['Arrastra una máquina, o escógela con las teclas 1 a 7.', 'Las flechas la pasan de un puesto a otro. Suprimir la devuelve.', 'La banda arranca sola cuando está completa, y deja escrito qué salió de cada máquina.', 'Arrastra el fondo o usa el botón derecho para girar la vista. La rueda acerca.'],
  },
  novedad: (v) => [, 'Dos bloques pasan por la misma banda, y cada uno tiene su meta. Sobran máquinas.', 'Las tres primeras máquinas ya están puestas. Construye las que devuelven cada número a como entró.', 'Hay una máquina que eleva al cuadrado: x². Son tres bloques.', 'Entran y salen números negativos, y hay una máquina que cambia el signo.'][v],
  muestra: JSON.stringify({ l: [null, 0, 1, null], t: 0, x: 0 }),
  versiones: BANDAS.map((b) => b.nombre), crea: (c, v) => new RetoBanda(c, BANDAS[v]!),
};
