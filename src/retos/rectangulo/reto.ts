import * as THREE from 'three';
import { bloque, libera, pinta, plano } from '../../taller/fichas.ts';
import { suave, vibra, type Contexto, type FichaReto, type Mando, type Punto, type RetoVivo } from '../../taller/reto.ts';
import { ancho, ARREGLOS, chocan, cuantas, esRectangulo, fondo, listo, mas, MESA as LADO, menos, vale, XS, type Arreglo, type Med, type Puesta, type Tipo } from './logica.ts';

const TIPOS: Tipo[] = ['xx', 'x', 'u'], TINTE = { xx: '#2c4bd8', x: '#1b8a5f', u: '#f4b52e' }, NOMBRE = { xx: 'x²', x: 'x', u: '1' }, GROSOR = 0.34, MEDIA = 3.5;
type Losa = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
const lado = (m: Med) => [m[1] ? `${m[1] > 1 ? m[1] : ''}x` : '', m[0] ? String(m[0]) : ''].filter(Boolean).join(' + ');
class RetoRectangulo implements RetoVivo {
  grupo = new THREE.Group(); caja: THREE.Box3; mirada = { yaw: 0.0, pitch: 1.12 }; enBandeja = 3;
  private mesa: number; private a: Arreglo; private ctx: Contexto; private puestas: Puesta[] = []; private losas: Losa[] = []; private montones: Losa[]; private x = MEDIA; private reloj = 0; private quieto = 0; private movidas = 0; private fin = -1;
  private tipo: Tipo | null = null; private giro = false; private elegida = -1; private sobreI = -1; private candidata: { t: Tipo; giro: boolean; i: number } | null = null;
  private arrastre: { p: { t: Tipo; giro: boolean }; en: THREE.Vector3; cae: Puesta | null; previa: string } | null = null; private viva: Losa; private sombra: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  constructor(ctx: Contexto, a: Arreglo) {
    this.ctx = ctx; this.a = a; const MESA = (this.mesa = a.mesa ?? LADO); this.caja = new THREE.Box3(new THREE.Vector3(-0.35, 0, -MESA), new THREE.Vector3(MESA, 0.5, 0.35));
    const m = bloque(MESA + 0.7, 0.3, MESA + 0.7, pinta('#fbf3df'), MESA / 2, -0.16, -MESA / 2); m.receiveShadow = true;
    this.grupo.add(m, bloque(MESA + 0.35, 0.3, 0.2, pinta('#1d2742'), MESA / 2 - 0.17, 0.12, 0.12), bloque(0.2, 0.3, MESA + 0.35, pinta('#1d2742'), -0.12, 0.12, -MESA / 2 + 0.17)); // la escuadra: desde aquí se empieza
    this.montones = TIPOS.map((t) => this.losa(t)); this.viva = this.losa('u'); this.viva.visible = false;
    this.sombra = bloque(1, 0.02, 1, plano('#2c4bd8', 0.35)); this.sombra.visible = false; this.grupo.add(this.sombra);
  }
  private losa(t: Tipo): Losa { const l = bloque(1, GROSOR, 1, pinta(TINTE[t])); l.castShadow = l.receiveShadow = true; this.grupo.add(l); return l; }
  private hay(t: Tipo) { return this.a[t] - cuantas(this.puestas, t); }
  private suelo(p: Punto, dy = 0) { const r = dy ? this.ctx.mesa.rayo(p.x, p.y - dy) : p.rayo, k = (GROSOR - r.origin.y) / r.direction.y; return k > 0 ? r.at(k, new THREE.Vector3()) : null; }
  private monton(p: Punto): Tipo | null { const m = this.ctx.mesa, i = m.celdas.findIndex((c) => Math.abs(c.x - p.x) < m.celda / 2 && Math.abs(c.y - p.y) < m.celda / 2); return TIPOS[i] ?? null; }
  private puesta(p: Punto) { const s = this.suelo(p); if (!s) return -1; const x = s.x, y = -s.z; return this.puestas.findIndex((q) => x >= vale(q.x, this.x) && x <= vale(q.x, this.x) + vale(ancho(q), this.x) && y >= vale(q.y, this.x) && y <= vale(q.y, this.x) + vale(fondo(q), this.x)); }
  /** El sitio más cercano donde la ficha queda pegada a la escuadra o al borde de otra, sin pisar ninguna. */
  private cae(f: { t: Tipo; giro: boolean }, cx: number, cy: number, tope = 1.5): Puesta | null {
    const w = ancho(f), h = fondo(f), X = MEDIA, lineas = (l: (q: Puesta) => [Med, Med], propio: Med) => { const m = new Map<string, Med>([['0,0', [0, 0]]]); for (const q of this.puestas) { const [a, d] = l(q); for (const e of [a, mas(a, d)]) for (const c of [e, menos(e, propio)]) if (c[0] >= 0 && c[1] >= 0) m.set(c.join(), c); } return [...m.values()]; };
    const op: { p: Puesta; d: number }[] = [];
    for (const x of lineas((q) => [q.x, ancho(q)], w)) for (const y of lineas((q) => [q.y, fondo(q)], h)) {
      const d = Math.hypot(vale(x, this.x) + vale(w, this.x) / 2 - cx, vale(y, this.x) + vale(h, this.x) / 2 - cy);
      if ((d < tope || !this.puestas.length) && vale(x, X) + vale(w, X) < this.mesa + 0.2 && vale(y, X) + vale(h, X) < this.mesa + 0.2) op.push({ p: { ...f, x, y }, d });
    }
    op.sort((a, b) => a.d - b.d); return op.find((o) => !this.puestas.some((q) => chocan(o.p, q)))?.p ?? null;
  }
  private hecha() { this.movidas++; vibra(12); this.ctx.jugada(); }
  abajo(p: Punto) {
    this.quieto = 0; const t = this.monton(p);
    if (t) { this.candidata = this.hay(t) > 0 ? { t, giro: t === 'x' && this.giro, i: -1 } : null; return !!this.candidata; }
    const i = this.puesta(p); this.candidata = i >= 0 ? { t: this.puestas[i]!.t, giro: this.puestas[i]!.giro, i } : null; return i >= 0;
  }
  mueve(p: Punto) {
    const c = this.candidata; if (!c) return; this.quieto = 0;
    if (!this.arrastre) { this.arrastre = { p: { t: c.t, giro: c.giro }, en: new THREE.Vector3(), cae: null, previa: this.foto() }; if (c.i >= 0) this.puestas.splice(c.i, 1); this.elegida = -1; this.tipo = c.t; this.ctx.refresca(); }
    const a = this.arrastre, s = this.suelo(p, p.tactil ? 40 : 0); if (!s) return; a.en.copy(s);
    const dentro = s.x > -1.5 && s.x < this.mesa + 1 && s.z < 1.5 && s.z > -this.mesa - 1 && !this.monton(p.tactil ? { ...p, y: p.y - 40 } : p), antes = a.cae; a.cae = dentro ? this.cae(a.p, s.x, -s.z) : null; if (a.cae && String([antes?.x, antes?.y]) !== String([a.cae.x, a.cae.y])) vibra(5);
  }
  suelta() { const a = this.arrastre; if (!a) return; this.arrastre = null; this.candidata = null; if (a.cae) this.puestas.push(a.cae); this.hecha(); }
  cancela() { const a = this.arrastre; this.arrastre = null; this.candidata = null; if (a) this.pon(a.previa); }
  toca(p: Punto) {
    this.quieto = 0; const t = this.monton(p);
    if (t) { if (this.tipo === t && this.elegida < 0 && t === 'x') this.giro = !this.giro; this.tipo = t; this.elegida = -1; vibra(); this.ctx.refresca(); return; }
    const i = this.puesta(p); if (i >= 0) { if (p.secundario) { this.devuelve(i); return; } this.elegida = this.elegida === i ? -1 : i; this.tipo = null; this.ctx.refresca(); return; }
    const s = this.suelo(p); if (this.tipo && s && this.hay(this.tipo) > 0) { const c = this.cae({ t: this.tipo, giro: this.tipo === 'x' && this.giro }, s.x, -s.z, 2.6); if (c) { this.puestas.push(c); this.hecha(); return; } }
    this.elegida = -1; this.ctx.refresca();
  }
  larga(p: Punto) { const i = this.puesta(p); if (i >= 0) this.devuelve(i); }
  sobre(p: Punto | null) { this.sobreI = p ? this.puesta(p) : -1; }
  private devuelve(i: number) { if (!this.puestas[i]) return; this.puestas.splice(i, 1); this.elegida = -1; this.hecha(); }
  private gira() {
    const q = this.puestas[this.elegida]; if (!q) { this.giro = !this.giro; this.tipo = 'x'; vibra(); this.ctx.refresca(); return; } if (q.t !== 'x') return;
    const resto = this.puestas.filter((x) => x !== q), n = { t: q.t, giro: !q.giro }; this.puestas = resto; const c = this.cae(n, vale(q.x, this.x) + vale(ancho(n), this.x) / 2, vale(q.y, this.x) + vale(fondo(n), this.x) / 2, 3); this.giro = !q.giro; if (c) { this.puestas.push(c); this.elegida = this.puestas.length - 1; } else { this.elegida = -1; this.tipo = 'x'; } this.hecha();
  }
  mandos(): Mando[] { const q = this.puestas[this.elegida]; return [{ tipo: 'boton', id: 'gira', texto: 'Girar barra', principal: true, apagado: !!q && q.t !== 'x', pulsa: () => this.gira() }, { tipo: 'boton', id: 'devuelve', texto: 'Devolver', apagado: !q, pulsa: () => this.devuelve(this.elegida) }]; }
  tecla(k: string) {
    if (/^[123]$/.test(k)) { this.tipo = TIPOS[+k - 1]!; this.elegida = -1; this.ctx.refresca(); return true; }
    if (k === 'r' || k === ' ') { this.gira(); return true; } if (k === 'Delete' || k === 'Backspace') { this.devuelve(this.elegida); return true; }
    if (k === 'Escape') { this.elegida = -1; this.tipo = null; this.ctx.refresca(); return true; } return false;
  }
  etiquetas() {
    const m = this.ctx.mesa, e: { texto: string; en: THREE.Vector3; clase?: string }[] = TIPOS.flatMap((t, i) => { const k = m.celdas[i]; return k ? [{ texto: `${NOMBRE[t]}: ${this.hay(t)}`, en: m.aDistancia(k.x, k.y + m.celda / 2 - 11, m.distancia() * 0.7), clase: this.tipo === t ? 'fuerte' : '' }] : []; });
    if (this.fin >= 0) { const w = this.extremo('x'), h = this.extremo('y'); e.push({ texto: lado(w), en: new THREE.Vector3(vale(w, this.x) / 2, 0.3, 0.55), clase: 'bien' }, { texto: lado(h), en: new THREE.Vector3(vale(w, this.x) + 0.7, 0.3, -vale(h, this.x) / 2), clase: 'bien' }); }
    return e;
  }
  private extremo(e: 'x' | 'y'): Med { return this.puestas.map((q) => mas(q[e], e === 'x' ? ancho(q) : fondo(q))).reduce((a, b) => (vale(b, MEDIA) > vale(a, MEDIA) ? b : a), [0, 0] as Med); }
  mensaje() {
    const p = this.puestas, barras = this.hay('xx') + this.hay('x'), c = this.a.cuadrado !== undefined;
    if (this.a.medio !== undefined) {
      const faltan = this.hay('xx') + this.hay('u'); if (!p.length) return { texto: 'Arma un cuadrado con todas las x² y todos los cuadritos. Tú decides cuántas barras lleva: sobran.' };
      if (faltan) return { texto: `${this.quedan(faltan, false).replace('.', '')} entre x² y cuadritos.` };
      return esRectangulo(p) ? { texto: 'Es un rectángulo, pero no un cuadrado.', alerta: true } : { texto: cuantas(p, 'x') ? 'Todavía hay huecos. Llénalos con barras.' : 'Solo con x² y cuadritos quedan huecos. Llénalos con barras.' };
    }
    if (!p.length) return { texto: c ? 'Arma un cuadrado con todas las x² y todas las barras. Cuadritos hay de sobra: usa solo los que hagan falta.' : 'Arma un rectángulo sin huecos con todas las fichas. La x cambia de largo, así que no la midas con cuadritos.' };
    if (!barras && (c ? cuantas(p, 'u') > 0 : !this.hay('u'))) return c ? { texto: esRectangulo(p) ? 'Es un rectángulo, pero no un cuadrado.' : 'Todavía hay huecos o puntas por fuera.', alerta: esRectangulo(p) } : { texto: 'Usaste todas, pero quedaron huecos o puntas por fuera. Reparte distinto las barras.', alerta: true };
    if (!c && esRectangulo(p)) return { texto: 'Por ahora es un rectángulo. Faltan fichas.' };
    return { texto: c && !barras ? 'Ya van todas las barras. Cierra el cuadrado con cuadritos.' : this.quedan(barras + (c ? 0 : this.hay('u')), c) };
  }
  private quedan(n: number, c: boolean) { return `Te ${n === 1 ? 'queda 1 ficha' : `quedan ${n} fichas`}${c ? ' entre x² y barras' : ''}.`; }
  completo() { return !this.arrastre && listo(this.a, this.puestas); }
  cierre() { const n = this.puestas.length, m = this.movidas; return { estrellas: (m <= n + 3 ? 3 : m <= n * 2 ? 2 : 1) as 1 | 2 | 3, dato: `${m} movimientos` }; }
  celebra() { this.fin = 0; this.elegida = -1; this.tipo = null; this.sobreI = -1; }
  foto() { return JSON.stringify(this.puestas); }
  pon(f: string) { this.puestas = JSON.parse(f) as Puesta[]; this.elegida = -1; this.ctx.refresca(); }
  private viste(l: Losa, f: { t: Tipo; giro: boolean }, x: number, z: number, y: number, k: number) { const w = vale(ancho(f), this.x) - 0.07, h = vale(fondo(f), this.x) - 0.07; l.scale.set(w, 1, h); l.position.lerp(new THREE.Vector3(x, y, z), k); }
  actualiza(dt: number) {
    this.reloj += dt; const m = this.ctx.mesa, a = this.arrastre;
    // x cambia de largo cuando nadie toca nada: lo que solo calza para un valor se nota.
    if (a) this.quieto = 0; else this.quieto += dt;
    if (this.fin >= 0) { this.fin += dt; this.x += (MEDIA + 0.95 * Math.sin(this.fin * 1.9) - this.x) * suave(dt, 8); }
    else if (this.quieto > 1.4) { const [min, , max] = XS, medio = (min! + max!) / 2; this.x += (medio + ((max! - min!) / 2) * Math.sin((this.quieto - 1.4) * 1.1) - this.x) * suave(dt, 4); }
    while (this.losas.length < this.puestas.length) this.losas.push(this.losa('u'));
    this.losas.forEach((l, i) => {
      const q = this.puestas[i]; l.visible = !!q; if (!q) { l.userData.q = null; return; }
      const nueva = l.userData.q !== q; l.userData.q = q; l.material.color.set(TINTE[q.t]); l.material.emissive.set('#ffffff'); l.material.emissiveIntensity = this.elegida === i ? 0.32 : this.sobreI === i ? 0.12 : 0;
      this.viste(l, q, vale(q.x, this.x) + vale(ancho(q), this.x) / 2, -vale(q.y, this.x) - vale(fondo(q), this.x) / 2, GROSOR / 2 + (this.elegida === i ? 0.22 : 0), nueva ? 1 : suave(dt, 30));
    });
    this.viva.visible = !!a; this.sombra.visible = !!a?.cae;
    if (a) { this.viva.material.color.set(TINTE[a.p.t]); this.viste(this.viva, a.p, a.en.x, a.en.z, 0.95, 1); if (a.cae) { const q = a.cae, w = vale(ancho(q), this.x), h = vale(fondo(q), this.x); this.sombra.scale.set(w, 1, h); this.sombra.position.set(vale(q.x, this.x) + w / 2, 0.03, -vale(q.y, this.x) - h / 2); } }
    const dB = m.distancia() * 0.7, u = (m.celda * 0.62 * m.unidad(dB)) / 3.9, acuesta = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
    this.montones.forEach((l, i) => { const t = TIPOS[i]!, k = m.celdas[i]; l.visible = !!k && this.hay(t) > 0; if (!k) return; const f = { t, giro: t === 'x' && this.giro }, e = u * (this.tipo === t ? 1.12 : 1) * (t === 'u' ? 1.3 : 1); l.scale.set(vale(ancho(f), this.x) * e, e, vale(fondo(f), this.x) * e); l.position.copy(m.aDistancia(k.x, k.y - 8, dB)); l.quaternion.copy(m.camara.quaternion).multiply(acuesta); l.castShadow = false; });
  }
  quita() { libera(this.grupo); }
}
export const fichaRectangulo: FichaReto = {
  id: 'rectangulo', nombre: 'El rectángulo de equis', que: 'Arma un rectángulo sin huecos con cuadrados de lado x, barras de largo x y cuadritos.',
  tema: 'Factorización', objetivo: 'Factorizar una expresión de segundo grado como el área de un rectángulo, y completar un cuadrado.',
  error: 'Creer que (x + 3)² es x² + 9, sin las seis barras de x.', companero: 'Cómo repartir las barras entre los dos lados mirando cuántos cuadritos hay para la esquina.',
  idea: (v) => ARREGLOS[v]!.idea,
  controles: {
    dedo: ['Arrastra una ficha hasta la escuadra negra: se pega sola al borde más cercano.', 'También puedes tocar un montón y luego el lugar.', 'Girar barra la pone acostada o parada. Mantén oprimida una ficha para devolverla.', 'Arrastra el fondo para girar la vista. Con dos dedos acercas.'],
    raton: ['Arrastra una ficha hasta la escuadra negra: se pega sola al borde más cercano.', 'Teclas 1, 2 y 3 para escoger el montón, y clic para poner. La R gira la barra.', 'Clic derecho sobre una ficha para devolverla.', 'Arrastra el fondo o usa el botón derecho para girar la vista. La rueda acerca.'],
  },
  muestra: JSON.stringify([{ t: 'xx', giro: false, x: [0, 0], y: [0, 0] }, { t: 'x', giro: true, x: [0, 1], y: [0, 0] }, { t: 'x', giro: true, x: [1, 1], y: [0, 0] }, { t: 'x', giro: false, x: [0, 0], y: [0, 1] }, { t: 'u', giro: false, x: [0, 1], y: [0, 1] }]),
  novedad: (v) => [, , , , , 'No hay cuadritos para la esquina. Piensa qué lado se queda sin unos.', 'Ahora los dos lados llevan varias equis. Las barras salen de dos partes distintas.', 'Aquí escoges cuántas barras usar. Coloca primero las x² y los cuadritos, y mira qué huecos quedan.'][v],
  dificiles: 5,
  versiones: ARREGLOS.map((a) => a.nombre), crea: (c, v) => new RetoRectangulo(c, ARREGLOS[v]!),
};
