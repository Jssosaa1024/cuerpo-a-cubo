import type { Poliedro } from '../../geo/entero.ts';
import { CUBO, type TipoPieza } from './piezas.ts';

export interface NivelEnsamble {
  id: string;
  nombre: string;
  consigna: string;
  bandeja: TipoPieza[];
  objetivo: Poliedro;
  /** Segundos para tres, dos y una estrella. */
  tiempos: [number, number, number];
  /** Lo que se cuenta al terminar, nunca antes. */
  idea: string;
}

export const NIVELES: NivelEnsamble[] = [
  {
    id: 'tres-piramides',
    nombre: 'El cubo partido en tres',
    consigna: 'Escoge las piezas que arman el cubo. Sobran varias.',
    bandeja: ['piramide', 'piramide', 'piramide', 'recta', 'recta', 'tetra', 'cuna', 'esquina'],
    objetivo: CUBO,
    tiempos: [60, 120, 240],
    idea: 'Tres pirámides iguales llenan el cubo. Por eso una pirámide ocupa un tercio del prisma que tiene su misma base y su misma altura.',
  },
  {
    id: 'cuna-y-diente',
    nombre: 'Medio, un tercio y un sexto',
    consigna: 'Arma el cubo otra vez. Ahora hay más de una forma de lograrlo.',
    bandeja: ['cuna', 'piramide', 'piramide', 'dienteD', 'dienteI', 'recta', 'esquina', 'baja'],
    objetivo: CUBO,
    tiempos: [90, 180, 300],
    idea: 'La cuña es medio cubo, la pirámide un tercio y el diente un sexto. Una mitad, un tercio y un sexto suman un entero.',
  },
  {
    id: 'cuatro-esquinas',
    nombre: 'El tetraedro escondido',
    consigna: 'Dentro de este cubo cabe un tetraedro regular. Rodéalo.',
    bandeja: ['tetra', 'esquina', 'esquina', 'esquina', 'esquina', 'piramide', 'dienteD', 'recta'],
    objetivo: CUBO,
    tiempos: [90, 180, 300],
    idea: 'Si a un cubo le quitas cuatro esquinas de un sexto, queda un tetraedro regular que ocupa un tercio.',
  },
];
