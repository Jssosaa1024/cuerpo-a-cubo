import { verificaColocacion } from '../retos/ensamble/logica.ts';
import { NIVELES } from '../retos/ensamble/niveles.ts';
import type { Mensaje, Transporte } from './protocolo.ts';

export interface Rival { id: string; nombre: string; fraccion: number; ms: number | null; puntos: number }
export interface OyenteSesion { inicio(nivel: number, semilla: number): void; cambio(): void; termino(r: Rival): void }

const PUNTOS = [5, 3, 2]; // primero, segundo, tercero; los demás que terminen ganan 1

/** Carrera: todos arman la misma prueba a la vez y ven el avance de los demás. */
export class Sesion {
  rivales = new Map<string, Rival>();
  puntos = 0;
  private nivel = -1; private llegadas = 0;
  id: string; nombre: string;
  private red: Transporte; private oye: OyenteSesion;
  constructor(red: Transporte, id: string, nombre: string, oye: OyenteSesion) {
    this.red = red; this.id = id; this.nombre = nombre; this.oye = oye;
    red.recibe((m) => this.llega(m));
    red.envia({ t: 'hola', id, nombre });
  }
  private rival(id: string) {
    let r = this.rivales.get(id);
    if (!r) this.rivales.set(id, (r = { id, nombre: 'Jugador', fraccion: 0, ms: null, puntos: 0 }));
    return r;
  }
  private premia() { return PUNTOS[this.llegadas++] ?? 1; }
  private empieza(nivel: number) {
    this.nivel = nivel; this.llegadas = 0;
    for (const r of this.rivales.values()) { r.fraccion = 0; r.ms = null; }
  }
  private llega(m: Mensaje) {
    if (m.id === this.id) return;
    if (m.t === 'adios') { this.rivales.delete(m.id); this.oye.cambio(); return; }
    const r = this.rival(m.id);
    if (m.t === 'hola') {
      r.nombre = m.nombre.slice(0, 16);
      if (!m.respuesta) this.red.envia({ t: 'hola', id: this.id, nombre: this.nombre, respuesta: true });
    } else if (m.t === 'inicio') {
      this.empieza(m.nivel);
      this.oye.inicio(m.nivel, m.semilla);
    } else if (m.nivel === this.nivel) {
      if (m.t === 'avance' && r.ms === null) r.fraccion = m.fraccion;
      // Nadie gana de palabra: cada quien revisa la construcción que mandó el otro.
      if (m.t === 'fin' && r.ms === null && verificaColocacion(m.colocacion, NIVELES[m.nivel]!.objetivo)) {
        r.ms = m.ms; r.fraccion = 1; r.puntos += this.premia();
        this.oye.termino(r);
      }
    }
    this.oye.cambio();
  }
  inicia(nivel: number, semilla: number) {
    this.empieza(nivel);
    this.red.envia({ t: 'inicio', id: this.id, nivel, semilla });
    this.oye.inicio(nivel, semilla);
  }
  avanza(fraccion: number, ms: number) { this.red.envia({ t: 'avance', id: this.id, nivel: this.nivel, fraccion, ms }); }
  termina(ms: number, colocacion: (Mensaje & { t: 'fin' })['colocacion']) {
    this.puntos += this.premia();
    this.red.envia({ t: 'fin', id: this.id, nivel: this.nivel, ms, colocacion });
  }
  cierra() { this.red.envia({ t: 'adios', id: this.id }); this.red.cierra(); }
}
