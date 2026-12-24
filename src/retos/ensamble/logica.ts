import {
  aplica, claveGiro, compone, cuartoDeVuelta, dentro, GIROS, seCruzan, transforma, volumen6,
  type Giro, type Poliedro, type V3,
} from '../../geo/entero.ts';
import { azar, baraja } from '../../juego/azar.ts';
import { PIEZAS, VOLUMEN, type TipoPieza } from './piezas.ts';

export interface PiezaEnJuego {
  id: number;
  tipo: TipoPieza;
  giro: Giro;
  puesta: boolean;
}
/** Una colocación viaja por la red y se guarda: tipo de pieza + índice del giro (0 a 23). */
export type Colocacion = { tipo: TipoPieza; giro: number }[];

const indice = new Map(GIROS.map((g, i) => [claveGiro(g), i]));
export const indiceDeGiro = (g: Giro) => indice.get(claveGiro(g))!;

const cache = new Map<string, Poliedro>();
export function girada(tipo: TipoPieza, giro: Giro): Poliedro {
  const k = `${tipo}|${claveGiro(giro)}`;
  let p = cache.get(k);
  if (!p) cache.set(k, (p = transforma(PIEZAS[tipo], giro)));
  return p;
}

/**
 * El reto termina por geometría, no por comparar con una respuesta guardada.
 * Si todas las piezas están dentro, ninguna se mete en otra y sus volúmenes
 * suman el del objetivo, entonces lo llenan por completo.
 */
export function evalua(puestas: { tipo: TipoPieza; giro: Giro }[], objetivo: Poliedro) {
  const cuerpos = puestas.map((p) => girada(p.tipo, p.giro));
  const choca = cuerpos.map((c) => !dentro(c, objetivo));
  for (let i = 0; i < cuerpos.length; i++)
    for (let j = i + 1; j < cuerpos.length; j++)
      if (seCruzan(cuerpos[i]!, cuerpos[j]!)) choca[i] = choca[j] = true;
  const total = volumen6(objetivo);
  const bien = puestas.reduce((t, p, i) => t + (choca[i] ? 0 : VOLUMEN[p.tipo]), 0);
  return { choca, avance: bien / total, completo: bien === total && !choca.some(Boolean) };
}

export const verificaColocacion = (c: Colocacion, objetivo: Poliedro) =>
  c.every((p) => p.tipo in PIEZAS && GIROS[p.giro]) &&
  evalua(c.map((p) => ({ tipo: p.tipo, giro: GIROS[p.giro]! })), objetivo).completo;

export class EnsambleEstado {
  piezas: PiezaEnJuego[];
  objetivo: Poliedro;
  constructor(bandeja: TipoPieza[], objetivo: Poliedro, semilla: number) {
    this.objetivo = objetivo;
    const r = azar(semilla);
    // Misma semilla, misma bandeja: en una carrera todos reciben lo mismo.
    this.piezas = baraja(bandeja, r).map((tipo, id) => ({
      id, tipo, giro: GIROS[Math.floor(r() * 24)]!, puesta: false,
    }));
  }
  gira(id: number, eje: V3) {
    const p = this.piezas[id]!;
    p.giro = compone(cuartoDeVuelta(eje), p.giro);
  }
  pon(id: number, puesta: boolean) { this.piezas[id]!.puesta = puesta; }
  estado() {
    const puestas = this.piezas.filter((p) => p.puesta);
    const r = evalua(puestas, this.objetivo);
    return { ...r, choca: new Set(puestas.filter((_, i) => r.choca[i]).map((p) => p.id)) };
  }
  colocacion(): Colocacion {
    return this.piezas.filter((p) => p.puesta).map((p) => ({ tipo: p.tipo, giro: indiceDeGiro(p.giro) }));
  }
}
export { aplica };
