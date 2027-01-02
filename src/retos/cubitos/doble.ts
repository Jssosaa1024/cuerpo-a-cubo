import * as THREE from 'three';
import { vibra, type Contexto, type FichaReto, type Mando, type Punto, type RetoVivo } from '../../taller/reto.ts';
import { Cubos, enPlano, rejilla, tocaCubo } from './cubos.ts';
import { clave, ESCULTURAS, medidas, metaDe, mismaForma, type Celda, type Escultura } from './logica.ts';

const N = 7, ALTO = 7;
const cabe = (c: Celda) => c[0] >= 0 && c[0] < N && c[2] >= 0 && c[2] < N && c[1] >= 0 && c[1] < ALTO;

class Doble implements RetoVivo {
  grupo = new THREE.Group();
  caja = new THREE.Box3(new THREE.Vector3(-0.3, -0.4, -4), new THREE.Vector3(N + 0.3, 3.6, N + 0.3));
  trazoFino = true;
  mirada = { yaw: 0.42, pitch: 0.62 };
  private hechos = new Map<string, Celda>(); private cubos = new Cubos('#ffffff'); private modelo = new Cubos('#f2503b');
  private fantasma = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.02, 1.02), new THREE.MeshBasicMaterial({ color: '#2c4bd8', transparent: true, opacity: 0.4, depthWrite: false }));
  private modo: 'poner' | 'quitar' = 'poner';
  private bodega = 0; private viajes = 0; private pedido: number; private pedidos = 0;
  private trazo: { quitar: boolean; eje: 0 | 1 | 2; plano: number; capa: number; previa: string; toco: boolean } | null = null;
  private e: Escultura; private figura: Celda[]; private ctx: Contexto; private meta: Celda[]; private pivote = new THREE.Group(); private fin = -1; private aviso = '';

  constructor(ctx: Contexto, v: number) {
    this.ctx = ctx; this.e = ESCULTURAS[v]!; this.figura = this.e.figura; this.meta = metaDe(this.e); this.pedido = this.e.meta ? 1 : this.figura.length;
    const mat = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(N + 0.5, 0.3, N + 0.5), mat('#fbf3df')); base.position.set(N / 2, -0.16, N / 2); base.receiveShadow = true;
    const r = rejilla(N, N, '#d3c4a0'); r.position.y = 0.002;
    const m = medidas(this.figura), ped = new THREE.Mesh(new THREE.BoxGeometry(m[0]! + 0.6, 1.4, m[2]! + 0.6), mat('#1d2742'));
    this.pivote.position.set(N / 2 - m[0]! / 2, 1.2, -2.6 - m[2]! / 2); ped.position.set(m[0]! / 2, -0.7, m[2]! / 2); ped.receiveShadow = true;
    this.modelo.pon(this.figura); this.pivote.add(this.modelo.malla, ped);
    this.fantasma.visible = false;
    this.grupo.add(base, r, this.pivote, this.cubos.malla, this.fantasma);
  }
  private lista() { return [...this.hechos.values()]; }
  private pinta() { this.cubos.pon(this.lista(), (c) => ((c[0] + c[1] + c[2]) & 1 ? '#f4b52e' : '#ffc64d')); }
  private apunta(p: Punto, quitar: boolean): { celda: Celda; eje: 0 | 1 | 2; plano: number; capa: number } | null {
    const t = tocaCubo(p.rayo, this.lista());
    if (t) {
      const eje = t.normal.findIndex(Boolean) as 0 | 1 | 2, c = quitar ? t.celda : (t.celda.map((x, i) => x + t.normal[i]!) as unknown as Celda);
      return cabe(c) ? { celda: c, eje, plano: t.celda[eje]! + (t.normal[eje]! > 0 ? 1 : 0), capa: c[eje]! } : null;
    }
    if (quitar) return null;
    const h = enPlano(p.rayo, 1, 0); if (!h) return null;
    const c: Celda = [Math.floor(h.x), 0, Math.floor(h.z)];
    return cabe(c) ? { celda: c, eje: 1, plano: 0, capa: 0 } : null;
  }
  private apoyado(c: Celda) { return c[1] === 0 || [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some((d) => this.hechos.has(clave([c[0] + d[0]!, c[1] + d[1]!, c[2] + d[2]!]))); }
  private aplica(c: Celda, quitar: boolean) {
    const k = clave(c);
    if (quitar) { if (!this.hechos.delete(k)) return; this.bodega++; }
    else {
      if (this.hechos.has(k) || !this.apoyado(c)) return;
      if (!this.bodega) { this.aviso = this.viajes ? 'Se acabaron los cubitos. Pide otro viaje o quita alguno.' : 'Primero pide cubitos a la bodega.'; this.ctx.refresca(); return; }
      this.hechos.set(k, c); this.bodega--;
    }
    this.aviso = ''; vibra(); this.pinta(); this.ctx.refresca();
  }
  private muestra(p: Punto | null, quitar: boolean) {
    const a = p && this.apunta(p, quitar); this.fantasma.visible = !!a; if (!a) return;
    this.fantasma.position.set(a.celda[0] + 0.5, a.celda[1] + 0.5, a.celda[2] + 0.5); (this.fantasma.material as THREE.MeshBasicMaterial).color.set(quitar ? '#f2503b' : '#2c4bd8');
  }
  abajo(p: Punto) {
    const quitar = this.modo === 'quitar', a = this.apunta(p, quitar);
    if (!a) return false;
    this.trazo = { quitar, eje: a.eje, plano: a.plano, capa: a.capa, previa: this.foto(), toco: false }; this.muestra(p, quitar);
    this.primera = a.celda; return true;
  }
  private primera: Celda | null = null;
  mueve(p: Punto) {
    const t = this.trazo; if (!t) return;
    if (this.primera) { this.aplica(this.primera, t.quitar); this.primera = null; }
    // El trazo no cambia de capa: se pinta sobre el mismo plano en que empezó.
    const h = enPlano(p.rayo, t.eje, t.plano); if (!h) return;
    const c = [Math.floor(h.x), Math.floor(h.y), Math.floor(h.z)]; c[t.eje] = t.capa;
    const cel = c as unknown as Celda; if (cabe(cel)) { this.aplica(cel, t.quitar); this.fantasma.position.set(cel[0] + 0.5, cel[1] + 0.5, cel[2] + 0.5); }
  }
  suelta() { this.trazo = null; this.fantasma.visible = false; this.ctx.jugada(); }
  cancela() { const t = this.trazo; this.trazo = null; this.primera = null; this.fantasma.visible = false; if (t) this.pon(t.previa); }
  toca(p: Punto) { const quitar = this.modo === 'quitar' || p.secundario, a = this.apunta(p, quitar); if (a) { this.aplica(a.celda, quitar); this.ctx.jugada(); } this.fantasma.visible = false; }
  larga(p: Punto) { const a = this.apunta(p, true); if (a) { this.aplica(a.celda, true); vibra(25); this.ctx.jugada(); } }
  sobre(p: Punto | null) { this.muestra(p, this.modo === 'quitar'); }
  private pide() { this.bodega += this.pedido; this.viajes++; this.pedidos += this.pedido; this.aviso = ''; vibra(15); this.ctx.jugada(); }
  mandos(): Mando[] {
    return [
      { tipo: 'opciones', id: 'modo', valor: this.modo, opciones: [{ id: 'poner', texto: 'Poner' }, { id: 'quitar', texto: 'Quitar' }], cambia: (m) => { this.modo = m as 'poner'; this.ctx.refresca(); } },
      { tipo: 'contador', id: 'pedido', texto: `En la bodega: ${this.bodega}`, valor: this.pedido, min: 1, max: 60, paso: 1, cambia: (v) => { this.pedido = v; this.ctx.refresca(); }, pide: { texto: `Pedir ${this.pedido}`, pulsa: () => this.pide() } },
    ];
  }
  tecla(k: string) {
    if (k === 'x' || k === 'q') { this.modo = this.modo === 'poner' ? 'quitar' : 'poner'; this.ctx.refresca(); return true; }
    if (k === '+' || k === '-') { this.pedido = Math.max(1, Math.min(60, this.pedido + (k === '+' ? 1 : -1))); this.ctx.refresca(); return true; }
    if (k === 'Enter') { this.pide(); return true; }
    return false;
  }
  /** Cuando las medidas cambian distinto, el modelo dice cuál es cuál y cuánto mide. */
  etiquetas() {
    if (!this.e.meta) return []; const [x, y, z] = medidas(this.figura) as [number, number, number], p = this.pivote.position;
    return [{ texto: `largo ${x}`, en: new THREE.Vector3(p.x + x / 2, p.y - 0.25, p.z + z + 0.45), clase: 'meta' }, { texto: `alto ${y}`, en: new THREE.Vector3(p.x - 0.45, p.y + y / 2, p.z + z), clase: 'meta' }, { texto: `fondo ${z}`, en: new THREE.Vector3(p.x + x + 0.55, p.y - 0.1, p.z + z / 2), clase: 'meta' }];
  }
  mensaje() {
    if (this.aviso) return { texto: this.aviso, alerta: true };
    if (this.hechos.size === this.meta.length && mismaForma(this.lista().map(([x, y, z]) => [-x, y, z]), this.meta)) return { texto: 'Casi: hiciste su reflejo en un espejo. Compárala con la roja.', alerta: true };
    if (!this.viajes) return { texto: this.e.pide ?? 'Haz la escultura roja con el doble de largo, de alto y de ancho. ¿Cuántos cubitos pides?' };
    return { texto: `Llevas ${this.hechos.size} cubitos puestos en ${this.viajes === 1 ? 'un viaje' : `${this.viajes} viajes`}.` };
  }
  completo() { return !this.trazo && mismaForma(this.lista(), this.meta); }
  cierre() {
    const sobran = this.pedidos - this.meta.length;
    return { estrellas: (this.viajes === 1 && !sobran ? 3 : this.viajes <= 2 ? 2 : 1) as 1 | 2 | 3, dato: `${this.viajes === 1 ? '1 viaje' : `${this.viajes} viajes`} a la bodega${sobran > 0 ? `, sobraron ${sobran}` : ''}` };
  }
  celebra() { this.fin = 0; this.fantasma.visible = false; }
  foto() { return JSON.stringify({ c: this.lista(), b: this.bodega, v: this.viajes, p: this.pedidos }); }
  pon(f: string) { const e = JSON.parse(f) as { c: Celda[]; b: number; v: number; p: number }; this.hechos = new Map(e.c.map((c) => [clave(c), c])); this.bodega = e.b; this.viajes = e.v; this.pedidos = e.p; this.aviso = ''; this.pinta(); this.ctx.refresca(); }
  actualiza(dt: number) {
    this.cubos.actualiza(dt); this.modelo.actualiza(dt);
    if (this.fin >= 0) { this.fin += dt; this.ctx.mesa.gira(-dt * 60, 0); this.cubos.malla.position.y = Math.max(0, 0.5 * Math.sin(Math.min(this.fin * 7, Math.PI))); }
  }
  quita() { this.cubos.quita(); this.modelo.quita(); this.grupo.traverse((o) => { if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh)) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); }
}
export const fichaDoble: FichaReto = {
  id: 'doble', nombre: 'La escultura al doble', que: 'Copia una escultura con el doble de largo, de alto y de ancho.',
  tema: 'Escala y volumen', objetivo: 'Prever que al duplicar las tres medidas el volumen se multiplica por ocho, no por dos.',
  error: 'Creer que al doble de las medidas le corresponde el doble de cubitos.', companero: 'Cómo se ve cada cubito rojo convertido en un bloque de 2 × 2 × 2.',
  novedad: (v) => ESCULTURAS[v]!.novedad,
  idea: (v) => { const e = ESCULTURAS[v]!, n = e.figura.length; return e.idea ?? `La escultura pasó de ${n} cubitos a ${8 * n}. Al duplicar largo, alto y ancho, el volumen queda multiplicado por 2 × 2 × 2.`; },
  controles: {
    dedo: ['Pide cubitos a la bodega: cada viaje cuenta.', 'Toca el piso o la cara de un cubito para poner otro.', 'Arrastra para poner una fila completa.', 'Mantén el dedo sobre un cubito para quitarlo.', 'Con dos dedos giras la vista y acercas.'],
    raton: ['Pide cubitos a la bodega: cada viaje cuenta.', 'Clic para poner un cubito; arrastra para poner una fila.', 'Clic derecho sobre un cubito para quitarlo. La X cambia entre poner y quitar.', 'Arrastra con el botón derecho para girar la vista. La rueda acerca.'],
  },
  muestra: JSON.stringify({ c: [[2, 0, 3], [3, 0, 3], [2, 0, 4], [3, 0, 4], [4, 0, 4], [2, 1, 3], [2, 1, 4]], b: 1, v: 1, p: 8 }),
  dificiles: 4,
  versiones: ESCULTURAS.map((e) => e.nombre), crea: (c, v) => new Doble(c, v),
};
