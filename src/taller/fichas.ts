import * as THREE from 'three';
import { suave, vibra, type Contexto, type Mando, type Punto, type RetoVivo } from './reto.ts';

export const pinta = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });
export const plano = (color: string, opacidad = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacidad < 1, opacity: opacidad, depthWrite: opacidad === 1 });
export const bloque = <M extends THREE.Material>(w: number, h: number, l: number, m: M, x = 0, y = 0, z = 0): THREE.Mesh<THREE.BufferGeometry, M> => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), m); b.position.set(x, y, z); return b; };
export const libera = (g: THREE.Object3D) => g.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); for (const m of [o.material].flat() as THREE.Material[]) m.dispose(); } });
export interface Sitio { p: THREE.Vector3; q?: THREE.Quaternion }
export interface Ficha { g: THREE.Group; radio: number; lugar: number | null; turno: number; pos: THREE.Vector3; q: THREE.Quaternion; escala: number; pegada: boolean; /** No está disponible: su casilla queda vacía. */ fuera: boolean }
const RECTO = new THREE.Quaternion();

/**
 * Base de los retos de «bandeja y ranuras»: las fichas esperan en la bandeja y se arrastran a un lugar de la escena.
 * También se juega tocando la ficha y luego el lugar, o con el teclado. Cada reto dice dónde están las ranuras y qué pasa al llenarlas.
 */
export abstract class RetoFichas implements RetoVivo {
  grupo = new THREE.Group(); abstract caja: THREE.Box3; abstract mirada: { yaw: number; pitch: number };
  fichas: Ficha[] = []; protected ctx: Contexto; protected elegida: number | null = null; protected sobreF: number | null = null;
  protected movidas = 0; protected fin = -1; protected reloj = 0;
  /** Cuántas fichas caben en una ranura. */
  protected cabe = 1; protected alcance = 1.6;
  protected arrastre: { i: number; antes: string; en: THREE.Vector3; ranura: number | null } | null = null; private candidata = -1; private turno = 0;
  constructor(ctx: Contexto) { this.ctx = ctx; }
  get enBandeja() { return this.fichas.length; }

  /** Puntos de la escena a donde se apunta para dejar una ficha. */
  abstract ranuras(): THREE.Vector3[];
  /** Dónde queda la ficha `i` dentro de esa ranura. */
  abstract sitio(i: number, ranura: number): Sitio;
  protected acepta(_i: number, _ranura: number) { return true; }
  /** Las fichas cambiaron de lugar. */
  protected cambio() { /* cada reto */ }
  /** Tocar una ficha ya escogida. */
  protected otraVez(_i: number) { this.escoge(null); }
  /** Giro propio de la ficha, también en la bandeja. */
  protected vuelta(_i: number): THREE.Quaternion | null { return null; }
  protected cuadro(_dt: number) { /* cada reto */ }
  protected extra(): unknown { return 0; } protected ponExtra(_x: unknown) { /* cada reto */ }

  protected nueva(g: THREE.Group, radio: number) { this.fichas.push({ g, radio, lugar: null, turno: 0, pos: new THREE.Vector3(), q: new THREE.Quaternion(), escala: 0.01, pegada: false, fuera: false }); this.grupo.add(g); }
  protected en(r: number) { return this.fichas.flatMap((f, i) => (f.lugar === r ? [i] : [])).sort((a, b) => this.fichas[a]!.turno - this.fichas[b]!.turno); }
  protected enRanura(r: number): number | null { return this.en(r)[0] ?? null; }
  protected escoge(i: number | null) { if (this.elegida !== i && this.fin < 0) { this.elegida = i; if (i !== null) vibra(); this.ctx.refresca(); } }
  protected lleva(i: number, r: number | null) {
    const f = this.fichas[i]!; if (r !== null && !this.acepta(i, r)) return false;
    if (r !== null && this.cabe === 1) { const o = this.enRanura(r); if (o !== null && o !== i) this.fichas[o]!.lugar = f.lugar !== null && this.acepta(o, f.lugar) ? f.lugar : null; }
    if (r !== f.lugar || this.cabe > 1) f.turno = ++this.turno; f.lugar = r; return true;
  }
  protected pone(i: number, r: number | null) {
    if (r === this.fichas[i]!.lugar) { this.cambio(); this.ctx.refresca(); return; }
    if (!this.lleva(i, r)) { this.cambio(); this.ctx.refresca(); return; }
    this.movidas++; vibra(12); this.cambio();
    if (this.cabe > 1 && r !== null) { const n = this.fichas.findIndex((f) => f.lugar === null && !f.fuera); this.elegida = n >= 0 ? n : i; }
    this.ctx.jugada();
  }
  private casilla(p: Punto) { const m = this.ctx.mesa, i = m.celdas.findIndex((c) => Math.abs(c.x - p.x) < m.celda / 2 && Math.abs(c.y - p.y) < m.celda / 2), f = this.fichas[i]; return f && f.lugar === null && !f.fuera ? i : -1; }
  private busca(p: Punto) {
    const c = this.casilla(p); if (c >= 0) return c;
    const puestas = this.fichas.flatMap((f, i) => (f.lugar !== null && !f.fuera ? [i] : [])), rc = new THREE.Raycaster(p.rayo.origin, p.rayo.direction);
    let mejor = -1, d = Infinity;
    for (const i of puestas) { const h = rc.intersectObject(this.fichas[i]!.g, true)[0]; if (h && h.distance < d) { d = h.distance; mejor = i; } }
    if (mejor >= 0) return mejor;
    d = p.tactil ? 30 : 12; for (const i of puestas) { const q = this.ctx.mesa.enPixeles(this.fichas[i]!.pos), e = Math.hypot(q.x - p.x, q.y - p.y); if (e < d) { d = e; mejor = i; } }
    return mejor;
  }
  /** Otros puntos donde soltar la ficha cuenta como soltarla en esa ranura. */
  protected tambien(_v: THREE.Vector3, _i: number | null): THREE.Vector3[] { return []; }
  protected ranuraEn(x: number, y: number, i: number | null) {
    const m = this.ctx.mesa; let d = Math.max(36, this.alcance / m.unidad(m.distancia())), mejor: number | null = null;
    this.ranuras().forEach((v, r) => { const e = Math.min(...[v, ...this.tambien(v, i)].map((w) => { const q = m.enPixeles(w); return Math.hypot(q.x - x, q.y - y); })); if (e < d && (i === null || this.acepta(i, r))) { d = e; mejor = r; } });
    return mejor as number | null;
  }
  abajo(p: Punto) { this.candidata = this.busca(p); return this.candidata >= 0; }
  mueve(p: Punto) {
    const i = this.candidata, m = this.ctx.mesa, y = p.y - (p.tactil ? 46 : 0); // el dedo no tapa la ficha
    if (!this.arrastre) { this.arrastre = { i, antes: this.foto(), en: this.fichas[i]!.pos.clone(), ranura: null }; if (this.fichas[i]!.lugar !== null) { this.fichas[i]!.lugar = null; this.cambio(); } this.escoge(i); }
    const a = this.arrastre, r = this.ranuraEn(p.x, y, i); a.en = m.aDistancia(p.x, y, m.distancia() * 0.94);
    if (r !== a.ranura) { a.ranura = r; if (r !== null) vibra(5); }
  }
  suelta() {
    const a = this.arrastre; if (!a) return; this.arrastre = null; const r = a.ranura, antes = a.antes;
    this.repone(antes); this.pone(a.i, r);
  }
  cancela() { const a = this.arrastre; this.arrastre = null; if (a) { this.repone(a.antes); this.cambio(); this.ctx.refresca(); } }
  toca(p: Punto) {
    const i = this.busca(p), e = this.elegida;
    if (i >= 0) {
      if (this.cabe > 1 && e !== null && i !== e && this.fichas[e]!.lugar === null && this.fichas[i]!.lugar !== null) this.pone(e, this.fichas[i]!.lugar);
      else if (i === e) this.otraVez(i); else this.escoge(i);
      return;
    }
    const r = this.ranuraEn(p.x, p.y, e); if (r !== null && e !== null) this.pone(e, r); else this.escoge(null);
  }
  sobre(p: Punto | null) { const i = p ? this.busca(p) : -1; this.sobreF = i >= 0 ? i : null; }
  protected devuelve(): Mando { const f = this.elegida === null ? null : this.fichas[this.elegida]!; return { tipo: 'boton', id: 'devuelve', texto: 'Devolver', apagado: f?.lugar == null, pulsa: () => { if (this.elegida !== null) this.pone(this.elegida, null); } }; }
  mandos(): Mando[] { return [this.devuelve()]; }
  tecla(k: string, mayus = false) {
    const n = this.fichas.length, e = this.elegida, f = e === null ? null : this.fichas[e]!;
    if (this.fichas[+k - 1] && !this.fichas[+k - 1]!.fuera) { this.escoge(+k - 1); return true; }
    if (k === 'Escape') { this.escoge(null); return true; }
    if (k === 'Tab') { let i = e ?? (mayus ? 0 : -1); for (let v = 0; v < n; v++) { i = (i + (mayus ? n - 1 : 1)) % n; if (!this.fichas[i]!.fuera) break; } this.escoge(i); return true; }
    if (!f) return false;
    if (k === 'Delete' || k === 'Backspace') { if (f.lugar !== null) this.pone(e!, null); return true; }
    const s = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[k]; if (!s) return false;
    const m = this.ranuras().length; let r = f.lugar;
    if (r === null) { r = Array.from({ length: m }, (_, j) => j).find((j) => this.acepta(e!, j) && (this.cabe > 1 || this.enRanura(j) === null)) ?? null; if (r === null) return true; }
    else { do r = (r + s + m) % m; while (r !== f.lugar && !this.acepta(e!, r)); }
    if (r !== f.lugar) { this.pone(e!, r); this.escoge(e); } return true;
  }
  foto() { const a = this.arrastre; return a ? a.antes : JSON.stringify({ l: this.fichas.map((f) => f.lugar), t: this.orden(), x: this.extra() }); }
  /** El orden de llegada, sin huecos, para que deshacer compare estados y no historias. */
  private orden() { const o = this.fichas.map((_, i) => i).sort((a, b) => this.fichas[a]!.turno - this.fichas[b]!.turno); return this.cabe > 1 ? this.fichas.map((_, i) => o.indexOf(i)) : 0; }
  private repone(t: string) {
    const e = JSON.parse(t) as { l: (number | null)[]; t: number[] | 0; x: unknown };
    e.l.forEach((l, i) => { this.fichas[i]!.lugar = l; if (e.t) this.fichas[i]!.turno = e.t[i]!; }); if (e.t) this.turno = e.t.length; this.ponExtra(e.x);
  }
  pon(t: string) { this.repone(t); if (this.elegida !== null && this.fichas[this.elegida]!.fuera) this.elegida = null; this.cambio(); this.ctx.refresca(); }
  abstract mensaje(): { texto: string; alerta?: boolean };
  abstract completo(): boolean;
  abstract cierre(): { estrellas: 1 | 2 | 3; dato: string };
  celebra() { this.fin = 0; this.elegida = null; this.sobreF = null; }
  /** Texto pegado a cada ficha. */
  protected rotulo(_i: number): { texto: string; sube?: number } | null { return null; }
  protected masEtiquetas(): { texto: string; en: THREE.Vector3; clase?: string }[] { return []; }
  etiquetas() {
    const m = this.ctx.mesa, u = m.unidad(m.distancia() * 0.7);
    return [...this.masEtiquetas(), ...this.fichas.flatMap((f, i) => {
      const r = f.fuera ? null : this.rotulo(i); if (!r) return [];
      const k = m.celdas[i], suelta = f.lugar === null && this.arrastre?.i !== i;
      return [{ texto: r.texto, en: suelta && k ? m.aDistancia(k.x, k.y + m.celda / 2 - 11, m.distancia() * 0.7) : f.pos.clone().add(new THREE.Vector3(0, (r.sube ?? 0) + 0 * u, 0)), clase: this.elegida === i ? 'fuerte' : '' }];
    })];
  }
  actualiza(dt: number) {
    this.reloj += dt; if (this.fin >= 0) this.fin += dt; this.cuadro(dt);
    const m = this.ctx.mesa, dB = m.distancia() * 0.7, radio = Math.max(...this.fichas.map((f) => f.radio)), porUnidad = (m.celda * 0.4 * m.unidad(dB)) / radio;
    this.fichas.forEach((f, i) => {
      const el = this.elegida === i, a = this.arrastre?.i === i ? this.arrastre : null; f.g.visible = !f.fuera; if (f.fuera) { f.pegada = false; return; }
      const r = a ? a.ranura : f.lugar, k = m.celdas[i], s: Sitio = r !== null ? this.sitio(i, r) : a ? { p: a.en } : { p: k ? m.aDistancia(k.x, k.y - 5, dB) : f.pos, q: m.camara.quaternion }, vu = this.vuelta(i), giro = (s.q ?? RECTO).clone(); if (vu) giro.multiply(vu);
      const bandeja = r === null && !a, escala = bandeja ? porUnidad * (el ? 1.14 : this.sobreF === i ? 1.07 : 1) : 1;
      // En la bandeja la ficha va pegada a la pantalla: no se atrasa cuando la cámara gira.
      const v = bandeja && f.pegada ? 1 : suave(dt, a ? 45 : 16); f.pos.lerp(s.p, v); f.q.slerp(giro, bandeja && f.pegada && !vu ? 1 : suave(dt, bandeja && f.pegada ? 30 : 18)); f.escala += (escala - f.escala) * suave(dt, 18);
      if (bandeja && !f.pegada && f.pos.distanceTo(s.p) < 0.05 * m.unidad(dB) * 100) f.pegada = true; if (!bandeja) f.pegada = false;
      f.g.position.copy(f.pos); f.g.quaternion.copy(f.q); f.g.scale.setScalar(Math.max(0.001, f.escala));
      const luz = el || a ? 0.05 : this.sobreF === i ? 0.03 : 0;
      f.g.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = !bandeja; const t = o.material as THREE.MeshStandardMaterial; if (t.emissive && !o.userData.propia) { t.emissive.set('#ffffff'); t.emissiveIntensity = luz; } } });
    });
  }
  quita() { libera(this.grupo); }
}
