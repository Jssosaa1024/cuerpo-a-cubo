import { ordenes } from '../../juego/combina.ts';
/** Los ejes van en orden. `muerde`: su rueda engrana con la del eje anterior, y entre los dos centros caben `caben` dientes de radio. `correa`: gira igual que el anterior. */
export type Union = { muerde: number } | 'correa';
export interface Tren { nombre: string; uniones: Union[]; ruedas: number[]; motor: number; aguja: number; idea: string }
export const ejes = (t: Tren) => t.uniones.length + 1;
/** Qué pasa entre el eje i y el i+1: 0 engranan, negativo no se alcanzan a tocar, positivo chocan. */
export const encaje = (t: Tren, r: (number | null)[], i: number) => { const u = t.uniones[i]!; return u === 'correa' || r[i] == null || r[i + 1] == null ? 0 : r[i]! + r[i + 1]! - u.muerde; };
export const engrana = (t: Tren, r: (number | null)[]) => r.every((x) => x != null) && t.uniones.every((_, i) => encaje(t, r, i) === 0);
/** Vueltas de la aguja por cada vuelta del motor, como fracción. */
export const razon = (t: Tren, r: number[]) => t.uniones.reduce(([n, d], u, i) => (u === 'correa' ? [n, d] : [n * r[i]!, d * r[i + 1]!]) as [number, number], [1, 1] as [number, number]);
export const llega = (t: Tren, r: number[]) => { const [n, d] = razon(t, r); return n * t.motor === d * t.aguja; };
export const montajes = (t: Tren) => [...ordenes(t.ruedas.map((_, i) => i), ejes(t))].map((o) => o.map((i) => t.ruedas[i]!));
export const soluciones = (t: Tren) => [...new Set(montajes(t).filter((r) => engrana(t, r) && llega(t, r)).map(String))].map((s) => s.split(',').map(Number));
const LEY = 'Cuando dos ruedas engranan pasan los mismos dientes: la grande da menos vueltas.';
export const TRENES: Tren[] = [
  { nombre: 'Dos ruedas', uniones: [{ muerde: 32 }], ruedas: [8, 12, 16, 20, 24, 28], motor: 1, aguja: 3, idea: `${LEY} 24 dientes mueven a 8, y 24 ÷ 8 = 3 vueltas.` },
  { nombre: 'La rueda del medio', uniones: [{ muerde: 40 }, { muerde: 32 }], ruedas: [8, 12, 16, 20, 24, 28, 32], motor: 1, aguja: 2, idea: `${LEY} La rueda del medio se cancela: 16/24 × 24/8 = 16/8. Solo cambia el sentido del giro.` },
  { nombre: 'Dos pasos', uniones: [{ muerde: 36 }, 'correa', { muerde: 40 }], ruedas: [8, 12, 16, 20, 24, 28, 32], motor: 1, aguja: 5, idea: `${LEY} Los pasos se multiplican, no se suman: 20/16 × 32/8 = 5.` },
  { nombre: 'Dos vueltas y media', uniones: [{ muerde: 32 }, 'correa', { muerde: 40 }], ruedas: [8, 12, 16, 20, 24, 28, 32], motor: 2, aguja: 5, idea: `${LEY} Los pasos se multiplican: 20/12 × 24/16 = 5/2.` },
  { nombre: 'Sube y baja', uniones: [{ muerde: 36 }, 'correa', { muerde: 40 }], ruedas: [8, 8, 12, 16, 20, 24, 24, 32], motor: 3, aguja: 4, idea: `${LEY} El primer paso duplica y el segundo reduce a dos tercios: 2 × 2/3 = 4/3.` },
];
