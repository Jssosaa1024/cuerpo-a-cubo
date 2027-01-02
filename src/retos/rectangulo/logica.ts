/** Medidas con equis: [n, k] significa n + k·x. */
export type Med = readonly [number, number];
export type Tipo = 'xx' | 'x' | 'u';
export interface Puesta { t: Tipo; giro: boolean; x: Med; y: Med }
export interface Arreglo { nombre: string; xx: number; x: number; u: number; /** Hay que formar un cuadrado y sobran cuadritos. */ cuadrado?: number; /** Hay que formar un cuadrado con todas las x² y todos los cuadritos, y sobran barras: aquí dice cuántas hacen falta. */ medio?: number; /** Lado del tablero, si no es el de siempre. */ mesa?: number; idea: string }
export const vale = (m: Med, x: number) => m[0] + m[1] * x;
export const mas = (a: Med, b: Med): Med => [a[0] + b[0], a[1] + b[1]];
export const menos = (a: Med, b: Med): Med => [a[0] - b[0], a[1] - b[1]];
export const ancho = (p: { t: Tipo; giro: boolean }): Med => (p.t === 'u' || (p.t === 'x' && p.giro) ? [1, 0] : [0, 1]);
export const fondo = (p: { t: Tipo; giro: boolean }): Med => (p.t === 'u' || (p.t === 'x' && !p.giro) ? [1, 0] : [0, 1]);
/** Mientras se juega, x se mueve entre 3 y 4 sin tocarlos: ninguna fila de cuadritos mide lo mismo que x. */
export const XS = [3.13, 3.5, 3.87];
export const pisa = (a: Puesta, b: Puesta, x: number) => {
  const e = 1e-6, s = (p: number, l: number, q: number, m: number) => p < q + m - e && q < p + l - e;
  return s(vale(a.x, x), vale(ancho(a), x), vale(b.x, x), vale(ancho(b), x)) && s(vale(a.y, x), vale(fondo(a), x), vale(b.y, x), vale(fondo(b), x));
};
export const chocan = (a: Puesta, b: Puesta) => XS.some((x) => pisa(a, b, x));
export const area = (p: Puesta[], x: number) => p.reduce((s, q) => s + vale(ancho(q), x) * vale(fondo(q), x), 0);
export const lados = (p: Puesta[], x: number) => [Math.max(...p.map((q) => vale(q.x, x) + vale(ancho(q), x))) - Math.min(...p.map((q) => vale(q.x, x))), Math.max(...p.map((q) => vale(q.y, x) + vale(fondo(q), x))) - Math.min(...p.map((q) => vale(q.y, x)))] as const;
/** ¿Es un rectángulo sin huecos para cualquier x? Un polinomio de grado 2 que coincide en tres valores es el mismo. */
export const esRectangulo = (p: Puesta[]) => p.length > 0 && p.every((a, i) => p.slice(i + 1).every((b) => !chocan(a, b))) && XS.every((x) => { const [a, b] = lados(p, x); return Math.abs(a * b - area(p, x)) < 1e-6; });
export const esCuadrado = (p: Puesta[]) => esRectangulo(p) && XS.every((x) => { const [a, b] = lados(p, x); return Math.abs(a - b) < 1e-6; });
export const cuantas = (p: Puesta[], t: Tipo) => p.filter((q) => q.t === t).length;
export const listo = (a: Arreglo, p: Puesta[]) => cuantas(p, 'xx') === a.xx && (a.medio !== undefined ? cuantas(p, 'u') === a.u && esCuadrado(p) : cuantas(p, 'x') === a.x && (a.cuadrado !== undefined ? esCuadrado(p) : cuantas(p, 'u') === a.u && esRectangulo(p)));
/** (a·x + b)(c·x + d): todas las parejas de lados que gastan exactamente esas fichas. */
export function factores(a: Arreglo, u = a.cuadrado ?? a.u, x = a.medio ?? a.x) {
  const s: [Med, Med][] = [];
  for (let m = 1; m <= a.xx; m++) if (a.xx % m === 0) for (let b = 0; b <= x; b++) for (let d = 0; d <= x; d++) { const c = a.xx / m; if (m * d + b * c === x && b * d === u && (m > c || (m === c && b <= d))) s.push([[b, m], [d, c]]); }
  return s;
}
/** Lado del tablero cuando el nivel no pide otro. */
export const MESA = 9.2;
export const ARREGLOS: Arreglo[] = [
  { nombre: 'x² + 5x + 6', xx: 1, x: 5, u: 6, idea: 'x² + 5x + 6 = (x + 2)(x + 3). Las barras se reparten en 2 y 3: suman 5, y su producto es 6.' },
  { nombre: 'Completar el cuadrado', xx: 1, x: 6, u: 12, cuadrado: 9, idea: 'x² + 6x + 9 = (x + 3)². La mitad de las barras va a cada lado, y la esquina pide 3 × 3 cuadritos.' },
  { nombre: '2x² + 7x + 3', xx: 2, x: 7, u: 3, idea: '2x² + 7x + 3 = (2x + 1)(x + 3). Un lado mide dos equis y uno; el otro, una equis y tres.' },
  { nombre: 'Otro cuadrado', xx: 4, x: 4, u: 6, cuadrado: 1, idea: '4x² + 4x + 1 = (2x + 1)². Dos barras a cada lado, y en la esquina basta un cuadrito.' },
  { nombre: 'x² + 7x + 10', xx: 1, x: 7, u: 10, idea: 'x² + 7x + 10 = (x + 2)(x + 5). De todas las parejas que suman 7, solo 2 y 5 multiplican 10.' },
  { nombre: 'Sin cuadritos', xx: 2, x: 5, u: 0, mesa: 12.6, idea: '2x² + 5x = x(2x + 5). Sin cuadritos no puede haber esquina: un lado mide solo x, y ese es el factor común.' },
  { nombre: '6x² + 7x + 2', xx: 6, x: 7, u: 2, mesa: 13, idea: '6x² + 7x + 2 = (3x + 2)(2x + 1). Las barras salen de dos partes: 3x × 1 y 2 × 2x. Juntas son las 7.' },
  { nombre: 'Faltan las barras', xx: 4, x: 16, u: 9, medio: 12, mesa: 10.6, idea: '(2x + 3)² = 4x² + 12x + 9. Entre el cuadrado azul y el amarillo quedan dos franjas iguales: 2 × (2x × 3) son 12 barras.' },
];
