import { convexo, dentro, GIROS, seCruzan, transforma, volumen6, type Giro, type Poliedro } from '../../geo/entero.ts';
import { azar, baraja } from '../../juego/azar.ts';
import { caja, CUBO, piramideEnCaja, PIEZAS } from './piezas.ts';

export interface Rompecabezas { nombre: string; objetivo: Poliedro; piezas: Poliedro[]; /** Cómo se llama el molde, si no es una caja. */ molde?: string; idea: string }

const TERCIO = 'La pirámide ocupa un tercio de la caja que tiene su misma base y su misma altura.';
const enCaja = (nombre: string, [a, b, c]: [number, number, number], otra: [number, number, number]): Rompecabezas => ({
  nombre, objetivo: caja(a, b, c),
  piezas: [
    piramideEnCaja(a, b, c, 0), piramideEnCaja(a, b, c, 1), piramideEnCaja(a, b, c, 2),
    piramideEnCaja(a, b, c, 0, true), piramideEnCaja(a, b, c, 1, true),
    // Estas dos vienen de otra caja: parecen servir, pero una medida no da.
    piramideEnCaja(...otra, 0), piramideEnCaja(...otra, 2),
  ],
  idea: `Aquí las tres pirámides tienen formas distintas y aun así cada una ocupa un tercio. ${TERCIO}`,
});
const P = PIEZAS;
/** Media caja cortada por la diagonal, como una cuña, y tetraedros que usan sus esquinas. */
const esquinas = (a: number, b: number, c: number) => caja(a, b, c).vertices, en = (a: number, b: number, c: number) => (...i: number[]) => { const v = esquinas(a, b, c); return convexo(i.map((k) => v[[0, 4, 6, 2, 1, 5, 7, 3][k]!]!)); };
const A = en(12, 8, 10), OTRA = en(12, 8, 6);
export const ROMPECABEZAS: Rompecabezas[] = [
  { nombre: 'Cubo', objetivo: CUBO, piezas: [P.piramide, P.piramide, P.piramide, P.recta, P.recta, P.tetra, P.cuna, P.esquina], idea: `Tres pirámides iguales llenan el cubo. ${TERCIO}` },
  enCaja('Caja 10 × 8 × 12', [10, 8, 12], [10, 6, 12]),
  enCaja('Caja 12 × 6 × 8', [12, 6, 8], [12, 6, 10]),
  enCaja('Caja 8 × 12 × 4', [8, 12, 4], [8, 12, 6]),
  { nombre: 'Medio, tercio y sexto', objetivo: CUBO, piezas: [P.cuna, P.piramide, P.dienteD, P.dienteI, P.recta, P.recta, P.esquina, P.baja], idea: 'La cuña es medio cubo, la pirámide un tercio y el diente un sexto. Una mitad, un tercio y un sexto suman un entero.' },
  { nombre: 'Tetraedro escondido', objetivo: CUBO, piezas: [P.tetra, P.esquina, P.esquina, P.esquina, P.esquina, P.piramide, P.dienteD, P.recta], idea: 'Si a un cubo le quitas cuatro esquinas de un sexto, queda un tetraedro regular que ocupa un tercio.' },
  { nombre: 'Seis puntas al centro', objetivo: CUBO, piezas: [P.baja, P.baja, P.baja, P.baja, P.baja, P.baja, P.recta, P.piramide], idea: 'Seis pirámides iguales, una por cara, se encuentran en el centro. Cada una tiene la mitad de la altura del cubo y ocupa un sexto: otra vez, un tercio de base por altura.' },
  { nombre: 'La cuña', objetivo: P.cuna, molde: 'la cuña', piezas: [P.piramide, P.dienteD, P.dienteI, P.esquina, P.recta, P.tetra, P.baja], idea: 'La cuña es medio cubo. Como la pirámide ocupa un tercio del cubo, aquí ocupa dos tercios de la cuña, y falta un diente de un tercio: la fracción depende del entero.' },
  { nombre: 'El prisma en tres', objetivo: A(0, 1, 5, 4, 3, 7), molde: 'el prisma', piezas: [A(4, 0, 1, 3), A(4, 5, 7, 1), A(4, 1, 3, 7), A(0, 1, 5, 3), A(5, 4, 7, 0), OTRA(4, 0, 1, 3), OTRA(4, 1, 3, 7)], idea: 'Todo prisma triangular se parte en tres pirámides del mismo volumen, aunque no sean iguales. De ahí sale que cualquier pirámide es un tercio de su prisma.' },
];

/** Completo: nada se cruza, nada se sale y los volúmenes suman el del objetivo. */
export function revisa(puestas: { cuerpo: Poliedro }[], objetivo: Poliedro) {
  const seSale = puestas.map((p) => !dentro(p.cuerpo, objetivo)), choca = [...seSale];
  for (let i = 0; i < puestas.length; i++) for (let j = i + 1; j < puestas.length; j++)
    if (seCruzan(puestas[i]!.cuerpo, puestas[j]!.cuerpo)) choca[i] = choca[j] = true;
  const V = volumen6(objetivo), lleno = puestas.reduce((t, p, i) => t + (choca[i] ? 0 : volumen6(p.cuerpo)), 0);
  return { choca, seSale: seSale.some(Boolean), lleno: lleno / V, completo: lleno === V && !choca.some(Boolean) };
}
/** Bandeja barajada, con cada pieza en un giro al azar. */
export function reparte(r: Rompecabezas, semilla: number): { poliedro: Poliedro; giro: Giro }[] {
  const a = azar(semilla);
  return baraja(r.piezas, a).map((poliedro) => ({ poliedro, giro: GIROS[Math.floor(a() * 24)]! }));
}
/** Todas las soluciones, como conjuntos de piezas. Cuenta una sola vez las copias iguales. */
export function soluciones(r: Rompecabezas): { indice: number; giro: number }[][] {
  const formas = [...new Set(r.piezas)], cuantas = formas.map((f) => r.piezas.filter((p) => p === f).length), V = volumen6(r.objetivo);
  const poses: { f: number; giro: number; c: Poliedro; v: number }[] = [];
  formas.forEach((f, i) => { const v = new Set<string>(); GIROS.forEach((g, j) => { const c = transforma(f, g), k = c.vertices.map(String).sort().join(';'); if (!v.has(k) && dentro(c, r.objetivo)) { v.add(k); poses.push({ f: i, giro: j, c, v: volumen6(f) }); } }); });
  const libre = poses.map((a) => poses.map((b) => !seCruzan(a.c, b.c))), salida: { indice: number; giro: number }[][] = [];
  const busca = (d: number, falta: number, el: number[]) => {
    if (!falta) { salida.push(el.map((i) => ({ indice: poses[i]!.f, giro: poses[i]!.giro }))); return; }
    for (let i = d; i < poses.length; i++) { const p = poses[i]!; if (!cuantas[p.f] || p.v > falta || el.some((e) => !libre[e]![i])) continue; cuantas[p.f]!--; busca(i + 1, falta - p.v, [...el, i]); cuantas[p.f]!++; }
  };
  busca(0, V, []);
  return salida.map((s) => s.map((x) => ({ indice: r.piezas.indexOf(formas[x.indice]!), giro: x.giro })));
}
