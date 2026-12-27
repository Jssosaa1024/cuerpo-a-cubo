import type { Mesa } from './mesa.ts';
import type { Punto, RetoVivo } from './reto.ts';

/**
 * Reglas iguales en todos los retos:
 *  - un dedo (o clic) sobre una pieza la mueve; sobre el fondo gira la vista;
 *  - dos dedos siempre giran la vista y acercan, aunque estén sobre una pieza;
 *  - con ratón: botón derecho gira la vista, la rueda acerca, doble clic en el fondo centra.
 */
export class Gestos {
  private dedos = new Map<number, { x: number; y: number }>();
  private modo: 'nada' | 'espera' | 'pieza' | 'vista' | 'dos' = 'nada';
  private inicio = { x: 0, y: 0, t: 0 }; private agarro = false; private secundario = false; private seMovio = false;
  private previo = { x: 0, y: 0 }; private reloj = 0; private ultimoToque = { t: -1e9, x: 0, y: 0 };
  private lienzo: HTMLElement; private mesa: Mesa; private reto: () => RetoVivo | null;

  constructor(lienzo: HTMLElement, mesa: Mesa, reto: () => RetoVivo | null) {
    this.lienzo = lienzo; this.mesa = mesa; this.reto = reto;
    lienzo.addEventListener('pointerdown', (e) => this.baja(e));
    lienzo.addEventListener('pointermove', (e) => this.mueve(e));
    lienzo.addEventListener('pointerup', (e) => this.sube(e, false));
    lienzo.addEventListener('pointercancel', (e) => this.sube(e, true));
    lienzo.addEventListener('pointerleave', () => this.reto()?.sobre?.(null));
    lienzo.addEventListener('contextmenu', (e) => e.preventDefault());
    lienzo.addEventListener('wheel', (e) => { e.preventDefault(); mesa.acerca(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * 0.0016)); }, { passive: false });
  }
  private punto(e: PointerEvent): Punto {
    return { x: e.clientX, y: e.clientY, rayo: this.mesa.rayo(e.clientX, e.clientY), tactil: e.pointerType === 'touch', secundario: this.secundario };
  }
  private baja(e: PointerEvent) {
    const r = this.reto(); if (!r) return;
    try { this.lienzo.setPointerCapture(e.pointerId); } catch { /* el puntero ya se fue */ }
    this.dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.dedos.size === 2) { this.corta(); this.modo = 'dos'; return; }
    if (this.dedos.size > 2) return;
    this.inicio = { x: e.clientX, y: e.clientY, t: performance.now() };
    this.previo = { x: e.clientX, y: e.clientY };
    this.secundario = e.button === 2; this.seMovio = false; this.modo = 'espera';
    this.agarro = e.button === 0 && r.abajo(this.punto(e));
    if (e.button === 1) { this.modo = 'vista'; e.preventDefault(); }
    const p = this.punto(e);
    if (e.button === 0 && r.larga) this.reloj = window.setTimeout(() => {
      if (this.modo !== 'espera') return;
      if (this.agarro) r.cancela();
      this.modo = 'nada'; r.larga!(p);
    }, 420);
  }
  /** Suelta sin efecto lo que el primer dedo llevaba. */
  private corta() { clearTimeout(this.reloj); if (this.agarro) this.reto()?.cancela(); this.agarro = false; }

  private mueve(e: PointerEvent) {
    const r = this.reto(); if (!r) return;
    const d = this.dedos.get(e.pointerId);
    if (!d) { if (e.pointerType !== 'touch') r.sobre?.(this.punto(e)); return; }
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (this.modo === 'dos') {
      const antes = this.separacion(); d.x = e.clientX; d.y = e.clientY; const ahora = this.separacion();
      if (antes > 0 && ahora > 0) this.mesa.acerca(ahora / antes);
      this.mesa.gira(dx / 2, dy / 2); // cada dedo aporta la mitad
      return;
    }
    d.x = e.clientX; d.y = e.clientY;
    if (this.modo === 'espera' && Math.hypot(e.clientX - this.inicio.x, e.clientY - this.inicio.y) > (e.pointerType === 'touch' ? 9 : 4)) {
      clearTimeout(this.reloj); this.seMovio = true; this.modo = this.agarro ? 'pieza' : 'vista';
      if (this.modo === 'vista') { this.mesa.gira(e.clientX - this.inicio.x, e.clientY - this.inicio.y); return; }
    }
    if (this.modo === 'vista') this.mesa.gira(dx, dy);
    else if (this.modo === 'pieza') {
      const n = r.trazoFino ? Math.min(60, Math.ceil(Math.hypot(e.clientX - this.previo.x, e.clientY - this.previo.y) / 8)) : 1, p = this.punto(e), de = this.previo;
      for (let i = 1; i < n; i++) { const x = de.x + ((p.x - de.x) * i) / n, y = de.y + ((p.y - de.y) * i) / n; r.mueve({ ...p, x, y, rayo: this.mesa.rayo(x, y) }); }
      r.mueve(p); this.previo = { x: p.x, y: p.y };
    }
  }
  private separacion() { const [a, b] = [...this.dedos.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; }

  private sube(e: PointerEvent, cancelado: boolean) {
    if (!this.dedos.delete(e.pointerId)) return;
    clearTimeout(this.reloj);
    const r = this.reto(), modo = this.modo;
    if (modo === 'dos') { if (this.dedos.size === 0) this.modo = 'nada'; return; } // el dedo que queda no agarra nada
    if (this.dedos.size) return;
    this.modo = 'nada'; if (!r) return;
    if (cancelado) { if (this.agarro) r.cancela(); }
    else if (modo === 'pieza') r.suelta(this.punto(e));
    else if (modo === 'espera') {
      if (this.agarro) r.cancela();
      const t = performance.now(), u = this.ultimoToque, doble = t - u.t < 320 && Math.hypot(e.clientX - u.x, e.clientY - u.y) < 24;
      this.ultimoToque = { t, x: e.clientX, y: e.clientY };
      if (doble && !this.agarro) this.mesa.centra(); else r.toca(this.punto(e));
    }
    this.agarro = false;
  }
}
