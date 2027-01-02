/** Medidas con letras: [i, j] significa i·a + j·b. */
export type Med = readonly [number, number];
export type Trio = readonly [Med, Med, Med];
export const A: Med = [1, 0], B: Med = [0, 1], AB: Med = [1, 1], A2B: Med = [1, 2], C: Med = [1, -1];
/** Un montón de bloques iguales de la bodega. */
export interface Tipo { m: Trio; hay: number }
/** Un bloque puesto: medidas ya giradas (x, alto, z) y su esquina. */
export interface Puesto { t: number; m: Trio; p: Trio }
export interface Obra { nombre: string; /** Medidas del molde: x, alto, z. */ molde: Trio; tipos: Tipo[]; /** Bloques grises que ya están. */ fijos?: { m: Trio; p: Trio }[]; /** Con números: a y b no cambian. */ numeros?: [number, number]; idea: string }
export const vale = (m: Med, [a, b]: readonly number[]) => m[0] * a! + m[1] * b!;
export const mas = (x: Med, y: Med): Med => [x[0] + y[0], x[1] + y[1]];
export const menos = (x: Med, y: Med): Med => [x[0] - y[0], x[1] - y[1]];
/** Si algo calza para todas estas medidas, calza siempre. La primera es la que se ve en reposo. */
export const MUESTRAS = [[3.1, 1.9], [2.7, 2.3], [3.55, 1.5], [3.3, 2.2], [2.8, 1.7]];
export const muestras = (o: Obra) => (o.numeros ? [o.numeros as number[]] : MUESTRAS);
const E = 1e-6, EJES = [0, 1, 2] as const;
export const pisa = (x: { m: Trio; p: Trio }, y: { m: Trio; p: Trio }, s: readonly number[], ejes: readonly (0 | 1 | 2)[] = EJES) => ejes.every((e) => vale(x.p[e], s) < vale(y.p[e], s) + vale(y.m[e], s) - E && vale(y.p[e], s) < vale(x.p[e], s) + vale(x.m[e], s) - E);
export const volumen = (m: Trio, s: readonly number[]) => m.reduce((v, x) => v * vale(x, s), 1);
export const dentro = (o: Obra, q: { m: Trio; p: Trio }) => muestras(o).every((s) => EJES.every((e) => vale(q.p[e], s) > -E && vale(q.p[e], s) + vale(q.m[e], s) < vale(o.molde[e], s) + E));
export const todos = (o: Obra, l: Puesto[]) => [...(o.fijos ?? []), ...l];
/** Cabe en el molde y no pisa a nadie. */
export const cabe = (o: Obra, l: Puesto[], q: { m: Trio; p: Trio }) => dentro(o, q) && todos(o, l).every((r) => muestras(o).every((s) => !pisa(q, r, s)));
export const completo = (o: Obra, l: Puesto[]) => l.every((q, i) => cabe(o, l.filter((_, j) => j !== i), q)) && muestras(o).every((s) => Math.abs(todos(o, l).reduce((v, q) => v + volumen(q.m, s), 0) - volumen(o.molde, s)) < 1e-6);
/** Las maneras distintas de girar un bloque. */
export const giros = (m: Trio): Trio[] => [...new Map([[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map((o) => { const t = o.map((i) => m[i]!) as unknown as Trio; return [String(t), t] as const; })).values()];
/** Los sitios de un bloque en (x, z): apoyado en la base o encima de otro. También cabe debajo de uno que sobresale: un hueco que se ve se puede llenar. */
export function apoyos(o: Obra, l: Puesto[], t: number, m: Trio, x: Med, z: Med): Puesto[] {
  const s = muestras(o)[0]!, q = { m, p: [x, [0, 0], z] as Trio }, ys = new Map<string, Med>([['0,0', [0, 0]]]);
  for (const r of todos(o, l)) if (pisa(q, r, s, [0, 2])) { const h = mas(r.p[1], r.m[1]); ys.set(String(h), h); }
  return [...ys.values()].map((y): Puesto => ({ t, m, p: [x, y, z] })).filter((n) => cabe(o, l, n));
}
/** Todos los sitios donde puede caer: pegado a una pared del molde o al borde de otro bloque. */
export function sitios(o: Obra, l: Puesto[], t: number, m: Trio): Puesto[] {
  const lineas = (e: 0 | 2) => { const r = new Map<string, Med>(); for (const v of [[0, 0] as Med, menos(o.molde[e], m[e]), ...todos(o, l).flatMap((q) => [q.p[e], mas(q.p[e], q.m[e]), menos(q.p[e], m[e]), menos(mas(q.p[e], q.m[e]), m[e])])]) r.set(String(v), v); return [...r.values()]; };
  return lineas(0).flatMap((x) => lineas(2).flatMap((z) => apoyos(o, l, t, m, x, z)));
}
/** Arma el molde llenando siempre el primer hueco. Devuelve hasta `tope` armados, y los juegos de bloques distintos. */
export function soluciones(o: Obra, tope = 400) {
  const s = muestras(o)[0]!, hay = o.tipos.map((t) => t.hay), salida: Puesto[][] = [], juegos = new Set<string>(), V = volumen(o.molde, s);
  const cortes = (e: 0 | 1 | 2, l: Puesto[]) => [...new Map(([[0, 0]] as Med[]).concat(todos(o, l).map((q) => mas(q.p[e], q.m[e]))).map((v) => [String(v), v])).values()].filter((v) => vale(v, s) < vale(o.molde[e], s) - E).sort((x, y) => vale(x, s) - vale(y, s));
  const ve = (l: Puesto[]) => {
    if (salida.length >= tope) return;
    const falta = V - todos(o, l).reduce((v, q) => v + volumen(q.m, s), 0); if (falta < 1e-6) { if (completo(o, l)) { salida.push(l); juegos.add(o.tipos.map((_, i) => l.filter((q) => q.t === i).length).join()); } return; }
    let h: Trio | null = null; busca: for (const y of cortes(1, l)) for (const z of cortes(2, l)) for (const x of cortes(0, l)) if (!todos(o, l).some((q) => EJES.every((e) => { const c = vale([x, y, z][e]!, s); return c > vale(q.p[e], s) - E && c < vale(q.p[e], s) + vale(q.m[e], s) - E; }))) { h = [x, y, z]; break busca; }
    if (!h) return;
    o.tipos.forEach((t, i) => { if (!hay[i] || volumen(t.m, s) > falta + E) return; for (const m of giros(t.m)) { const q: Puesto = { t: i, m, p: h! }; if (!cabe(o, l, q)) continue; hay[i]!--; ve([...l, q]); hay[i]!++; } });
  };
  ve([]); return { armados: salida, juegos: [...juegos] };
}
const CUBO: Trio = [AB, AB, AB], a3: Trio = [A, A, A], a2b: Trio = [A, A, B], ab2: Trio = [A, B, B], b3: Trio = [B, B, B];
export const OBRAS: Obra[] = [
  { nombre: 'Un cubo de 3 + 2', molde: CUBO, numeros: [3, 2], tipos: [{ m: a3, hay: 2 }, { m: a2b, hay: 4 }, { m: ab2, hay: 4 }, { m: b3, hay: 2 }], idea: '5³ = 125, pero 3³ + 2³ = 35. Lo que falta son seis bloques: tres de 3 × 3 × 2 y tres de 3 × 2 × 2. Así, 27 + 54 + 36 + 8 = 125.' },
  { nombre: 'Un cubo de a + b', molde: CUBO, tipos: [{ m: a3, hay: 2 }, { m: a2b, hay: 4 }, { m: ab2, hay: 4 }, { m: b3, hay: 2 }], idea: '(a + b)³ = a³ + 3a²b + 3ab² + b³. Los tres bloques a²b son iguales, pero cada uno mira hacia un lado distinto: por eso son tres.' },
  { nombre: 'Una torre de a + 2b', molde: [AB, A2B, AB], tipos: [{ m: a3, hay: 2 }, { m: a2b, hay: 5 }, { m: ab2, hay: 6 }, { m: b3, hay: 3 }], idea: '(a + b)²(a + 2b) = a³ + 4a²b + 5ab² + 2b³. Cada bloque sale de escoger un pedazo de cada lado; son 2 × 2 × 3 = 12 bloques.' },
  { nombre: 'Cinco bloques', molde: CUBO, tipos: [{ m: a3, hay: 1 }, { m: [A, B, AB], hay: 3 }, { m: b3, hay: 1 }, { m: a2b, hay: 2 }], idea: '(a + b)³ = a³ + b³ + 3ab(a + b). Las tres tablas giran alrededor de los dos cubos, cada una en otra dirección.' },
  { nombre: 'Diferencia de cubos', molde: [A, A, A], fijos: [{ m: b3, p: [[0, 0], [0, 0], [0, 0]] }], tipos: [{ m: [A, A, C], hay: 2 }, { m: [A, B, C], hay: 2 }, { m: [B, B, C], hay: 2 }, { m: [C, C, C], hay: 1 }], idea: 'a³ − b³ = (a − b)(a² + ab + b²). Los tres bloques tienen el mismo grueso, a − b, y sus caras miden a², ab y b².' },
];
