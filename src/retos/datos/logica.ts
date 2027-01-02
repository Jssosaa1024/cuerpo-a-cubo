export const MIN = 1, MAX = 9;
/** Fichas en una regla del 1 al 9. Las `fijas` no se mueven; las `libres` las pone el jugador. */
export interface Muestra { nombre: string; fijas: number[]; libres: number; media: number; mediana: number; rango?: number; moda?: number; idea: string }
export const suma = (d: number[]) => d.reduce((a, b) => a + b, 0);
export const mediana = (d: number[]) => { const o = [...d].sort((a, b) => a - b), m = o.length >> 1; return o.length % 2 ? o[m]! : (o[m - 1]! + o[m]!) / 2; };
export const rango = (d: number[]) => (d.length ? Math.max(...d) - Math.min(...d) : 0);
/** El dato que más se repite, si es uno solo. */
export const moda = (d: number[]) => { const n = (x: number) => d.filter((y) => y === x).length, t = Math.max(0, ...d.map(n)), l = [...new Set(d)].filter((x) => n(x) === t); return l.length === 1 ? l[0]! : null; };
/** Positivo: la regla se va hacia la derecha. */
export const inclinacion = (m: Muestra, d: number[]) => suma(d) - m.media * d.length;
export const cumple = (m: Muestra, libres: number[]) => { const d = [...m.fijas, ...libres]; return { lista: libres.length === m.libres, media: inclinacion(m, d) === 0, mediana: mediana(d) === m.mediana, rango: m.rango === undefined || rango(d) === m.rango, moda: m.moda === undefined || moda(d) === m.moda }; };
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
  { nombre: 'Seis fichas', fijas: [9], libres: 5, media: 5, mediana: 4.5, idea: 'Con seis datos no hay uno en la mitad: la mediana es el punto medio entre el tercero y el cuarto. Puede caer en un número que nadie sacó.' },
  { nombre: 'También el rango', fijas: [7], libres: 6, media: 5, mediana: 4, rango: 5, idea: 'El rango es el dato mayor menos el menor: dice qué tan regados están. Dos grupos con la misma media pueden tener rangos muy distintos.' },
  { nombre: 'También la moda', fijas: [9], libres: 6, media: 5, mediana: 4, moda: 3, idea: 'La moda es 3, la mediana 4 y la media 5. Unos pocos datos altos jalan la media más que la mediana, y a la moda no la mueven.' },
];
