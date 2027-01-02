import { ordenes } from '../../juego/combina.ts';
/** Un tramo de recipiente de altura 1: radio abajo y radio arriba. */
export type Tramo = readonly [number, number];
export const R2 = Math.SQRT2;
export const ANGOSTO: Tramo = [1, 1], MEDIO: Tramo = [R2, R2], ANCHO: Tramo = [2, 2], ABRE: Tramo = [1, 2], CIERRA: Tramo = [2, 1];
export interface Florero { nombre: string; piezas: Tramo[]; meta: Tramo[]; /** Cuánto echa la llave mientras se llena cada tramo; si falta, siempre 1. */ chorro?: number[]; /** La gráfica muestra la rapidez con que sube el agua, no su altura. */ rapidez?: boolean; idea: string }
/** Tiempo para llenar el tramo hasta la fracción h. El chorro es constante: el tiempo es el volumen (sin π). */
export const tiempo = ([a, b]: Tramo, h = 1) => (a === b ? a * a * h : ((a + (b - a) * h) ** 3 - a ** 3) / (3 * (b - a)));
export const total = (t: Tramo[], q?: number[]) => t.reduce((s, x, k) => s + tiempo(x) / (q?.[k] ?? 1), 0);
/** Altura del agua en el instante t. */
export function altura(ts: Tramo[], t: number, q?: number[]) {
  let h = 0;
  for (const [k, x] of ts.entries()) { const c = q?.[k] ?? 1, T = tiempo(x) / c; if (t >= T - 1e-9) { t -= T; h++; continue; } let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (tiempo(x, m) / c < t) lo = m; else hi = m; } return h + lo; }
  return h;
}
export const volteado = ([a, b]: Tramo): Tramo => [b, a];
export const igual = (a: Tramo, b: Tramo) => a[0] === b[0] && a[1] === b[1];
/** Primer tramo donde las curvas se separan, o -1. */
export const seSepara = (a: Tramo[], b: Tramo[]) => a.findIndex((x, i) => !igual(x, b[i]!));
const nombre = (t: Tramo[]) => t.map((x) => x.map((r) => r.toFixed(2)).join('-')).join(' ');
/** Todos los recipientes distintos que se pueden armar. */
export function armables(f: Florero) {
  const s = new Map<string, Tramo[]>();
  for (const o of ordenes(f.piezas, f.meta.length)) for (let m = 0; m < 2 ** o.length; m++) { const t = o.map((x, i) => (m & (1 << i) ? volteado(x) : x)); s.set(nombre(t), t); }
  return [...s.values()];
}
/** Dos recipientes son el mismo reto si dan la misma curva en todos los instantes. */
export const mismaCurva = (a: Tramo[], b: Tramo[], q?: number[]) => Math.abs(total(a, q) - total(b, q)) < 1e-6 && Array.from({ length: 41 }, (_, i) => (total(a, q) * i) / 40).every((t) => Math.abs(altura(a, t, q) - altura(b, t, q)) < 1e-4);
/** Rapidez con que sube el agua en la fracción u del tramo: el chorro dividido por el área (sin π). La más alta es 1. */
export const rapidez = ([a, b]: Tramo, u: number, c = 1) => c / (a + (b - a) * u) ** 2;
const LEY = 'La curva sube rápido donde el recipiente es angosto y despacio donde es ancho.';
export const FLOREROS: Florero[] = [
  { nombre: 'Tres tramos rectos', piezas: [ANGOSTO, MEDIO, ANCHO, ANGOSTO, MEDIO, ANCHO], meta: [ANCHO, ANGOSTO, MEDIO], idea: `${LEY} El ancho tiene el doble de radio que el angosto y tarda cuatro veces más.` },
  { nombre: 'Cuatro tramos rectos', piezas: [ANCHO, ANGOSTO, MEDIO, MEDIO, ANGOSTO, ANCHO], meta: [MEDIO, ANCHO, ANGOSTO, MEDIO], idea: `${LEY} La pendiente de cada tramo es 1 dividido por el área del fondo.` },
  { nombre: 'Un tramo que se abre', piezas: [ANCHO, ABRE, ANGOSTO, MEDIO, ABRE, ANCHO, ANGOSTO], meta: [ANGOSTO, ABRE, ANCHO], idea: `${LEY} Si el recipiente se abre, la curva se va acostando; si se cierra, se va parando.` },
  { nombre: 'La panza', piezas: [ANGOSTO, ABRE, ANCHO, ANGOSTO, ABRE, MEDIO, ANCHO], meta: [ABRE, CIERRA, ANGOSTO, ANCHO], idea: `${LEY} Abrir y cerrar tardan lo mismo, pero las curvas se doblan al revés.` },
  { nombre: 'El reloj de arena', piezas: [ABRE, MEDIO, ANGOSTO, ANCHO, ABRE, ANGOSTO, MEDIO, ANCHO], meta: [CIERRA, ANGOSTO, ABRE, MEDIO], idea: `${LEY} Donde la curva cambia de forma, cambia el recipiente.` },
  { nombre: 'El chorro cambia', piezas: [ANCHO, ANGOSTO, MEDIO, MEDIO, ANGOSTO, ANCHO], meta: [MEDIO, ANCHO, ANGOSTO, ANCHO], chorro: [1, 2, 2, 1], idea: 'La rapidez es el chorro dividido por el área del fondo. Los dos primeros tramos suben igual de rápido: el segundo tiene el doble de área, pero recibe el doble de agua.' },
  { nombre: 'La gráfica de la rapidez', piezas: [ANCHO, ANGOSTO, MEDIO, MEDIO, ANGOSTO, ANCHO], meta: [MEDIO, ANGOSTO, ANCHO, MEDIO], rapidez: true, idea: 'Esta gráfica no dice por dónde va el agua, sino qué tan rápido sube. Donde es plana y baja, el agua sí está subiendo, pero despacio.' },
  { nombre: 'Rapidez que se acuesta', piezas: [ABRE, ANCHO, ANGOSTO, ABRE, MEDIO, ANGOSTO, ANCHO], meta: [CIERRA, MEDIO, ABRE, ANCHO], rapidez: true, idea: 'Si el recipiente se cierra, el agua sube cada vez más rápido; si se abre, cada vez más despacio. Un salto en la gráfica es un cambio brusco de ancho.' },
];
