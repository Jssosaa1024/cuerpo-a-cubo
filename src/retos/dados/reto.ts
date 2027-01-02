import * as THREE from 'three';
import { bloque, libera, pinta, plano } from '../../taller/fichas.ts';
import { suave, vibra, type Contexto, type FichaReto, type Mando, type Punto, type RetoVivo } from '../../taller/reto.ts';
import { cumple, listo, logra, mide, PARES, type Meta, type Par, type Suceso } from './logica.ts';

const TINTE = ['#f2503b', '#2c4bd8', '#f4b52e'], NOMBRE = ['Rojo', 'Azul', 'Amarillo'], PLURAL = ['rojos', 'azules', 'amarillos'], BLANCO = '#fffaf0', LEJOS = 1.35;
const dice = (s: Suceso) => { const n = (c: number) => NOMBRE[c]!.toLowerCase(); return s.tipo === 'ambos' ? `Dos ${PLURAL[s.c]}` : s.tipo === 'alguno' ? `Al menos un ${n(s.c)}` : s.tipo === 'ninguno' ? `Ningún ${n(s.c)}` : s.tipo === 'iguales' ? 'Del mismo color' : `Un ${n(s.a)} y un ${n(s.b)}`; };
const titulo = (m: Meta) => { if (!m.si) return dice(m.suceso); const s = m.si, c = 'c' in s ? NOMBRE[s.c]!.toLowerCase() : '', d = dice(m.suceso); return `${s.tipo === 'alguno' ? `Con algún ${c}` : `Sin ${c}`}, ${d[0]!.toLowerCase()}${d.slice(1)}`; };
type Color = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
class RetoDados implements RetoVivo {
  grupo = new THREE.Group(); caja = new THREE.Box3(new THREE.Vector3(-LEJOS - 0.6, -0.3, -0.4), new THREE.Vector3(6.3, 3, 6 + LEJOS + 0.6)); mirada = { yaw: 0.3, pitch: 0.82 }; trazoFino = true;
  /** Las doce caras: 0 a 5 del primer dado, 6 a 11 del segundo. -1 es sin pintar. */
  private caras = Array<number>(12).fill(-1); private color = 0; private cubos: Color[] = []; private losas: { g: THREE.Group; a: Color; b: Color; alto: number }[] = [];
  private p: Par; private ctx: Contexto; private trazo: { previa: string; borra: boolean } | null = null; private primera = -1; private sobreC = -1; private espera = 0; private contado = false; private cuentas = 0; private reloj = 0; private fin = -1;
  constructor(ctx: Contexto, p: Par) {
    this.ctx = ctx; this.p = p;
    const base = bloque(6.3, 0.2, 6.3, pinta('#cfe0d8'), 3, -0.12, 3); base.receiveShadow = true; this.grupo.add(base);
    for (let k = 0; k < 12; k++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.7, 0.88), pinta(BLANCO)); c.position.copy(this.lugar(k)); c.castShadow = c.receiveShadow = true; this.cubos.push(c); this.grupo.add(c); }
    for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) {
      const g = new THREE.Group(), medio = (s: number) => { const f = new THREE.Shape(); f.moveTo(-0.44, -0.44); f.lineTo(0.44, 0.44); f.lineTo(s * 0.44, -s * 0.44); f.closePath(); const geo = new THREE.ExtrudeGeometry(f, { depth: 1, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); const m = new THREE.Mesh(geo, pinta(BLANCO)); m.castShadow = m.receiveShadow = true; return m; };
      const a = medio(1), b = medio(-1); g.add(a, b); g.position.set(i + 0.5, 0, j + 0.5); this.losas.push({ g, a, b, alto: 0.1 }); this.grupo.add(g);
    }
    this.pintaTodo();
  }
  private lugar(k: number) { return k < 6 ? new THREE.Vector3(k + 0.5, 0.25, 6 + LEJOS - 0.35) : new THREE.Vector3(-LEJOS + 0.35, 0.25, k - 6 + 0.5); }
  private dados() { return [this.caras.slice(0, 6), this.caras.slice(6)] as const; }
  private llenas() { return this.caras.every((c) => c >= 0); }
  private pintaTodo() {
    const t = (c: number) => (c < 0 ? BLANCO : TINTE[c]!); this.cubos.forEach((m, k) => m.material.color.set(t(this.caras[k]!)));
    this.losas.forEach((l, n) => { l.a.material.color.set(t(this.caras[n % 6]!)); l.b.material.color.set(t(this.caras[6 + Math.floor(n / 6)]!)); });
  }
  private cambio() { this.contado = false; this.espera = 0; this.pintaTodo(); }
  private busca(p: Punto) {
    const h = new THREE.Raycaster(p.rayo.origin, p.rayo.direction).intersectObjects(this.cubos, false)[0]; if (h) return this.cubos.indexOf(h.object as Color);
    if (!p.tactil) return -1; let mejor = -1, d = 26; this.cubos.forEach((c, k) => { const q = this.ctx.mesa.enPixeles(c.position), e = Math.hypot(q.x - p.x, q.y - p.y); if (e < d) { d = e; mejor = k; } }); return mejor;
  }
  private aplica(k: number, borra: boolean) { const c = borra ? -1 : this.color; if (k < 0 || this.caras[k] === c) return; this.caras[k] = c; vibra(); this.cambio(); this.ctx.refresca(); }
  abajo(p: Punto) { const k = this.busca(p); if (k < 0) return false; this.primera = k; this.trazo = { previa: this.foto(), borra: this.caras[k] === this.color }; return true; }
  mueve(p: Punto) { const t = this.trazo; if (!t) return; if (this.primera >= 0) { this.aplica(this.primera, t.borra); this.primera = -1; } this.aplica(this.busca(p), t.borra); }
  suelta() { this.trazo = null; this.ctx.jugada(); }
  cancela() { const t = this.trazo; this.trazo = null; this.primera = -1; if (t) this.pon(t.previa); }
  toca(p: Punto) { const k = this.busca(p); if (k >= 0) { this.aplica(k, p.secundario || this.caras[k] === this.color); this.ctx.jugada(); } }
  sobre(p: Punto | null) { this.sobreC = p ? this.busca(p) : -1; }
  mandos(): Mando[] { return [{ tipo: 'opciones', id: 'color', valor: String(this.color), opciones: NOMBRE.slice(0, this.p.colores).map((texto, i) => ({ id: String(i), texto })), cambia: (c) => { this.color = +c; this.ctx.refresca(); } }]; }
  tecla(k: string) { if (/^[1-3]$/.test(k) && +k <= this.p.colores) { this.color = +k - 1; this.ctx.refresca(); return true; } return false; }
  private turno() { return Math.floor(this.reloj / 1.9) % this.p.metas.length; }
  etiquetas() {
    const [a, b] = this.dados(), t = this.turno();
    return [
      { texto: 'Dado 1', en: new THREE.Vector3(3, 0, 6 + LEJOS + 0.75), clase: 'nota' }, { texto: 'Dado 2', en: new THREE.Vector3(-LEJOS - 0.45, 0.1, 4.6), clase: 'nota' },
      ...this.p.metas.map((m, i) => { const q = mide(m, a, b), ok = logra(m, a, b); return { texto: `${this.contado && i === t ? '▸ ' : ''}${titulo(m)}: ${m.de36} de ${m.de ?? 36}${this.contado && !ok ? ` (salió ${q.n}${m.si ? ` de ${q.de}` : ''})` : ''}`, en: new THREE.Vector3(3, 0.95 + (this.p.metas.length - 1 - i) * 1.02, -0.3), clase: this.contado ? (ok ? 'bien' : 'mal') : 'meta' }; }),
    ];
  }
  mensaje() {
    const faltan = this.caras.filter((c) => c < 0).length;
    if (this.contado && !this.completo()) { const [a, b] = this.dados(), n = this.p.metas.filter((m) => logra(m, a, b)).length; return { texto: `${n} de ${this.p.metas.length} metas cumplidas. Las torres muestran las parejas que cuentan.`, alerta: true }; }
    if (!faltan) return { texto: 'Dados pintados. Contando las 36 parejas…' };
    if (faltan === 12) return { texto: 'Pinta las caras de los dos dados para que las 36 parejas cumplan las metas.' };
    return { texto: `${faltan === 1 ? 'Falta 1 cara' : `Faltan ${faltan} caras`}. Las parejas se cuentan cuando todas estén pintadas.` };
  }
  completo() { return this.contado && !this.trazo && listo(this.p, ...this.dados()); }
  cierre() { const n = this.cuentas; return { estrellas: (n <= 2 ? 3 : n <= 5 ? 2 : 1) as 1 | 2 | 3, dato: n === 1 ? 'Al primer conteo' : `${n} conteos` }; }
  celebra() { this.fin = 0; this.sobreC = -1; }
  foto() { return JSON.stringify(this.caras); }
  pon(f: string) { this.caras = JSON.parse(f) as number[]; this.cambio(); this.ctx.refresca(); }
  actualiza(dt: number) {
    this.reloj += dt;
    if (this.llenas() && !this.trazo && !this.contado && (this.espera += dt) > 1) { this.contado = true; this.cuentas++; this.reloj = 0; vibra(20); this.ctx.jugada(); this.ctx.refresca(); }
    const g = this.p.metas[this.turno()]!, m = g.suceso;
    this.losas.forEach((l, n) => { const x = this.caras[n % 6]!, y = this.caras[6 + Math.floor(n / 6)]!, entra = !g.si || cumple(g.si, x, y), si = this.contado && entra && cumple(m, x, y), meta = si ? 1.15 : this.contado && g.si && entra ? 0.45 : 0.1; l.alto += (meta - l.alto) * suave(dt, 10); l.g.scale.y = l.alto; });
    this.cubos.forEach((c, k) => { const e = this.sobreC === k ? 1.08 : 1; c.scale.setScalar(c.scale.x + (e - c.scale.x) * suave(dt, 20)); });
    if (this.fin >= 0) { this.fin += dt; this.ctx.mesa.gira(-dt * 40, 0); }
  }
  quita() { libera(this.grupo); }
}
export const fichaDados: FichaReto = {
  id: 'dados', nombre: 'Los dados pintados', que: 'Pinta las caras de dos dados para que sus colores salgan justo lo que piden las metas.',
  tema: 'Probabilidad', objetivo: 'Calcular la probabilidad de dos resultados a la vez: se multiplican las caras de un dado por las del otro.',
  error: 'Sumar las probabilidades de los dos dados en vez de multiplicarlas.', companero: 'Cómo ver las parejas como un rectángulo de filas por columnas y buscar dos números que multiplicados den la meta.',
  idea: (v) => PARES[v]!.idea,
  controles: {
    dedo: ['Escoge un color y toca las caras. Arrastra para pintar varias.', 'Toca otra vez para borrar.', 'Cada casilla es una pareja: media con el color de cada dado.', 'Arrastra el fondo para girar la vista. Con dos dedos acercas.'],
    raton: ['Teclas 1, 2 y 3 para cambiar de color.', 'Clic en una cara para pintarla; arrastra para pintar varias. Clic derecho borra.', 'Cada casilla es una pareja: media con el color de cada dado.', 'Arrastra el fondo o usa el botón derecho para girar la vista. La rueda acerca.'],
  },
  muestra: JSON.stringify([0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 0, -1]),
  novedad: (v) => [, , , , , '«Del mismo color» junta varios casos: dos rojos, dos azules o dos amarillos. Cuenta cada uno y súmalos.', 'Una meta mira solo las parejas donde ya salió algún rojo. Las demás no cuentan: el total deja de ser 36.', 'Una meta mira solo las parejas sin amarillo. «3 de 8» puede ser 3 de 8, 6 de 16 o 9 de 24.'][v],
  dificiles: 5,
  versiones: PARES.map((p) => p.nombre), crea: (c, v) => new RetoDados(c, PARES[v]!),
};
