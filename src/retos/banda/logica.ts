import { ordenes } from '../../juego/combina.ts';
/** Una máquina le hace una sola cosa al número que entra. */
export type Maquina = { op: '+' | '−' | '×' | '÷'; n: number } | { op: '²' };
export interface Banda { nombre: string; /** Máquinas de la bandeja. */ maquinas: Maquina[]; /** Cuántas pone el jugador. */ puestos: number; /** Máquinas ya instaladas al comienzo de la banda. */ fijas?: Maquina[]; /** [lo que entra, lo que debe salir]. */ casos: [number, number][]; idea: string }
export const nombre = (m: Maquina) => (m.op === '²' ? 'x²' : `${m.op} ${m.n < 0 ? `(−${-m.n})` : m.n}`);
export const aplica = (m: Maquina, x: number) => (m.op === '²' ? x * x : m.op === '+' ? x + m.n : m.op === '−' ? x - m.n : m.op === '×' ? x * m.n : x / m.n);
/** Lo que va saliendo de cada máquina, empezando por lo que entra. */
export const pasos = (l: Maquina[], x: number) => l.reduce<number[]>((s, m) => [...s, aplica(m, s.at(-1)!)], [x]);
export const sale = (l: Maquina[], x: number) => pasos(l, x).at(-1)!;
export const da = (a: number, b: number) => Math.abs(a - b) < 1e-9;
export const sirve = (b: Banda, l: Maquina[]) => b.casos.every(([x, y]) => da(sale([...(b.fijas ?? []), ...l], x), y));
export const soluciones = (b: Banda) => [...new Map([...ordenes(b.maquinas, b.puestos)].filter((l) => sirve(b, l)).map((l) => [l.map(nombre).join(), l])).values()];
export const cuantas = (b: Banda) => new Set([...ordenes(b.maquinas, b.puestos)].map((l) => l.map(nombre).join())).size;
const M = (t: string): Maquina[] => t.split(' ').map((s) => (s === '²' ? { op: '²' } : { op: s[0]!.replace('-', '−') as '+', n: Number(s.slice(1)) }));
export const BANDAS: Banda[] = [
  { nombre: 'Un bloque', maquinas: M('+3 ×2 -4 ×3'), puestos: 4, casos: [[5, 21]], idea: 'Las mismas cuatro máquinas dan 14 resultados distintos según el orden. Aquí: 5 × 2 = 10, − 4 = 6, × 3 = 18, + 3 = 21.' },
  { nombre: 'Dos bloques', maquinas: M('+1 +5 ×2 ×3 -3 -4'), puestos: 4, casos: [[2, 34], [5, 52]], idea: 'Entre 2 y 5 hay 3, y a la salida hay 18: la banda multiplica las diferencias por 6, así que lleva × 2 y × 3. Las demás máquinas solo corren el resultado.' },
  { nombre: 'Banda de regreso', fijas: M('×3 +6 ×2'), maquinas: M('-6 ÷2 +5 ÷3 -5 +6 ÷4'), puestos: 3, casos: [[4, 4], [7, 7]], idea: 'Para deshacer, se empieza por lo último que se hizo: ÷ 2, − 6, ÷ 3. Como los zapatos: te los pones de últimos y te los quitas de primeros. Eso es una función inversa.' },
  { nombre: 'Al cuadrado', maquinas: M('² +1 -2 ×2 +3 -5'), puestos: 4, casos: [[1, 12], [2, 4], [3, 4]], idea: 'Entran 2 y 3, y salen iguales: justo antes del cuadrado valían −1 y 1. Así funciona una parábola: (2x − 5)² + 3.' },
  { nombre: 'Con negativos', maquinas: M('² ×-1 +4 -3 ×2 ÷2 -1'), puestos: 5, casos: [[-2, -42], [0, -10], [4, 6]], idea: 'Cambiar el signo después del cuadrado voltea la parábola; antes del cuadrado no haría nada, porque (−x)² = x². La banda es 2(4 − (x − 3)²).' },
];
