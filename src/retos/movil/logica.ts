import { ordenes } from '../../juego/combina.ts';
/** Una barra cuelga de su centro. Cada rama sale a `pos` pasos (negativo: a la izquierda) y lleva un gancho (su número) u otra barra. */
export interface Barra { ramas: { pos: number; de: number | Barra }[]; baja?: number }
export interface Movil { nombre: string; arbol: Barra; pesas: number[]; idea: string }
export type Cargas = (number | null)[];
export const barras = (b: Barra): Barra[] => [b, ...b.ramas.flatMap((r) => (typeof r.de === 'number' ? [] : barras(r.de)))];
export const ganchos = (b: Barra): number[] => b.ramas.flatMap((r) => (typeof r.de === 'number' ? [r.de] : ganchos(r.de)));
export const peso = (r: number | Barra, c: Cargas): number => (typeof r === 'number' ? c[r] ?? 0 : r.ramas.reduce((s, x) => s + peso(x.de, c), 0));
/** Positivo: pesa más el lado derecho. */
export const momento = (b: Barra, c: Cargas) => b.ramas.reduce((s, r) => s + r.pos * peso(r.de, c), 0);
export const cargada = (b: Barra, c: Cargas) => ganchos(b).every((g) => c[g] != null);
export const quieto = (m: Movil, c: Cargas) => cargada(m.arbol, c) && barras(m.arbol).every((b) => momento(b, c) === 0);
export const soluciones = (m: Movil) => [...ordenes(m.pesas, ganchos(m.arbol).length)].filter((c) => quieto(m, c));

const par = (i: number, a: number | Barra, d: number, b: number | Barra, baja?: number): Barra => ({ ramas: [{ pos: -i, de: a }, { pos: d, de: b }], baja });
const LEY = 'Una barra queda derecha cuando peso × distancia da lo mismo a cada lado.';
export const MOVILES: Movil[] = [
  { nombre: 'Dos barras', arbol: par(2, 0, 3, par(1, 1, 3, 2)), pesas: [1, 2, 3, 4, 5, 6], idea: `${LEY} Arriba, 6 × 2 = (3 + 1) × 3. Abajo, 3 × 1 = 1 × 3.` },
  { nombre: 'Tres barras', arbol: par(3, par(1, 0, 2, 1), 2, par(2, 2, 1, 3, 2.1)), pesas: [1, 2, 3, 4, 5, 6], idea: `${LEY} Arriba, (4 + 2) × 3 = (3 + 6) × 2: la barra de abajo cuenta entera, como si fuera una sola pesa.` },
  { nombre: 'Otras distancias', arbol: par(3, par(1, 0, 3, 1), 2, par(1, 2, 2, 3, 2.1)), pesas: [1, 2, 3, 4, 5, 6], idea: `${LEY} Arriba, (3 + 1) × 3 = (4 + 2) × 2. Menos peso y más distancia equilibran a más peso y menos distancia.` },
  { nombre: 'Un gancho en la mitad', arbol: { ramas: [{ pos: -3, de: 0 }, { pos: -1, de: 1 }, { pos: 2, de: par(3, 2, 1, 3) }] }, pesas: [1, 2, 3, 4, 5, 6], idea: `${LEY} Aquí un lado tiene dos pesas y se suman sus productos: 5 × 3 + 1 × 1 = (2 + 6) × 2.` },
  { nombre: 'La cadena', arbol: par(2, 0, 1, par(1, 1, 2, par(3, 2, 1, 3))), pesas: [1, 2, 3, 4, 5, 6, 7, 8], idea: `${LEY} Se resuelve de abajo hacia arriba: 1 y 3 pesan 4, 8 equilibra 4 × 2, y 6 equilibra los 12 de la derecha.` },
];
