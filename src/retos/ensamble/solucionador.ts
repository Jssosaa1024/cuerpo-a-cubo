import { dentro, GIROS, seCruzan, volumen6, type Poliedro } from '../../geo/entero.ts';
import { girada, indiceDeGiro, type Colocacion } from './logica.ts';
import { VOLUMEN, type TipoPieza } from './piezas.ts';

/** Todas las formas de llenar el objetivo, sin repetir por copias idénticas de una pieza. */
export function resuelve(bandeja: TipoPieza[], objetivo: Poliedro): Colocacion[] {
  const cuantas = new Map<TipoPieza, number>();
  for (const t of bandeja) cuantas.set(t, (cuantas.get(t) ?? 0) + 1);
  const poses: { tipo: TipoPieza; giro: number; cuerpo: Poliedro }[] = [];
  for (const tipo of cuantas.keys()) {
    const vistas = new Set<string>();
    for (const g of GIROS) {
      const cuerpo = girada(tipo, g);
      const k = cuerpo.vertices.map(String).sort().join(';');
      if (vistas.has(k) || !dentro(cuerpo, objetivo)) continue;
      vistas.add(k);
      poses.push({ tipo, giro: indiceDeGiro(g), cuerpo });
    }
  }
  const n = poses.length;
  const libre = poses.map((a) => poses.map((b) => !seCruzan(a.cuerpo, b.cuerpo)));
  const meta = volumen6(objetivo);
  const salida: Colocacion[] = [];
  const busca = (desde: number, falta: number, elegidas: number[]) => {
    if (falta === 0) { salida.push(elegidas.map((i) => ({ tipo: poses[i]!.tipo, giro: poses[i]!.giro }))); return; }
    for (let i = desde; i < n; i++) {
      const p = poses[i]!;
      const quedan = cuantas.get(p.tipo)!;
      if (!quedan || VOLUMEN[p.tipo] > falta || elegidas.some((e) => !libre[e]![i])) continue;
      cuantas.set(p.tipo, quedan - 1);
      busca(i + 1, falta - VOLUMEN[p.tipo], [...elegidas, i]);
      cuantas.set(p.tipo, quedan);
    }
  };
  busca(0, meta, []);
  return salida;
}
