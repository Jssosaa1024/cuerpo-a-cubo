import { convexo, volumen6, type Poliedro, type V3 } from '../../geo/entero.ts';

const C: V3[] = [
  [-6, -6, -6], [6, -6, -6], [6, 6, -6], [-6, 6, -6],
  [-6, -6, 6], [6, -6, 6], [6, 6, 6], [-6, 6, 6],
];
const v = (...i: number[]) => i.map((k) => C[k]!);

/** Piezas dibujadas dentro de un cubo de lado 12. La base de las pirámides queda abajo (y = -6). */
export const PIEZAS = {
  /** Pirámide de base cuadrada con la punta sobre una esquina: 1/3 del cubo. */
  piramide: convexo([...v(0, 1, 5, 4), C[3]!]),
  /** Pirámide recta, con la punta sobre el centro: también 1/3, pero no arma el cubo. */
  recta: convexo([...v(0, 1, 5, 4), [0, 6, 0]]),
  /** Pirámide recta que llega solo a la mitad: 1/6. */
  baja: convexo([...v(0, 1, 5, 4), [0, 0, 0]]),
  /** Medio cubo cortado por la diagonal: 1/2. */
  cuna: convexo(v(0, 1, 5, 4, 3, 7)),
  /** Tetraedro que recorre tres aristas seguidas: 1/6. Tiene versión zurda y diestra. */
  dienteD: convexo(v(0, 1, 2, 6)),
  dienteI: convexo(v(1, 0, 3, 7)),
  /** Esquina del cubo: 1/6. */
  esquina: convexo(v(0, 1, 3, 4)),
  /** Tetraedro regular: 1/3. */
  tetra: convexo(v(0, 2, 5, 7)),
} satisfies Record<string, Poliedro>;

export type TipoPieza = keyof typeof PIEZAS;
export const CUBO: Poliedro = convexo(C);
export const VOLUMEN: Record<TipoPieza, number> = Object.fromEntries(
  Object.entries(PIEZAS).map(([k, p]) => [k, volumen6(p)]),
) as Record<TipoPieza, number>;

/** Caja de medidas pares, centrada: sus vértices son enteros. */
export function caja(a: number, b: number, c: number): Poliedro {
  const [x, y, z] = [a / 2, b / 2, c / 2];
  return convexo([-x, x].flatMap((i) => [-y, y].flatMap((j) => [-z, z].map((k) => [i, j, k] as V3))));
}
/** Pirámide con base en una cara de la caja y punta en la esquina opuesta (o sobre el centro de la otra cara). */
export function piramideEnCaja(a: number, b: number, c: number, eje: 0 | 1 | 2, recta = false): Poliedro {
  const m = [a / 2, b / 2, c / 2], punta = recta ? m.map((x, i) => (i === eje ? x : 0)) : m;
  return convexo([...caja(a, b, c).vertices.filter((v) => v[eje] === -m[eje]!), punta as unknown as V3]);
}
