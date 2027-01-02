import * as THREE from 'three';
import { bloque, pinta, plano, RetoFichas } from '../../taller/fichas.ts';
import { COLORES, vibra, type Contexto, type FichaReto, type Mando } from '../../taller/reto.ts';
import { altura, FLOREROS, rapidez, seSepara, tiempo, total, volteado, type Florero, type Tramo } from './logica.ts';

const ALTO = 1.5, K = 0.78, VX = -3.05, GX = -0.95, GANCHO = 6.1, MARGEN = 1.32, PUNTOS = 240;
/** Una cinta plana que sigue los puntos; se puede mostrar solo su comienzo. */
function cinta(p: { x: number; y: number }[], grosor: number, z: number) {
  const v: number[] = [], ix: number[] = [];
  p.forEach((q, i) => { const a = p[Math.max(0, i - 1)]!, b = p[Math.min(p.length - 1, i + 1)]!, l = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = (-(b.y - a.y) / l) * grosor / 2, ny = ((b.x - a.x) / l) * grosor / 2; v.push(q.x + nx, q.y + ny, z, q.x - nx, q.y - ny, z); if (i) ix.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); return g;
}
class RetoFlorero extends RetoFichas {
  caja: THREE.Box3; mirada = { yaw: 0.1, pitch: 0.14 };
  private f: Florero; private n: number; private girada: boolean[]; private kx: number;
  private espera = 0; private t = 0; private fase: 'quieto' | 'llenando' | 'lleno' = 'quieto'; private llenadas = 0;
  private agua: THREE.Mesh[] = []; private linea: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; private nivel: THREE.Mesh; private chorro: THREE.Mesh; private huecos: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  constructor(ctx: Contexto, f: Florero) {
    super(ctx); this.f = f; this.n = f.meta.length; this.girada = f.piezas.map(() => false); this.alcance = 1.7; const h = this.n * ALTO; this.kx = GANCHO / (total(f.meta, f.chorro) * MARGEN);
    // La gráfica: tiempo hacia la derecha, altura del agua hacia arriba, a la misma escala del recipiente.
    this.grupo.add(bloque(GANCHO + 0.5, h + 0.7, 0.1, pinta('#fffaf0'), GX + GANCHO / 2, h / 2 + 0.05, -0.1));
    for (let i = 1; i * this.kx < GANCHO; i++) this.grupo.add(bloque(0.025, h, 0.01, plano('#e3d5b4'), GX + i * this.kx, h / 2, -0.04));
    for (let i = 1; i <= this.n; i++) this.grupo.add(bloque(GANCHO, 0.03, 0.01, plano('#cdb988'), GX + GANCHO / 2, i * ALTO, -0.04));
    this.grupo.add(bloque(0.07, h + 0.3, 0.03, plano('#1d2742'), GX, h / 2, -0.03), bloque(GANCHO, 0.07, 0.03, plano('#1d2742'), GX + GANCHO / 2, 0, -0.03));
    this.grupo.add(new THREE.Mesh(cinta(this.curva(f.meta), 0.27, 0), plano('#f4b52e')));
    this.linea = new THREE.Mesh(new THREE.BufferGeometry(), plano('#2c4bd8')); this.linea.visible = false; this.grupo.add(this.linea);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.9, 0.3, 40), pinta('#1d2742')); base.position.set(VX, -0.16, 0); base.receiveShadow = true; this.grupo.add(base);
    this.nivel = bloque(1, 0.035, 0.02, plano('#2c4bd8', 0.55)); this.nivel.visible = false; this.chorro = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 10), plano('#56bcd6')); this.chorro.visible = false; this.grupo.add(this.nivel, this.chorro);
    const grifo = new THREE.Group(); grifo.add(bloque(0.4, 0.34, 0.4, pinta('#5b6682'), 0, 0.2), bloque(0.26, 0.3, 0.26, pinta('#5b6682'), 0, -0.08)); grifo.position.set(VX, h + 0.75, 0); this.grupo.add(grifo);
    for (let k = 0; k < this.n; k++) {
      const a = new THREE.Mesh(new THREE.BufferGeometry(), pinta('#56bcd6', { transparent: true, opacity: 0.85 })); a.visible = false; a.position.x = VX; this.agua.push(a);
      const q = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.045, 8, 44), plano('#8a93a8', 0.7)); q.rotation.x = Math.PI / 2; q.position.set(VX, (k + 0.5) * ALTO, 0); this.huecos.push(q); this.grupo.add(a, q);
    }
    const tipos = new Map<string, string>();
    f.piezas.forEach(([a, b]) => {
      const k = `${a},${b}`; if (!tipos.has(k)) tipos.set(k, COLORES[[0, 3, 4, 7][tipos.size]!]!); const color = tipos.get(k)!, g = new THREE.Group();
      const pared = new THREE.Mesh(new THREE.CylinderGeometry(b * K, a * K, ALTO * 0.96, 44, 1, true), pinta(color, { transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })); g.add(pared);
      for (const [r, y] of [[a, -1], [b, 1]] as const) { const aro = new THREE.Mesh(new THREE.TorusGeometry(r * K, 0.055, 8, 44), pinta(color)); aro.rotation.x = Math.PI / 2; aro.position.y = (y * ALTO * 0.96) / 2; g.add(aro); }
      this.nueva(g, 1.6);
    });
    this.caja = new THREE.Box3(new THREE.Vector3(VX - 1.75, -0.45, -0.8), new THREE.Vector3(GX + GANCHO + 0.3, h + 1.1, 0.8));
  }
  private total(ts: Tramo[]) { return total(ts, this.f.chorro); }
  private altura(ts: Tramo[], t: number) { return altura(ts, t, this.f.chorro); }
  private curva(ts: Tramo[]) {
    const T = this.total(ts), p: { x: number; y: number }[] = [];
    for (let i = 0; i <= PUNTOS; i++) {
      const t = (T * i) / PUNTOS, x = t * this.kx; if (x > GANCHO) break;
      const h = this.altura(ts, t), k = Math.min(ts.length - 1, Math.floor(h + 1e-9));
      p.push({ x: GX + x, y: this.f.rapidez ? rapidez(ts[k]!, Math.min(1, h - k), this.f.chorro?.[k]) * this.n * ALTO * 0.94 : h * ALTO });
    }
    return p;
  }
  private tramo(i: number): Tramo { const t = this.f.piezas[i]!; return this.girada[i] ? volteado(t) : t; }
  private puestos() { return Array.from({ length: this.n }, (_, k) => { const i = this.enRanura(k); return i === null ? null : this.tramo(i); }); }
  private lleno() { const p = this.puestos(); return !this.arrastre && p.every(Boolean) ? (p as Tramo[]) : null; }
  private conico(i: number | null) { return i !== null && this.f.piezas[i]![0] !== this.f.piezas[i]![1]; }
  ranuras() { return Array.from({ length: this.n }, (_, k) => new THREE.Vector3(VX, (k + 0.5) * ALTO, 0)); }
  sitio(_i: number, r: number) { return { p: new THREE.Vector3(VX, (r + 0.5) * ALTO, 0) }; }
  protected override vuelta(i: number) { return this.conico(i) ? new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), this.girada[i] ? Math.PI : 0) : null; }
  protected override cambio() { this.fase = 'quieto'; this.espera = 0; this.t = 0; }
  protected override extra() { return this.girada.map(Number); }
  protected override ponExtra(x: unknown) { if (Array.isArray(x)) this.girada = (x as number[]).map(Boolean); }
  private voltea() { const i = this.elegida; if (!this.conico(i)) return; this.girada[i!] = !this.girada[i!]; this.movidas++; vibra(12); this.cambio(); this.ctx.jugada(); }
  protected override otraVez(i: number) { if (this.conico(i)) this.voltea(); else this.escoge(null); }
  override mandos(): Mando[] { return [{ tipo: 'boton', id: 'voltea', texto: 'Voltear', principal: true, apagado: !this.conico(this.elegida), pulsa: () => this.voltea() }, this.devuelve()]; }
  override tecla(k: string, mayus = false) { if ((k === 'r' || k === ' ') && this.conico(this.elegida)) { this.voltea(); return true; } return super.tecla(k, mayus); }
  protected override cuadro(dt: number) {
    const p = this.lleno();
    if (!p) { if (this.fase !== 'quieto') this.cambio(); this.espera = 0; }
    else if (this.fase === 'quieto' && (this.espera += dt) > 1) {
      this.fase = 'llenando'; this.t = 0; this.linea.geometry.dispose(); this.linea.geometry = cinta(this.curva(p), 0.12, 0.03); this.linea.material.color.set('#2c4bd8'); this.ctx.refresca();
    }
    const T = p ? this.total(p) : 1;
    if (p && this.fase === 'llenando') {
      this.t = Math.min(T, this.t + (dt * T) / (0.95 * this.n + 0.6));
      if (this.t >= T) { this.fase = 'lleno'; this.llenadas++; if (seSepara(p, this.f.meta) >= 0) this.linea.material.color.set('#f2503b'); this.ctx.jugada(); this.ctx.refresca(); }
    }
    const corre = this.fase !== 'quieto', h = p && corre ? this.altura(p, this.t) : 0;
    this.linea.visible = corre; if (corre && p) this.linea.geometry.setDrawRange(0, Math.floor(Math.min(this.t / T, 1) * PUNTOS) * 6);
    this.agua.forEach((a, k) => {
      const lleva = p && corre ? Math.max(0, Math.min(1, h - k)) : 0, sello = p && lleva ? `${p[k]!.join()}|${lleva.toFixed(3)}` : ''; a.visible = lleva > 0.002;
      if (a.visible && a.userData.sello !== sello) { a.userData.sello = sello; const [r0, r1] = p![k]!, alto = ALTO * lleva; a.geometry.dispose(); a.geometry = new THREE.CylinderGeometry((r0 + (r1 - r0) * lleva) * K * 0.97, r0 * K * 0.97, alto, 40); a.position.y = k * ALTO + alto / 2; }
    });
    const y = h * ALTO, x = Math.min(GX + this.t * this.kx, GX + GANCHO); this.nivel.visible = this.fase === 'llenando' && !this.f.rapidez; this.nivel.position.set((VX + x) / 2, y, 0.05); this.nivel.scale.x = x - VX;
    const cae = this.n * ALTO + 0.6; this.chorro.visible = this.fase === 'llenando' && this.t < T; { const c = this.f.chorro?.[Math.min(this.n - 1, Math.floor(h + 1e-6))] ?? 1; this.chorro.scale.x = this.chorro.scale.z = c > 1 ? 1.9 : 1; } this.chorro.scale.y = cae - y; this.chorro.position.set(VX, (cae + y) / 2, 0);
    this.huecos.forEach((q, k) => { q.visible = this.enRanura(k) === null; q.material.color.set(this.arrastre?.ranura === k ? '#f4b52e' : this.elegida !== null ? '#2c4bd8' : '#8a93a8'); });
    if (this.fin >= 0) this.ctx.mesa.gira(Math.cos(this.fin * 1.3) * dt * 30, 0);
  }
  protected override masEtiquetas() { return [...(this.f.chorro ?? []).flatMap((c, k) => (c > 1 ? [{ texto: 'Chorro ×2', en: new THREE.Vector3(VX - 1.1, (k + 0.5) * ALTO, 1.2), clase: 'meta' }] : [])), { texto: this.f.rapidez ? 'rapidez' : 'altura', en: new THREE.Vector3(GX + 0.75, this.n * ALTO + 0.2, 0.05), clase: 'nota' }, { texto: 'tiempo', en: new THREE.Vector3(GX + GANCHO - 0.7, 0.25, 0.05), clase: 'nota' }]; }
  mensaje() {
    const p = this.puestos(), faltan = p.filter((x) => !x).length;
    if (this.fase === 'llenando') return { texto: 'El agua cae siempre igual. Mira cómo sube…' };
    if (this.fase === 'lleno') { const t = p as Tramo[], k = seSepara(t, this.f.meta); if (k < 0) return { texto: 'Las curvas coinciden.' }; const a = tiempo(t[k]!), b = tiempo(this.f.meta[k]!); return { texto: `En el tramo ${k + 1}, contando desde abajo, ${Math.abs(a - b) < 1e-6 ? 'tu curva se dobla distinto' : `tu recipiente se llenó ${a > b ? 'más despacio' : 'más rápido'}`}.`, alerta: true }; }
    if (!faltan) return { texto: 'Ya casi se abre la llave…' };
    if (faltan === this.n && this.f.rapidez) return { texto: 'Esta gráfica muestra qué tan rápido sube el agua, no por dónde va. Arma el recipiente que la cumple.' };
    if (faltan === this.n && this.f.chorro) return { texto: 'En dos tramos la llave echa el doble de agua. Arma el recipiente que da la curva amarilla.' };
    if (faltan === this.n) return { texto: `Arma con ${this.n} tramos el recipiente que se llena como muestra la curva amarilla.` };
    return { texto: `${faltan === 1 ? 'Falta 1 tramo' : `Faltan ${faltan} tramos`}. La llave se abre sola cuando esté completo.` };
  }
  completo() { const p = this.lleno(); return this.fase === 'lleno' && !!p && seSepara(p, this.f.meta) < 0; }
  cierre() { const n = this.llenadas; return { estrellas: (n <= 1 ? 3 : n <= 3 ? 2 : 1) as 1 | 2 | 3, dato: n === 1 ? 'A la primera llenada' : `${n} llenadas` }; }
}
export const fichaFlorero: FichaReto = {
  id: 'florero', nombre: 'El florero y la curva', que: 'Arma un recipiente que se llene de agua tal como muestra una gráfica.',
  tema: 'Funciones y razón de cambio', objetivo: 'Leer la pendiente de una gráfica: angosto sube rápido, ancho sube despacio, y si se abre la curva se acuesta.',
  error: 'Leer la gráfica como si fuera el dibujo del recipiente.', companero: 'Cómo leer un solo tramo: cuánto tiempo tarda en subir la misma altura.',
  idea: (v) => FLOREROS[v]!.idea,
  controles: {
    dedo: ['Arrastra un tramo a su altura, o toca el tramo y luego el lugar.', 'Un segundo toque voltea los tramos inclinados.', 'La llave se abre sola cuando el recipiente está completo.', 'Arrastra el fondo para girar la vista. Con dos dedos acercas.'],
    raton: ['Arrastra un tramo, o escógelo con las teclas 1 a 8.', 'Las flechas lo suben o lo bajan. La R voltea los tramos inclinados.', 'La llave se abre sola cuando el recipiente está completo.', 'Arrastra el fondo o usa el botón derecho para girar la vista. La rueda acerca.'],
  },
  muestra: JSON.stringify({ l: [0, null, null, 1, null, null], t: 0, x: 0 }),
  novedad: (v) => [, , , , , 'La llave echa el doble de agua en los tramos que dicen «Chorro ×2». Un tramo ancho puede subir rápido si le cae más agua.', 'La gráfica es otra: ya no dice por dónde va el agua, sino qué tan rápido sube en cada momento.', 'Gráfica de rapidez, ahora con tramos que se abren y se cierran.'][v],
  dificiles: 5,
  versiones: FLOREROS.map((f) => f.nombre), crea: (c, v) => new RetoFlorero(c, FLOREROS[v]!),
};
