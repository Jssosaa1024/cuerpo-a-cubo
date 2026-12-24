import type { EnsambleEstado } from '../retos/ensamble/logica.ts';
import type { NivelEnsamble } from '../retos/ensamble/niveles.ts';
import type { TipoPieza } from '../retos/ensamble/piezas.ts';
import { resuelve } from '../retos/ensamble/solucionador.ts';

/** Una pieza que sobra, respetando en lo posible el camino que lleva el jugador. */
export function piezaQueSobra(e: EnsambleEstado, n: NivelEnsamble, retiradas: Set<number>): number | null {
  const quedan = e.piezas.filter((p) => !retiradas.has(p.id));
  const puestas = quedan.filter((p) => p.puesta).map((p) => p.tipo);
  const comunes = (sol: TipoPieza[]) => {
    const s = [...sol];
    return puestas.filter((t) => { const i = s.indexOf(t); if (i < 0) return false; s.splice(i, 1); return true; }).length;
  };
  const sols = resuelve(quedan.map((p) => p.tipo), n.objetivo).map((c) => c.map((x) => x.tipo));
  const mejor = sols.sort((a, b) => comunes(b) - comunes(a))[0];
  if (!mejor) return null;
  const falta = [...mejor];
  const sobran = [...quedan].sort((a, b) => Number(b.puesta) - Number(a.puesta)).filter((p) => {
    const i = falta.indexOf(p.tipo); if (i < 0) return true; falta.splice(i, 1); return false;
  });
  return (sobran.find((p) => !p.puesta) ?? sobran[0])?.id ?? null;
}
