/** Colores: 0 rojo, 1 azul, 2 amarillo. */
export type Suceso = { tipo: 'ambos'; c: number } | { tipo: 'alguno'; c: number } | { tipo: 'mezcla'; a: number; b: number } | { tipo: 'iguales' };
export interface Par { nombre: string; colores: 2 | 3; metas: { suceso: Suceso; de36: number }[]; idea: string }
export type Dado = number[];
export const cumple = (s: Suceso, x: number, y: number) => (s.tipo === 'ambos' ? x === s.c && y === s.c : s.tipo === 'alguno' ? x === s.c || y === s.c : s.tipo === 'iguales' ? x === y : (x === s.a && y === s.b) || (x === s.b && y === s.a));
export const cuenta = (s: Suceso, a: Dado, b: Dado) => a.reduce((t, x) => t + b.filter((y) => cumple(s, x, y)).length, 0);
export const listo = (p: Par, a: Dado, b: Dado) => p.metas.every((m) => cuenta(m.suceso, a, b) === m.de36);
/** Solo importa cuántas caras hay de cada color. */
export const repartos = (k: number, n = 6): number[][] => (k === 1 ? [[n]] : Array.from({ length: n + 1 }, (_, i) => repartos(k - 1, n - i).map((r) => [i, ...r])).flat());
export const caras = (r: number[]): Dado => r.flatMap((n, c) => Array<number>(n).fill(c));
export const soluciones = (p: Par) => { const r = repartos(p.colores); return r.flatMap((a, i) => r.slice(i).filter((b) => listo(p, caras(a), caras(b))).map((b) => [a, b] as const)); };
const ambos = (c: number): Suceso => ({ tipo: 'ambos', c }), alguno = (c: number): Suceso => ({ tipo: 'alguno', c }), mezcla = (a: number, b: number): Suceso => ({ tipo: 'mezcla', a, b });
const LEY = 'Las 36 parejas forman un cuadro de 6 × 6: las caras de un dado se multiplican por las del otro.';
export const PARES: Par[] = [
  { nombre: 'Dos colores', colores: 2, metas: [{ suceso: ambos(0), de36: 12 }, { suceso: ambos(1), de36: 6 }], idea: `${LEY} Con 3 y 4 caras rojas salen 3 × 4 = 12 parejas rojas: 3/6 × 4/6 = 12/36.` },
  { nombre: 'Tres colores', colores: 3, metas: [{ suceso: ambos(0), de36: 4 }, { suceso: ambos(1), de36: 3 }, { suceso: ambos(2), de36: 2 }], idea: `${LEY} 1 × 4 rojas, 3 × 1 azules y 2 × 1 amarillas.` },
  { nombre: 'Al menos un rojo', colores: 2, metas: [{ suceso: alguno(0), de36: 26 }, { suceso: ambos(0), de36: 4 }], idea: `${LEY} Lo contrario de «al menos un rojo» es «ninguno rojo»: 5 × 2 = 10 parejas, y 36 − 10 = 26.` },
  { nombre: 'Uno de cada color', colores: 3, metas: [{ suceso: ambos(0), de36: 8 }, { suceso: mezcla(0, 1), de36: 10 }, { suceso: alguno(2), de36: 16 }], idea: `${LEY} «Un rojo y un azul» puede salir de dos maneras, y las dos se suman: 2 × 1 + 2 × 4 = 10.` },
  { nombre: 'Muchos amarillos', colores: 3, metas: [{ suceso: ambos(0), de36: 2 }, { suceso: mezcla(0, 1), de36: 7 }, { suceso: alguno(2), de36: 24 }], idea: `${LEY} Sin amarillo quedan 4 × 3 = 12 parejas, y 36 − 12 = 24. Rojo con azul: 1 × 1 + 3 × 2 = 7.` },
];
