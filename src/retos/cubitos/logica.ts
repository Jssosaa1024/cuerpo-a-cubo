import { aplica, GIROS, type V3 } from '../../geo/entero.ts';
export type Celda = V3;
export const clave = (c: Celda) => c.join();

export const aEscala = (f: Celda[], k: number): Celda[] => {
  const r = Array.from({ length: k }, (_, i) => i);
  return f.flatMap(([x, y, z]) => r.flatMap((a) => r.flatMap((b) => r.map((c) => [k * x + a, k * y + b, k * z + c] as Celda))));
};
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

export const ESCULTURAS: { nombre: string; figura: Celda[] }[] = [
  { nombre: 'La ele', figura: [[0, 0, 0], [1, 0, 0], [0, 1, 0]] },
  { nombre: 'La esquina', figura: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]] },
  { nombre: 'La escalera', figura: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [1, 1, 1]] },
  { nombre: 'La torre torcida', figura: [[0, 0, 0], [0, 1, 0], [0, 2, 0], [1, 0, 0]] },
];
/** Una construcción de ejemplo por versión; el juego solo muestra sus sombras. */
export const SILUETAS: { nombre: string; ejemplo: Celda[] }[] = [
  { nombre: 'Seis cubitos', ejemplo: [[1, 2, 1], [0, 1, 1], [2, 0, 2], [1, 1, 2], [2, 2, 1], [0, 2, 2]] },
  { nombre: 'Siete cubitos', ejemplo: [[0, 0, 0], [1, 1, 2], [2, 1, 0], [1, 0, 1], [2, 0, 2], [0, 1, 1], [2, 2, 1]] },
  { nombre: 'Ocho cubitos', ejemplo: [[2, 0, 2], [2, 1, 0], [0, 2, 0], [0, 1, 1], [1, 0, 0], [2, 2, 1], [1, 1, 2], [1, 2, 2]] },
  { nombre: 'Tres cuadros llenos', ejemplo: [0, 1, 2].flatMap((x) => [0, 1, 2].map((z) => [x, (x + z) % 3, z] as Celda)) },
];
