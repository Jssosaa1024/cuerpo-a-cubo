export const MIN = 1, MAX = 9;
/** Fichas en una regla del 1 al 9. Las `fijas` no se mueven; las `libres` las pone el jugador. */
export interface Muestra { nombre: string; fijas: number[]; libres: number; media: number; mediana: number; rango?: number; idea: string }
export const suma = (d: number[]) => d.reduce((a, b) => a + b, 0);
export const mediana = (d: number[]) => { const o = [...d].sort((a, b) => a - b), m = o.length >> 1; return o.length % 2 ? o[m]! : (o[m - 1]! + o[m]!) / 2; };
export const rango = (d: number[]) => (d.length ? Math.max(...d) - Math.min(...d) : 0);
/** Positivo: la regla se va hacia la derecha. */
export const inclinacion = (m: Muestra, d: number[]) => suma(d) - m.media * d.length;
export const cumple = (m: Muestra, libres: number[]) => { const d = [...m.fijas, ...libres]; return { lista: libres.length === m.libres, media: inclinacion(m, d) === 0, mediana: mediana(d) === m.mediana, rango: m.rango === undefined || rango(d) === m.rango }; };
export const lista = (m: Muestra, l: number[]) => Object.values(cumple(m, l)).every(Boolean);
export function posibles(n: number, desde = MIN): number[][] { if (!n) return [[]]; const s: number[][] = []; for (let v = desde; v <= MAX; v++) for (const r of posibles(n - 1, v)) s.push([v, ...r]); return s; }
export const soluciones = (m: Muestra) => posibles(m.libres).filter((l) => lista(m, l));
const LEY = 'La media es el punto donde la regla se equilibra. La mediana es el dato que queda en la mitad de la fila.';
export const MUESTRAS: Muestra[] = [
  { nombre: 'Una ficha lejos', fijas: [9], libres: 4, media: 4, mediana: 2, idea: `${LEY} El 9 jaló la media hasta 4, y la mediana se quedó en 2.` },
  { nombre: 'Hacia el otro lado', fijas: [1], libres: 4, media: 6, mediana: 8, idea: `${LEY} Un solo dato bajo hace que la media quede por debajo de la mayoría.` },
  { nombre: 'Dos fichas lejos', fijas: [9, 9], libres: 5, media: 6, mediana: 4, idea: `${LEY} Las fichas del extremo pesan más por estar lejos; para la mediana solo cuentan como una más.` },
  { nombre: 'Un extremo a cada lado', fijas: [1, 9], libres: 5, media: 5, mediana: 3, idea: `${LEY} Los dos extremos se compensan, pero la mitad de los datos sigue en 3 o menos.` },
  { nombre: 'La mayoría arriba', fijas: [1, 2], libres: 5, media: 5, mediana: 7, idea: `${LEY} Más de la mitad de los datos supera la media, y no hay ninguna contradicción.` },
];
