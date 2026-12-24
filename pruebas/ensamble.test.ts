import assert from 'node:assert/strict';
import { test } from 'node:test';
import { convexo, GIROS, seCruzan, transforma, volumen6 } from '../src/geo/entero.ts';
import { EnsambleEstado, evalua, verificaColocacion } from '../src/retos/ensamble/logica.ts';
import { NIVELES } from '../src/retos/ensamble/niveles.ts';
import { CUBO, PIEZAS, VOLUMEN, type TipoPieza } from '../src/retos/ensamble/piezas.ts';
import { resuelve } from '../src/retos/ensamble/solucionador.ts';

const V = volumen6(CUBO);
test('hay 24 giros distintos', () => assert.equal(new Set(GIROS.map(String)).size, 24));
test('fracciones del cubo', () => {
  assert.equal(V, 6 * 12 ** 3);
  const f: Record<TipoPieza, number> = { piramide: 3, recta: 3, baja: 6, cuna: 2, dienteD: 6, dienteI: 6, esquina: 6, tetra: 3 };
  for (const [k, d] of Object.entries(f)) assert.equal(VOLUMEN[k as TipoPieza] * d, V, k);
});
test('tocarse no es cruzarse; meterse una unidad sí', () => {
  assert.equal(seCruzan(CUBO, transforma(CUBO, GIROS[0]!, [12, 0, 0])), false);
  assert.equal(seCruzan(CUBO, transforma(CUBO, GIROS[0]!, [12, 12, 12])), false);
  assert.equal(seCruzan(CUBO, transforma(CUBO, GIROS[0]!, [11, 0, 0])), true);
  assert.equal(seCruzan(CUBO, convexo([[-1, -1, -1], [1, 0, 0], [0, 1, 0], [0, 0, 1]])), true);
});
test('nivel 1: la única forma son las tres pirámides', () => {
  const s = resuelve(NIVELES[0]!.bandeja, CUBO);
  assert.ok(s.length > 0);
  for (const c of s) assert.deepEqual(c.map((p) => p.tipo), ['piramide', 'piramide', 'piramide']);
});
test('todos los niveles tienen solución y el juego la acepta', () => {
  for (const n of NIVELES) {
    const s = resuelve(n.bandeja, n.objetivo);
    assert.ok(s.length > 0, n.id);
    for (const c of s) assert.ok(verificaColocacion(c, n.objetivo));
  }
});
test('tres pirámides rectas suman el volumen, pero no arman el cubo', () => {
  assert.equal(3 * VOLUMEN.recta, V);
  assert.equal(resuelve(['recta', 'recta', 'recta'], CUBO).length, 0);
});
test('no termina a medias ni con piezas encimadas', () => {
  const [c] = resuelve(NIVELES[0]!.bandeja, CUBO);
  const p = c!.map((x) => ({ tipo: x.tipo, giro: GIROS[x.giro]! }));
  assert.equal(evalua(p.slice(0, 2), CUBO).completo, false);
  assert.equal(evalua(p.slice(0, 2), CUBO).avance, 2 / 3);
  assert.equal(evalua([p[0]!, p[1]!, p[1]!], CUBO).completo, false);
  assert.equal(evalua([...p, { tipo: 'esquina', giro: GIROS[0]! }], CUBO).completo, false);
});
test('comprobación independiente por muestreo: cada punto del cubo queda en una sola pieza', () => {
  const dentroDe = (q: number[], P: typeof CUBO) => P.caras.every((c) => {
    const [a, b, d] = c.map((i) => P.vertices[i]!) as unknown as [number[], number[], number[]];
    const u = b.map((x, i) => x - a[i]!) as [number, number, number], w = d.map((x, i) => x - a[i]!) as [number, number, number];
    const n: [number, number, number] = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    return n[0] * (q[0]! - a[0]!) + n[1] * (q[1]! - a[1]!) + n[2] * (q[2]! - a[2]!) < 0;
  });
  for (const n of NIVELES) for (const c of resuelve(n.bandeja, n.objetivo).slice(0, 40)) {
    const cuerpos = c.map((x) => transforma(PIEZAS[x.tipo], GIROS[x.giro]!));
    for (let k = 0; k < 300; k++) {
      const q = [0, 1, 2].map(() => Math.random() * 12 - 6);
      assert.equal(cuerpos.filter((P) => dentroDe(q, P)).length, 1);
    }
  }
});
test('misma semilla, misma bandeja, y nunca empieza resuelta', () => {
  for (let s = 0; s < 200; s++) {
    const a = new EnsambleEstado(NIVELES[0]!.bandeja, CUBO, s), b = new EnsambleEstado(NIVELES[0]!.bandeja, CUBO, s);
    assert.deepEqual(a.piezas, b.piezas);
    assert.equal(a.estado().completo, false);
  }
});
test('las caras miran hacia afuera', () => {
  for (const p of Object.values(PIEZAS)) assert.ok(volumen6(p) > 0 && p.caras.length >= 4);
});
