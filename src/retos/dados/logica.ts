/** Colores: 0 rojo, 1 azul, 2 amarillo. */
export type Suceso = { tipo: 'ambos'; c: number } | { tipo: 'alguno'; c: number } | { tipo: 'mezcla'; a: number; b: number } | { tipo: 'iguales' } | { tipo: 'ninguno'; c: number };
/** `de36` parejas de las 36. Con `si`, solo se miran las parejas que lo cumplen: `de36` de cada `de`. */
export interface Meta { suceso: Suceso; de36: number; si?: Suceso; de?: number }
export interface Par { nombre: string; colores: 2 | 3; metas: Meta[]; idea: string }
export type Dado = number[];
export const cumple = (s: Suceso, x: number, y: number) => (s.tipo === 'ambos' ? x === s.c && y === s.c : s.tipo === 'alguno' ? x === s.c || y === s.c : s.tipo === 'ninguno' ? x !== s.c && y !== s.c : s.tipo === 'iguales' ? x === y : (x === s.a && y === s.b) || (x === s.b && y === s.a));
export const cuenta = (s: Suceso, a: Dado, b: Dado) => a.reduce((t, x) => t + b.filter((y) => cumple(s, x, y)).length, 0);
/** Cuántas parejas cuentan para la meta, y de cuántas. */
export const mide = (m: Meta, a: Dado, b: Dado) => ({ n: a.reduce((t, x) => t + b.filter((y) => cumple(m.suceso, x, y) && (!m.si || cumple(m.si, x, y))).length, 0), de: m.si ? cuenta(m.si, a, b) : 36 });
export const logra = (m: Meta, a: Dado, b: Dado) => { const q = mide(m, a, b); return m.si ? q.de > 0 && q.n * m.de! === m.de36 * q.de : q.n === m.de36; };
export const listo = (p: Par, a: Dado, b: Dado) => p.metas.every((m) => logra(m, a, b));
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
  { nombre: 'Del mismo color', colores: 3, metas: [{ suceso: ambos(0), de36: 3 }, { suceso: ambos(2), de36: 4 }, { suceso: { tipo: 'iguales' }, de36: 10 }], idea: `${LEY} «Del mismo color» junta tres casos que no se mezclan, y por eso se suman: 3 rojas, 3 azules y 4 amarillas son 10.` },
  { nombre: 'Si ya salió un rojo', colores: 2, metas: [{ suceso: alguno(0), de36: 28 }, { suceso: ambos(0), de36: 2, si: alguno(0), de: 7 }], idea: 'Cuando ya sabes que salió algún rojo, solo miras esas 28 parejas. Dos rojos son 2 × 4 = 8, y 8 de 28 es lo mismo que 2 de 7.' },
  { nombre: 'Si no salió amarillo', colores: 3, metas: [{ suceso: { tipo: 'ninguno', c: 2 }, de36: 16 }, { suceso: ambos(0), de36: 3, si: { tipo: 'ninguno', c: 2 }, de: 8 }], idea: 'Sin amarillo quedan 4 × 4 = 16 parejas. De esas, 2 × 3 = 6 son de dos rojos, y 6 de 16 es lo mismo que 3 de 8.' },
];
