import * as THREE from 'three';
import { vibra, type Contexto, type FichaReto, type Mando, type Punto, type RetoVivo } from '../../taller/reto.ts';
import { Cubos, enPlano, rejilla, tocaCubo } from './cubos.ts';
import { clave, igualesSombras, minimo, SILUETAS, sombras, type Celda } from './logica.ts';

const N = 3, LEJOS = 1.15, BAJO = -1.5;
class TresSombras implements RetoVivo {
  grupo = new THREE.Group();
  caja = new THREE.Box3(new THREE.Vector3(-LEJOS - 0.1, BAJO, -LEJOS - 0.1), new THREE.Vector3(N + 0.4, N + 0.1, N + 0.4));
  trazoFino = true;
  mirada = { yaw: 0.68, pitch: 0.5 };
  private hechos = new Map<string, Celda>(); private activos = new Cubos('#f2503b', 40); private otros = new Cubos('#f2503b', 40, 0.42);
  private piso = 0; private rej = rejilla(N, N, '#1d2742', 0.045); private vidrio: THREE.Mesh; private fantasma: THREE.Mesh;
  private fichas: { m: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>; s: THREE.Mesh; pared: 0 | 1 | 2; k: string; meta: boolean }[] = [];
  private tope: number; private ejemplo: Celda[]; private ctx: Contexto; private movidas = 0; private aviso = ''; private fin = -1;
  private trazo: { quitar: boolean; previa: string } | null = null; private primera: Celda | null = null;

  constructor(ctx: Contexto, v: number) {
    this.ctx = ctx; this.ejemplo = SILUETAS[v]!.ejemplo; this.tope = minimo(this.ejemplo).cubitos;
    const meta = sombras(this.ejemplo), g = new THREE.BoxGeometry(0.94, 0.94, 0.08), gs = new THREE.BoxGeometry(0.7, 0.7, 0.05);
    for (const pared of [0, 1, 2] as const) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const k = `${i},${j}`, si = meta[pared].has(k);
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: si ? '#f4b52e' : '#fffaf0', roughness: 0.9 })), s = new THREE.Mesh(gs, new THREE.MeshBasicMaterial({ color: '#1d2742' }));
      s.position.z = 0.05; m.add(s);
      if (pared === 0) m.position.set(i + 0.5, j + 0.5, -LEJOS);
      if (pared === 1) { m.position.set(-LEJOS, j + 0.5, i + 0.5); m.rotation.y = Math.PI / 2; }
      if (pared === 2) { m.position.set(i + 0.5, BAJO, j + 0.5); m.rotation.x = -Math.PI / 2; }
      this.fichas.push({ m, s, pared, k, meta: si }); this.grupo.add(m);
    }
    this.vidrio = new THREE.Mesh(new THREE.BoxGeometry(N, 0.02, N), new THREE.MeshBasicMaterial({ color: '#56bcd6', transparent: true, opacity: 0.22, depthWrite: false })); this.vidrio.position.set(N / 2, 0, N / 2);
    this.fantasma = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.02, 1.02), new THREE.MeshBasicMaterial({ color: '#2c4bd8', transparent: true, opacity: 0.35, depthWrite: false })); this.fantasma.visible = false;
    this.rej.add(this.vidrio.translateX(0)); this.grupo.add(this.rej, this.activos.malla, this.otros.malla, this.fantasma);
    this.pinta();
  }
  private lista() { return [...this.hechos.values()]; }
  private pinta() {
    const l = this.lista(), s = sombras(l);
    this.activos.pon(l.filter((c) => c[1] === this.piso)); this.otros.pon(l.filter((c) => c[1] !== this.piso));
    for (const f of this.fichas) { const hay = s[f.pared].has(f.k); f.s.visible = hay; (f.s.material as THREE.MeshBasicMaterial).color.set(f.meta ? '#1d2742' : '#f2503b'); }
  }
  private apunta(p: Punto): Celda | null {
    const t = tocaCubo(p.rayo, this.lista().filter((c) => c[1] === this.piso)); if (t) return t.celda;
    const h = enPlano(p.rayo, 1, this.piso); if (!h) return null;
    const c: Celda = [Math.floor(h.x), this.piso, Math.floor(h.z)];
    return c[0] >= 0 && c[0] < N && c[2] >= 0 && c[2] < N ? c : null;
  }
  private aplica(c: Celda, quitar: boolean) {
    const k = clave(c); if (quitar !== this.hechos.has(k)) return;
    if (!quitar && this.hechos.size >= this.tope) { this.aviso = `Solo tienes ${this.tope} cubitos. Quita uno para ponerlo en otro lado.`; this.ctx.refresca(); return; }
    if (quitar) this.hechos.delete(k); else this.hechos.set(k, c);
    this.aviso = ''; vibra(); this.pinta(); this.ctx.refresca();
  }
  abajo(p: Punto) { const c = this.apunta(p); if (!c) return false; this.primera = c; this.trazo = { quitar: this.hechos.has(clave(c)), previa: this.foto() }; return true; }
  mueve(p: Punto) {
    const t = this.trazo; if (!t) return; if (this.primera) { this.aplica(this.primera, t.quitar); this.primera = null; }
    const h = enPlano(p.rayo, 1, this.piso + (t.quitar ? 1 : 0)); if (!h) return; const c: Celda = [Math.floor(h.x), this.piso, Math.floor(h.z)];
    if (c[0] >= 0 && c[0] < N && c[2] >= 0 && c[2] < N) this.aplica(c, t.quitar);
  }
  suelta() { this.trazo = null; this.movidas++; this.ctx.jugada(); }
  cancela() { const t = this.trazo; this.trazo = null; this.primera = null; if (t) this.pon(t.previa); }
  toca(p: Punto) { const c = this.apunta(p); if (c) { this.aplica(c, this.hechos.has(clave(c))); this.movidas++; this.ctx.jugada(); } }
  sobre(p: Punto | null) { const c = p && this.apunta(p); this.fantasma.visible = !!c; if (c) this.fantasma.position.set(c[0] + 0.5, c[1] + 0.5, c[2] + 0.5); }
  private vaA(n: number) { this.piso = n; this.aviso = ''; this.fantasma.visible = false; this.pinta(); this.ctx.refresca(); }
  mandos(): Mando[] { return [{ tipo: 'opciones', id: 'piso', valor: String(this.piso), opciones: [{ id: '0', texto: 'Piso 1' }, { id: '1', texto: 'Piso 2' }, { id: '2', texto: 'Piso 3' }], cambia: (i) => this.vaA(+i) }]; }
  tecla(k: string) {
    if (/^[123]$/.test(k)) { this.vaA(+k - 1); return true; }
    if (k === 'ArrowUp' || k === 'ArrowDown') { this.vaA(Math.max(0, Math.min(2, this.piso + (k === 'ArrowUp' ? 1 : -1)))); return true; }
    return false;
  }
  etiquetas() {
    return [
      { texto: 'De frente', en: new THREE.Vector3(N / 2, N + 0.3, -LEJOS), clase: 'nota' }, { texto: 'De lado', en: new THREE.Vector3(-LEJOS, N + 0.3, N / 2), clase: 'nota' },
      { texto: 'Desde arriba', en: new THREE.Vector3(N / 2, BAJO, N + 0.45), clase: 'nota' },
    ];
  }
  mensaje() { return this.aviso ? { texto: this.aviso, alerta: true } : { texto: this.hechos.size ? `Te quedan ${this.tope - this.hechos.size} cubitos.` : `Con ${this.tope} cubitos, tapa los cuadros amarillos de las tres paredes y ninguno blanco.` }; }
  completo() { return !this.trazo && igualesSombras(this.lista(), this.ejemplo); }
  cierre() { const m = this.movidas; return { estrellas: (m <= this.tope * 2 ? 3 : m <= this.tope * 4 ? 2 : 1) as 1 | 2 | 3, dato: `${m} movimientos` }; }
  celebra() { this.fin = 0; this.fantasma.visible = false; }
  foto() { return JSON.stringify(this.lista()); }
  pon(f: string) { this.hechos = new Map((JSON.parse(f) as Celda[]).map((c) => [clave(c), c])); this.aviso = ''; this.pinta(); this.ctx.refresca(); }
  actualiza(dt: number) {
    this.activos.actualiza(dt); this.otros.actualiza(dt); this.rej.position.y += (this.piso - this.rej.position.y) * Math.min(1, dt * 16);
    if (this.fin >= 0) { this.fin += dt; this.ctx.mesa.gira(Math.sin(this.fin * 1.4) * dt * -60, 0); }
  }
  quita() { this.activos.quita(); this.otros.quita(); this.grupo.traverse((o) => { if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh)) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); }
}
export const fichaSombras: FichaReto = {
  id: 'tres-sombras', nombre: 'Tres sombras', que: 'Cuelga cubitos hasta que sus tres sombras tapen las siluetas.',
  tema: 'Vistas de un sólido', objetivo: 'Coordinar las vistas de frente, de lado y desde arriba para reconstruir un sólido.',
  error: 'Creer que cada cuadro de la silueta necesita su propio cubito.', companero: 'Cómo un solo cubito puede tapar un cuadro en las tres paredes a la vez.',
  idea: (v) => { const m = minimo(SILUETAS[v]!.ejemplo); return `Con ${m.cubitos} cubitos hay ${m.formas.length === 1 ? 'una sola construcción' : `${m.formas.length} construcciones distintas`} que dan estas sombras. Tres vistas no siempre bastan para saber cómo es un sólido.`; },
  controles: {
    dedo: ['Escoge el piso: 1 abajo, 3 arriba.', 'Toca una casilla para poner un cubito, y tócalo otra vez para quitarlo.', 'Arrastra para poner o quitar varios.', 'Arrastra el fondo para girar la vista. Con dos dedos acercas.'],
    raton: ['Teclas 1, 2 y 3 para cambiar de piso.', 'Clic en una casilla para poner o quitar un cubito.', 'Arrastra el fondo o usa el botón derecho para girar la vista. La rueda acerca.'],
  },
  muestra: JSON.stringify([[1, 0, 2], [0, 0, 1], [2, 2, 1], [1, 1, 0]]),
  versiones: SILUETAS.map((s) => s.nombre), crea: (c, v) => new TresSombras(c, v),
};
