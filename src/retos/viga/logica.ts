/** Un cuarto de `cuarto` = [largo, fondo, alto] y vigas sueltas. La diagonal va de una esquina del piso a la opuesta del techo. */
export interface Obra { nombre: string; cuarto: [number, number, number]; vigas: number[]; /** Cuadrados de los largos, cuando hay vigas que miden una raíz. Reemplaza a `vigas`. */ c2?: number[]; /** También se puede sacar un cateto: restar cuadrados. */ resta?: boolean; idea: string }
export const cuadrados = (o: Obra) => o.c2 ?? o.vigas.map((v) => v * v);
export const cuadrado = (o: Obra) => o.cuarto.reduce((s, x) => s + x * x, 0);
/** Cada viga entra sumando, restando o no entra. Si la cuenta da la diagonal, se puede armar: primero se une y al final se restan los catetos. */
export interface Receta { mas: number[]; menos: number[] }
export function soluciones(o: Obra): Receta[] {
  const q = cuadrados(o), s: Receta[] = [], T = cuadrado(o);
  const ve = (i: number, a: number, mas: number[], menos: number[]) => {
    if (i === q.length) { if (a === T && mas.length) s.push({ mas, menos }); return; }
    ve(i + 1, a, mas, menos); ve(i + 1, a + q[i]!, [...mas, i], menos); if (o.resta) ve(i + 1, a - q[i]!, mas, [...menos, i]);
  };
  ve(0, 0, [], []); return s;
}
const LEY = 'En un ángulo recto se suman los cuadrados, no los largos.';
export const OBRAS: Obra[] = [
  { nombre: 'Cuarto de 4 × 3 × 3', cuarto: [4, 3, 3], vigas: [1, 2, 3, 4, 5], idea: `${LEY} La diagonal cumple 4² + 3² + 3² = 34, y 34 también es 5² + 3².` },
  { nombre: 'Cuarto de 4 × 2 × 4', cuarto: [4, 2, 4], vigas: [1, 1, 2, 3, 4, 5], idea: `${LEY} 4² + 2² + 4² = 36, y 36 = 5² + 3² + 1² + 1². La diagonal mide 6 exactos.` },
  { nombre: 'Cuarto de 5 × 2 × 5', cuarto: [5, 2, 5], vigas: [1, 2, 3, 3, 5, 6], idea: `${LEY} 5² + 2² + 5² = 54, y 54 = 6² + 3² + 3².` },
  { nombre: 'Cuarto de 6 × 3 × 2', cuarto: [6, 3, 2], vigas: [1, 2, 2, 3, 4, 5], idea: `${LEY} 6² + 3² + 2² = 49, y 49 = 5² + 4² + 2² + 2². La diagonal mide 7 exactos.` },
  { nombre: 'Cuarto de 6 × 4 × 3', cuarto: [6, 4, 3], vigas: [1, 2, 4, 4, 4, 5], idea: `${LEY} 6² + 4² + 3² = 61, y 61 = 5² + 4² + 4² + 2².` },
  { nombre: 'Vigas con raíz', cuarto: [4, 3, 2], vigas: [], c2: [3, 4, 5, 6, 10, 13], idea: `${LEY} El cuadrado de √6 es 6: la diagonal cumple 4² + 3² + 2² = 29, y 29 = 6 + 10 + 13.` },
  { nombre: 'Sobra un cateto', cuarto: [5, 4, 1], vigas: [1, 3, 4, 7, 8], resta: true, idea: 'Si conoces la hipotenusa y un cateto, el otro sale restando cuadrados: 5² + 4² + 1² = 42, y 42 = 7² + 3² − 4².' },
  { nombre: 'Sumar y restar', cuarto: [6, 4, 2], vigas: [], c2: [2, 7, 8, 9, 25, 36], resta: true, idea: 'La diagonal cumple 6² + 4² + 2² = 56, y 56 = 36 + 25 + 2 − 7. Da igual el orden en que unas o restes: los cuadrados son los mismos.' },
];
