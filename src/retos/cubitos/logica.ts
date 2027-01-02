import { aplica, GIROS, type V3 } from '../../geo/entero.ts';
export type Celda = V3;
export const clave = (c: Celda) => c.join();

export const aEscala = (f: Celda[], k: number): Celda[] => {
  const r = Array.from({ length: k }, (_, i) => i);
  return f.flatMap(([x, y, z]) => r.flatMap((a) => r.flatMap((b) => r.map((c) => [k * x + a, k * y + b, k * z + c] as Celda))));
};
/** Estira la figura por separado a lo largo (x), a lo alto (y) y al fondo (z). */
export const estira = (f: Celda[], [a, b, c]: V3): Celda[] => { const r = (n: number) => Array.from({ length: n }, (_, i) => i); return f.flatMap(([x, y, z]) => r(a).flatMap((i) => r(b).flatMap((j) => r(c).map((k) => [a * x + i, b * y + j, c * z + k] as Celda)))); };
const enOrigen = (c: Celda[]) => { const m = [0, 1, 2].map((i) => Math.min(...c.map((p) => p[i]!))); return c.map((p) => p.map((x, i) => x - m[i]!).join()).sort().join(';'); };
/** ¿Es la misma figura, aunque esté corrida o girada? El reflejo no cuenta. */
export function mismaForma(a: Celda[], b: Celda[]) {
  if (a.length !== b.length || !a.length) return false;
  const k = enOrigen(a);
  return GIROS.some((g) => enOrigen(b.map((c) => aplica(g, c))) === k);
}
export const superficie = (f: Celda[]) => {
  const s = new Set(f.map(clave));
  return f.reduce((t, [x, y, z]) => t + [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].filter(([a, b, c]) => !s.has(clave([x + a!, y + b!, z + c!]))).length, 0);
};
/** Medidas de la caja que envuelve la figura. */
export const medidas = (f: Celda[]) => [0, 1, 2].map((i) => (f.length ? Math.max(...f.map((c) => c[i]!)) - Math.min(...f.map((c) => c[i]!)) + 1 : 0));

/** Sombras en la pared del fondo (x,y), en la pared lateral (z,y) y en el piso (x,z). */
export function sombras(f: Celda[]) {
  const s = [new Set<string>(), new Set<string>(), new Set<string>()] as const;
  for (const [x, y, z] of f) { s[0].add(`${x},${y}`); s[1].add(`${z},${y}`); s[2].add(`${x},${z}`); }
  return s;
}
export const igualesSombras = (a: Celda[], b: Celda[]) => { const p = sombras(a), q = sombras(b); return p.every((s, i) => s.size === q[i]!.size && [...s].every((k) => q[i]!.has(k))); };

/** El sólido más grande con las mismas sombras: todas las casillas que caben en las tres. */
export function lleno(f: Celda[], n: number): Celda[] { const [a, b, c] = sombras(f), s: Celda[] = []; for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) if (a.has(`${x},${y}`) && b.has(`${z},${y}`) && c.has(`${x},${z}`)) s.push([x, y, z]); return s; }
/** El menor número de cubitos que da esas tres sombras, y cuántas construcciones lo logran. */
export function minimo(f: Celda[], n = 3): { cubitos: number; formas: Celda[][]; permitidos: number } {
  const meta = sombras(f), libres: Celda[] = [];
  for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) if (meta[0].has(`${x},${y}`) && meta[1].has(`${z},${y}`) && meta[2].has(`${x},${z}`)) libres.push([x, y, z]);
  for (let q = Math.max(...meta.map((s) => s.size)); q <= libres.length; q++) {
    const formas: Celda[][] = [];
    const rec = (d: number, e: Celda[]) => { if (e.length === q) { if (igualesSombras(e, f)) formas.push(e); return; } for (let i = d; i <= libres.length - (q - e.length); i++) rec(i + 1, [...e, libres[i]!]); };
    rec(0, []);
    if (formas.length) return { cubitos: q, formas, permitidos: libres.length };
  }
  throw new Error('siluetas imposibles');
}

/** Sin `meta`, la copia va al doble en las tres medidas. */
export interface Escultura { nombre: string; figura: Celda[]; meta?: Celda[]; pide?: string; idea?: string; novedad?: string }
export const metaDe = (e: Escultura) => e.meta ?? aEscala(e.figura, 2);
const BASE: Celda[] = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]], GRADAS: Celda[] = [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 1, 0], [1, 0, 1]];
export const ESCULTURAS: Escultura[] = [
  { nombre: 'La ele', figura: [[0, 0, 0], [1, 0, 0], [0, 1, 0]] },
  { nombre: 'La esquina', figura: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]] },
  { nombre: 'La escalera', figura: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [1, 1, 1]] },
  { nombre: 'La torre torcida', figura: [[0, 0, 0], [0, 1, 0], [0, 2, 0], [1, 0, 0]] },
  { nombre: 'Solo más alta', figura: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [2, 1, 0], [2, 0, 1]], meta: estira([[0, 0, 0], [1, 0, 0], [2, 0, 0], [2, 1, 0], [2, 0, 1]], [1, 2, 1]), pide: 'Haz la escultura con el doble de alto, pero con el mismo largo y el mismo fondo. ¿Cuántos cubitos pides?', idea: 'Solo cambió una medida, así que el volumen apenas se duplicó: 5 cubitos pasaron a 10. Cada medida que duplicas multiplica por 2.', novedad: 'Ahora solo crece el alto. El largo y el fondo se quedan iguales.' },
  { nombre: 'Más larga y más honda', figura: BASE, meta: estira(BASE, [2, 1, 2]), pide: 'Haz la escultura con el doble de largo y de fondo, y el mismo alto. ¿Cuántos cubitos pides?', idea: 'Dos medidas al doble multiplican por 2 × 2: 4 cubitos pasaron a 16. Es lo que le pasa al área de un plano cuando duplicas su escala.', novedad: 'Crecen dos medidas: el largo y el fondo. El alto se queda igual.' },
  { nombre: 'Crece y se encoge', figura: estira(GRADAS, [1, 2, 1]), meta: estira(GRADAS, [2, 1, 1]), pide: 'Haz la escultura con el doble de largo, la mitad de alto y el mismo fondo. ¿Cuántos cubitos pides?', idea: 'Duplicar una medida y partir otra por la mitad se compensa: 2 × ½ = 1. La forma es otra, pero el volumen sigue en 10 cubitos.', novedad: 'El largo crece al doble y el alto baja a la mitad. Piensa qué le pasa a la cantidad de cubitos.' },
];
/** Una construcción de ejemplo por versión; el juego solo muestra sus sombras. */
/** `cubitos` es la cantidad exacta que se entrega. Con `lleno` hay que usarlos todos; si no, es el mínimo que alcanza. */
export interface Silueta { nombre: string; ejemplo: Celda[]; n?: number; lleno?: boolean; formas?: number; novedad?: string }
export const SILUETAS: Silueta[] = [
  { nombre: 'Seis cubitos', ejemplo: [[1, 2, 1], [0, 1, 1], [2, 0, 2], [1, 1, 2], [2, 2, 1], [0, 2, 2]] },
  { nombre: 'Siete cubitos', ejemplo: [[0, 0, 0], [1, 1, 2], [2, 1, 0], [1, 0, 1], [2, 0, 2], [0, 1, 1], [2, 2, 1]] },
  { nombre: 'Ocho cubitos', ejemplo: [[2, 0, 2], [2, 1, 0], [0, 2, 0], [0, 1, 1], [1, 0, 0], [2, 2, 1], [1, 1, 2], [1, 2, 2]] },
  { nombre: 'Tres cuadros llenos', ejemplo: [0, 1, 2].flatMap((x) => [0, 1, 2].map((z) => [x, (x + z) % 3, z] as Celda)) },
  { nombre: 'Tres letras: L, U y C', ejemplo: [[0, 0, 1], [0, 1, 0], [0, 1, 2], [0, 2, 0], [0, 2, 2], [1, 0, 0], [1, 0, 2], [2, 0, 0], [2, 0, 2]], novedad: 'De frente se ve una L, de lado una U y desde arriba una C. Es un solo sólido.' },
  { nombre: 'El más lleno', lleno: true, ejemplo: lleno([[0, 0, 1], [0, 1, 0], [0, 2, 0], [0, 2, 2], [1, 0, 0], [1, 0, 2], [2, 0, 2], [2, 1, 0], [2, 2, 1]], 3), novedad: 'Ahora hay que usar todos los cubitos. Busca cada casilla que cabe en las tres siluetas.' },
  { nombre: 'Cuatro pisos: C, S y P', n: 4, formas: 1, ejemplo: [[0, 0, 2], [0, 1, 2], [0, 1, 3], [0, 2, 0], [0, 2, 1], [0, 3, 3], [1, 0, 0], [1, 3, 2], [2, 0, 0], [2, 3, 2], [3, 0, 1], [3, 3, 1]], novedad: 'La cuadrícula crece a 4 × 4 × 4. Las sombras son una C, una S y una P.' },
];
