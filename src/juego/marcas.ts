/** Tu mejor intento de cada prueba, guardado en este dispositivo. Se repite como rival. */
export interface Marca { ms: number; hitos: { ms: number; fraccion: number }[] }
const clave = (id: string) => `cuerpo-a-cubo:marca:${id}`;
export function leeMarca(id: string): Marca | null {
  try { return JSON.parse(localStorage.getItem(clave(id)) ?? 'null') as Marca | null; } catch { return null; }
}
export function guardaMarca(id: string, m: Marca): boolean {
  const previa = leeMarca(id);
  if (previa && previa.ms <= m.ms) return false;
  try { localStorage.setItem(clave(id), JSON.stringify(m)); } catch { /* modo privado: se juega sin marca */ }
  return true;
}
export const fraccionEn = (m: Marca, ms: number) => {
  let f = 0;
  for (const h of m.hitos) if (h.ms <= ms) f = h.fraccion;
  return ms >= m.ms ? 1 : f;
};
