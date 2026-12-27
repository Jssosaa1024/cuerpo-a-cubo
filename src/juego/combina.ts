/** Todas las maneras de tomar `k` elementos en orden. */
export function* ordenes<T>(l: readonly T[], k = l.length): Generator<T[]> {
  if (!k) { yield []; return; }
  for (let i = 0; i < l.length; i++) for (const r of ordenes([...l.slice(0, i), ...l.slice(i + 1)], k - 1)) yield [l[i]!, ...r];
}
/** Subconjuntos no vacíos, como listas de índices. */
export const partes = (n: number) => Array.from({ length: 2 ** n - 1 }, (_, m) => Array.from({ length: n }, (_, i) => i).filter((i) => (m + 1) & (1 << i)));
