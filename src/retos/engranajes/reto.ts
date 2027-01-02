import * as THREE from 'three';
import { bloque, pinta, plano, RetoFichas } from '../../taller/fichas.ts';
import { COLORES, type Contexto, type FichaReto } from '../../taller/reto.ts';
import { encaje, encuentro, engrana, llega, razon, TRENES, type Tren } from './logica.ts';

/** Radio de una rueda por cada diente. */
const D = 0.056, BAJA = 3.55, TAU = Math.PI * 2;
function rueda(n: number, color: string) {
  const s = new THREE.Shape(), r = n * D, alto = 0.105, punto = (a: number, q: number) => [Math.cos(a) * q, Math.sin(a) * q] as const;
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, p = TAU / n; [[-0.27, r - alto], [-0.15, r + alto * 0.85], [0.15, r + alto * 0.85], [0.27, r - alto]].forEach(([k, q], j) => { const [x, y] = punto(a + k! * p, q!); if (!i && !j) s.moveTo(x, y); else s.lineTo(x, y); }); }
  s.closePath();
  if (n >= 16) for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + TAU / 8, q = r * 0.55, h = new THREE.Path(); h.absarc(Math.cos(a) * q, Math.sin(a) * q, r * 0.2, 0, TAU, true); s.holes.push(h); }
  const g = new THREE.Group(), cuerpo = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.34, bevelEnabled: false, curveSegments: 14 }), pinta(color)); cuerpo.position.z = -0.17; cuerpo.receiveShadow = true;
  const cubo = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.44, 20), pinta('#1d2742')); cubo.rotation.x = Math.PI / 2;
  const marca = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.36, 12), pinta('#fff4dc')); marca.rotation.x = Math.PI / 2; marca.position.x = r - 0.26; if (n < 12) marca.visible = false;
  // Flecha para el reto de las marcas: se pinta encima y apunta al borde.
  const flecha = new THREE.Group(), punta = new THREE.Mesh(new THREE.CylinderGeometry(0.001, 0.2, 0.34, 3), plano('#fff4dc')); punta.rotation.set(Math.PI / 2, 0, -Math.PI / 2, 'ZXY'); punta.position.set(r - 0.3, 0, 0.2); punta.scale.y = 1; flecha.add(punta); flecha.visible = false;
  g.add(cuerpo, cubo, marca, flecha); g.userData = { marca, flecha }; return g;
}
const medida = (n: number) => { const r = Math.round(n * 100) / 100; return String(r).replace('.', ','); };
class RetoEngranajes extends RetoFichas {
  caja: THREE.Box3; mirada = { yaw: 0.24, pitch: 0.12 };
  private t: Tren; private eje: THREE.Vector3[] = [new THREE.Vector3()]; private adentro: THREE.Group[] = []; private avance = 0; private espera = 0; private fase: 'quieto' | 'gira' | 'llego' = 'quieto'; private arranques = 0; private aguja = new THREE.Group(); private pernos: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] = [];
  constructor(ctx: Contexto, t: Tren) {
    super(ctx); this.t = t; this.alcance = 1.4; let lado = 1, seguidos = 0;
    for (const u of t.uniones) { const a = this.eje.at(-1)!; if (u === 'correa') { this.eje.push(a.clone().add(new THREE.Vector3(0, -BAJA, 0))); lado = -lado; seguidos = 0; } else { const d = u.muerde * D; this.eje.push(a.clone().add(seguidos++ ? new THREE.Vector3(0, -d, 0) : new THREE.Vector3(lado * d, 0, 0))); } }
    const b = new THREE.Box3().setFromPoints(this.eje).expandByScalar(t.uniones.length > 3 ? 2.3 : 1.9), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
    const tabla = bloque(s.x, s.y, 0.25, pinta('#fffaf0'), c.x, c.y, -0.5); tabla.receiveShadow = true; this.grupo.add(tabla);
    this.eje.forEach((e, i) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.85, 18), pinta(i ? '#5b6682' : '#f2503b')); p.rotation.x = Math.PI / 2; p.position.copy(e).z = -0.05; this.pernos.push(p); this.grupo.add(p);
      if (t.uniones[i] === 'correa') { const q = this.eje[i + 1]!, l = e.distanceTo(q), m = pinta('#1d2742'); for (const x of [-0.27, 0.27]) this.grupo.add(bloque(0.07, l, 0.12, m, e.x + x, (e.y + q.y) / 2, 0.42)); for (const v of [e, q]) { const po = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.14, 24), pinta('#f4b52e')); po.rotation.x = Math.PI / 2; po.position.set(v.x, v.y, 0.42); this.grupo.add(po); } }
      else if (t.uniones[i]) { const q = this.eje[i + 1]!, h = q.y === e.y; this.grupo.add(bloque(h ? e.distanceTo(q) : 0.07, h ? 0.07 : e.distanceTo(q), 0.02, plano('#cdb988'), (e.x + q.x) / 2, (e.y + q.y) / 2, -0.36)); }
    });
    const u = this.eje.at(-1)!; this.aguja.add(bloque(1.15, 0.13, 0.08, pinta('#f2503b'), 0.45), bloque(0.34, 0.34, 0.1, pinta('#f2503b'))); this.aguja.position.set(u.x, u.y, 0.62); this.grupo.add(this.aguja);
    t.ruedas.forEach((n, i) => { const g = new THREE.Group(), r = rueda(n, COLORES[i % 8]!); g.add(r); this.adentro.push(r); this.nueva(g, n * D + 0.1); });
    if (t.marcas) { this.aguja.visible = false; for (const r of this.adentro) { r.userData.marca.visible = false; r.userData.flecha.visible = true; } }
    this.caja = b; b.min.z = -0.6; b.max.z = 0.7;
  }
  private montadas() { return this.eje.map((_, r) => { const i = this.enRanura(r); return i === null ? null : this.t.ruedas[i]!; }); }
  ranuras() { return this.eje; }
  sitio(_i: number, r: number) { return { p: this.eje[r]! }; }
  protected override cambio() { this.fase = 'quieto'; this.espera = 0; this.avance = 0; }
  protected override rotulo(i: number) { return { texto: String(this.t.ruedas[i]) }; }
  /** Vueltas que da el motor en este arranque: con marcas, para donde se encuentran o donde debían encontrarse. */
  private tope() { const r = this.montadas(); return this.t.marcas && engrana(this.t, r) ? Math.min(encuentro(r as number[]), this.t.aguja) : this.t.motor; }
  private vueltas() { const r = this.montadas(); if (!engrana(this.t, r)) return 0; const [n, d] = razon(this.t, r as number[]); return (n / d) * this.t.motor; }
  protected override cuadro(dt: number) {
    const r = this.montadas(), listo = !this.arrastre && engrana(this.t, r);
    if (!listo) { if (this.fase !== 'quieto') this.cambio(); this.espera = 0; }
    else if (this.fase === 'quieto' && (this.espera += dt) > 0.8) { this.fase = 'gira'; this.avance = 0; this.ctx.refresca(); }
    if (this.fase === 'gira') { this.avance = Math.min(1, this.avance + dt / (this.t.marcas ? 1 + 1.05 * this.tope() : 2.6 + 0.9 * this.t.motor)); if (this.avance >= 1) { this.fase = 'llego'; this.arranques++; this.ctx.jugada(); this.ctx.refresca(); } }
    // Cada rueda gira lo que le toca, con los dientes calzados con la anterior.
    const p = this.avance, suaveP = p < 1 ? p * p * (3 - 2 * p) : 1, extra = this.fin >= 0 ? this.fin * 2 : 0; let a = -(suaveP * TAU * this.tope() + (this.t.marcas ? 0 : extra)), a0 = 0;
    this.adentro.forEach((g, i) => { if (this.fichas[i]!.lugar === null) g.rotation.z = 0; });
    this.eje.forEach((e, i) => {
      if (i) { const u = this.t.uniones[i - 1]!; if (u !== 'correa' && r[i - 1] && r[i]) { const q = this.eje[i - 1]!, th = Math.atan2(e.y - q.y, e.x - q.x); const k = r[i - 1]! / r[i]!, s = th + Math.PI + Math.PI / r[i]!; a = -k * (a - th) + s; a0 = -k * (a0 - th) + s; } }
      const f = this.enRanura(i); if (f !== null) { const g = this.adentro[f]!; g.rotation.z = a; if (this.t.marcas) g.userData.flecha.rotation.z = [0, Math.PI, Math.PI / 2][i]! - a0; }
      this.pernos[i]!.material.color.set(this.arrastre?.ranura === i ? '#f4b52e' : i ? '#5b6682' : '#f2503b'); this.pernos[i]!.scale.set(this.arrastre?.ranura === i ? 1.7 : 1, 1, this.arrastre?.ranura === i ? 1.7 : 1);
    });
    const giro = listo ? this.vueltas() * (suaveP + extra / (TAU * this.t.motor)) : 0; this.aguja.rotation.z = Math.PI / 2 - giro * TAU;
    if (this.fin >= 0) this.ctx.mesa.gira(Math.cos(this.fin * 1.3) * dt * 30, 0);
  }
  protected override masEtiquetas() {
    const r = this.montadas(), u = this.eje.at(-1)!, v = (n: number) => `${medida(n)} ${n === 1 ? 'vuelta' : 'vueltas'}`, p = this.avance, hechas = this.vueltas() * (p < 1 ? p * p * (3 - 2 * p) : 1), mal = this.fase === 'llego' && !llega(this.t, r as number[]);
    const van = this.tope() * (p < 1 ? p * p * (3 - 2 * p) : 1);
    if (this.t.marcas) return [
      { texto: this.fase === 'quieto' ? `Motor: ${v(this.t.aguja)}` : `Motor: va en ${medida(Math.round(van * 10) / 10)} de ${this.t.aguja}`, en: this.eje[0]!.clone().add(new THREE.Vector3(0, 1.85, 0.2)), clase: this.fase === 'llego' ? (mal ? 'mal' : 'bien') : 'meta' }, ...this.sumas(r),
    ];
    return [
      { texto: `Motor: ${v(this.t.motor)}`, en: this.eje[0]!.clone().add(new THREE.Vector3(0, this.eje.length > 4 ? 2.3 : 1.7, 0.2)), clase: '' },
      { texto: this.fase === 'quieto' ? `Meta: ${v(this.t.aguja)}` : `Meta ${this.t.aguja} · va en ${medida(Math.round(hechas * 10) / 10)}`, en: u.clone().add(new THREE.Vector3(0, this.eje.length > 4 ? -2.3 : -1.7, 0.2)), clase: this.fase === 'llego' ? (mal ? 'mal' : 'bien') : 'meta' },
      ...this.sumas(r),
    ];
  }
  private sumas(r: (number | null)[]) {
    return this.t.uniones.flatMap((x, i) => { if (x === 'correa') return []; const e = encaje(this.t, r, i), a = this.eje[i]!, b = this.eje[i + 1]!, h = a.y === b.y; return [{ texto: `suman ${x.muerde}`, en: a.clone().lerp(b, 0.5).add(new THREE.Vector3(h ? 0 : 1.1, h ? (i ? -1.2 : 1.25) : 0, 0.3)), clase: e ? 'mal' : '' }]; });
  }
  mensaje() {
    const r = this.montadas(), faltan = r.filter((x) => x === null).length, k = this.t.uniones.findIndex((_, i) => encaje(this.t, r, i) !== 0), v = this.t.motor === 1 ? 'una vuelta' : `${this.t.motor} vueltas`;
    if (k >= 0) return encaje(this.t, r, k) < 0 ? { texto: 'Dos ruedas no se alcanzan a tocar. Hacen falta más dientes.', alerta: true } : { texto: 'Dos ruedas chocan. Sobran dientes.', alerta: true };
    if (this.fase === 'llego' && this.t.marcas) { const k = encuentro(r as number[]); return { texto: k < this.t.aguja ? `Las marcas se encontraron antes: a las ${k} ${k === 1 ? 'vuelta' : 'vueltas'} del motor.` : `El motor dio ${this.t.aguja} vueltas y las marcas todavía no se encuentran.`, alerta: true }; }
    if (this.fase === 'llego') { const n = this.vueltas(); return { texto: `La aguja dio ${medida(n)} ${n === 1 ? 'vuelta' : 'vueltas'}, ${n < this.t.aguja ? 'le faltó' : 'se pasó'}. La meta es ${this.t.aguja}.`, alerta: true }; }
    if (this.fase === 'gira') return { texto: this.t.marcas ? 'El motor arranca. Mira cuándo vuelven todas las flechas a su sitio.' : 'El motor arranca. Cuenta las vueltas de la aguja.' };
    if (faltan === r.length && this.t.marcas) return { texto: `Monta ruedas para que sus flechas vuelvan a encontrarse, por primera vez, justo cuando el motor dé ${this.t.aguja} vueltas.` };
    if (faltan === r.length) return { texto: `Monta ruedas para que la aguja dé ${this.t.aguja === 1 ? '1 vuelta' : `${this.t.aguja} vueltas`} mientras el motor da ${v}.` };
    return faltan ? { texto: `${faltan === 1 ? 'Falta 1 rueda' : `Faltan ${faltan} ruedas`}. El motor arranca solo cuando todas engranan.` } : { texto: 'Todas engranan…' };
  }
  completo() { const r = this.montadas(); return this.fase === 'llego' && !this.arrastre && engrana(this.t, r) && llega(this.t, r as number[]); }
  cierre() { const n = this.arranques; return { estrellas: (n <= 1 ? 3 : n <= 3 ? 2 : 1) as 1 | 2 | 3, dato: n === 1 ? 'Al primer arranque' : `${n} arranques` }; }
}
export const fichaEngranajes: FichaReto = {
  id: 'engranajes', nombre: 'El tren de engranajes', que: 'Monta ruedas dentadas para que la aguja dé justo las vueltas de la meta.',
  tema: 'Razones y proporciones', objetivo: 'Encadenar razones: las vueltas de cada paso se multiplican.',
  error: 'Creer que la rueda grande gira más rápido, o sumar las razones de cada paso.', companero: 'Cómo partir la meta en dos factores, uno para cada pareja de ruedas.',
  idea: (v) => TRENES[v]!.idea,
  controles: {
    dedo: ['Arrastra una rueda hasta un eje, o toca la rueda y luego el eje.', 'El número es la cantidad de dientes. Dos ruedas engranan si suman lo que dice la tabla.', 'El motor arranca solo cuando todas engranan.', 'Arrastra el fondo para girar la vista. Con dos dedos acercas.'],
    raton: ['Arrastra una rueda, o escógela con las teclas 1 a 8.', 'Las flechas la pasan de un eje a otro. Suprimir la devuelve.', 'Dos ruedas engranan si sus dientes suman lo que dice la tabla.', 'Arrastra el fondo o usa el botón derecho para girar la vista. La rueda acerca.'],
  },
  muestra: JSON.stringify({ l: [null, null, 0, null, null, null], t: 0, x: 0 }),
  novedad: (v) => [, , , , , 'Ahora son tres parejas de ruedas. Parte la meta en tres factores.', 'No hay aguja. Las dos flechas empiezan frente a frente, y deben volver a encontrarse por primera vez a las 5 vueltas del motor.', 'Tres ruedas y tres flechas. Las tres deben volver a su sitio al tiempo, por primera vez, a las 6 vueltas.'][v],
  dificiles: 5,
  versiones: TRENES.map((t) => t.nombre), crea: (c, v) => new RetoEngranajes(c, TRENES[v]!),
};
