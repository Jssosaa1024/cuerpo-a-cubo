/** Un tramo avanza `t[0]` y sube `t[1]` (o baja, si es negativo). */
export type Tramo = readonly [number, number];
export interface Ruta { nombre: string; tramos: Tramo[]; /** Avance y subida de la plataforma. */ meta: Tramo; /** Puntos por donde tiene que pasar la bola. */ aros?: Tramo[]; /** Hay que usar justo esta cantidad de tramos. */ justos?: number; idea: string }
/** Puntos donde se unen los tramos, desde la salida. */
export const uniones = (l: Tramo[]) => l.reduce<[number, number][]>((p, t) => [...p, [p.at(-1)![0] + t[0], p.at(-1)![1] + t[1]]], [[0, 0]]);
/** ¿El punto está sobre la rampa? */
export const pasa = (l: Tramo[], [x, y]: Tramo) => { const u = uniones(l); return l.some((t, i) => { const [a, b] = u[i]!; return x >= a && x <= a + t[0] && (x - a) * t[1] === (y - b) * t[0]; }); };
export const seHunde = (l: Tramo[]) => uniones(l).some((p) => p[1] < 0);
export const final = (l: Tramo[]) => uniones(l).at(-1)!;
export const llega = (r: Ruta, l: Tramo[]) => { const [x, y] = final(l); return x === r.meta[0] && y === r.meta[1] && !seHunde(l) && (r.aros ?? []).every((a) => pasa(l, a)) && (r.justos === undefined || l.length === r.justos); };
/** Recorre todas las rampas distintas que no se pasan de la plataforma. */
export function rampas(r: Ruta) {
  const tipos = [...new Set(r.tramos.map(String))], hay = tipos.map((k) => r.tramos.filter((t) => String(t) === k).length), T = tipos.map((k) => k.split(',').map(Number) as unknown as Tramo), buenas: Tramo[][] = []; let todas = 0;
  const ve = (l: Tramo[], x: number) => { if (l.length) { todas++; if (llega(r, l)) buenas.push(l); } T.forEach((t, i) => { if (!hay[i] || x + t[0] > r.meta[0]) return; hay[i]!--; ve([...l, t], x + t[0]); hay[i]!++; }); };
  ve([], 0); return { buenas, todas };
}
const veces = (n: number, t: Tramo) => Array<Tramo>(n).fill(t);
export const RUTAS: Ruta[] = [
  { nombre: 'Suave y parada', tramos: [...veces(4, [4, 1]), ...veces(4, [2, 1])], meta: [16, 5], idea: 'Son dos ecuaciones a la vez: 4s + 2p = 16 de avance y s + p = 5 de subida. Solo cumplen 3 suaves y 2 parados.' },
  { nombre: 'También hay bajadas', tramos: [...veces(3, [3, 2]), ...veces(3, [2, -1]), ...veces(2, [4, 1])], meta: [13, 4], idea: 'Bajar es subir una cantidad negativa: 3 × 2 + 2 × (−1) = 4. El avance sí se suma siempre: 3 × 3 + 2 × 2 = 13.' },
  { nombre: 'Por el aro', tramos: [...veces(3, [2, 2]), ...veces(3, [3, 1]), ...veces(2, [3, -1])], meta: [12, 6], aros: [[7, 3]], idea: 'El orden no cambia dónde termina la rampa, porque las sumas son las mismas. Pero sí cambia por dónde pasa: por eso el aro decide el orden.' },
  { nombre: 'Justo seis tramos', tramos: [...veces(3, [1, 1]), ...veces(3, [3, 1]), ...veces(2, [4, 2])], meta: [13, 7], justos: 6, idea: 'Son tres ecuaciones: el avance, la subida y la cantidad de tramos. Con 5 tramos también se llega: 2, 1 y 2. Con 6 solo sirven 3, 2 y 1.' },
  { nombre: 'Dos aros', tramos: [...veces(3, [2, 2]), ...veces(3, [3, 1]), ...veces(2, [4, -2])], meta: [16, 6], aros: [[5, 5], [10, 4]], idea: 'Cada aro parte la rampa en pedazos más cortos, y cada pedazo es un problema pequeño. El primer aro cae a mitad de un tramo: la pendiente 1 dice que a 5 de avance va en 5 de subida.' },
];
