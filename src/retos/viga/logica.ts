import { partes } from '../../juego/combina.ts';
/** Un cuarto de `cuarto` = [largo, fondo, alto] y vigas sueltas. La diagonal va de una esquina del piso a la opuesta del techo. */
export interface Obra { nombre: string; cuarto: [number, number, number]; vigas: number[]; idea: string }
export const cuadrado = (o: Obra) => o.cuarto.reduce((s, x) => s + x * x, 0);
/** Juegos de vigas cuyos cuadrados suman el de la diagonal: unidas de a dos en ángulo recto, dan justo. */
export const soluciones = (o: Obra) => partes(o.vigas.length).filter((p) => p.reduce((s, i) => s + o.vigas[i]! ** 2, 0) === cuadrado(o));
const LEY = 'En un ángulo recto se suman los cuadrados, no los largos.';
export const OBRAS: Obra[] = [
  { nombre: 'Cuarto de 4 × 3 × 3', cuarto: [4, 3, 3], vigas: [1, 2, 3, 4, 5], idea: `${LEY} La diagonal cumple 4² + 3² + 3² = 34, y 34 también es 5² + 3².` },
  { nombre: 'Cuarto de 4 × 2 × 4', cuarto: [4, 2, 4], vigas: [1, 1, 2, 3, 4, 5], idea: `${LEY} 4² + 2² + 4² = 36, y 36 = 5² + 3² + 1² + 1². La diagonal mide 6 exactos.` },
  { nombre: 'Cuarto de 5 × 2 × 5', cuarto: [5, 2, 5], vigas: [1, 2, 3, 3, 5, 6], idea: `${LEY} 5² + 2² + 5² = 54, y 54 = 6² + 3² + 3².` },
  { nombre: 'Cuarto de 6 × 3 × 2', cuarto: [6, 3, 2], vigas: [1, 2, 2, 3, 4, 5], idea: `${LEY} 6² + 3² + 2² = 49, y 49 = 5² + 4² + 2² + 2². La diagonal mide 7 exactos.` },
  { nombre: 'Cuarto de 6 × 4 × 3', cuarto: [6, 4, 3], vigas: [1, 2, 4, 4, 4, 5], idea: `${LEY} 6² + 4² + 3² = 61, y 61 = 5² + 4² + 4² + 2².` },
];
