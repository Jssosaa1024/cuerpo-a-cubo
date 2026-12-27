/** Lámpara a ras de piso, pared a `D`. Una figura de altura h a distancia d proyecta una sombra de h·D/d. */
/** Más cerca de la lámpara que esto no se puede poner nada. */
export const CERCA = 2;
export interface Teatro { nombre: string; D: number; figuras: number[]; siluetas: number[] }
export const TEATROS: Teatro[] = [
  { nombre: 'Pared a 12, uno', D: 12, figuras: [2, 5, 1, 3], siluetas: [9, 10, 12] },
  { nombre: 'Pared a 12, dos', D: 12, figuras: [5, 1, 6, 2], siluetas: [8, 9, 10] },
  { nombre: 'Pared a 12, tres', D: 12, figuras: [3, 5, 1, 4], siluetas: [9, 4, 8] },
  { nombre: 'Pared a 15, uno', D: 15, figuras: [4, 1, 6, 3], siluetas: [6, 10, 9] },
  { nombre: 'Pared a 15, dos', D: 15, figuras: [6, 1, 4, 5], siluetas: [12, 5, 9] },
  { nombre: 'Pared a 15, tres', D: 15, figuras: [2, 6, 4, 1], siluetas: [10, 9, 12] },
];
export interface Lugar { carril: number; d: number }
export const sombra = (h: number, d: number, D: number) => (h * D) / d;
/** Exacto con enteros: h·D = H·d. */
export const calza = (h: number, d: number, H: number, D: number) => h * D === H * d;
/** Todas las maneras de llenar los tres carriles: [figura, distancia] por carril. */
export function soluciones(t: Teatro): [number, number][][] {
  const s: [number, number][][] = [];
  const busca = (el: [number, number][]) => {
    const H = t.siluetas[el.length]; if (H === undefined) { s.push(el); return; }
    t.figuras.forEach((h, i) => { if (el.some((e) => e[0] === i)) return; for (let d = CERCA; d < t.D; d++) if (calza(h, d, H, t.D)) busca([...el, [i, d]]); });
  };
  busca([]); return s;
}
