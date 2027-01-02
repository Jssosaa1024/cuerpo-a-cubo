import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aEscala, clave, ESCULTURAS, estira, igualesSombras, lleno, medidas, metaDe, minimo, mismaForma, SILUETAS, sombras, superficie, type Celda } from '../src/retos/cubitos/logica.ts';
import { soluciones as armar, reparte, revisa, ROMPECABEZAS } from '../src/retos/ensamble/rompecabezas.ts';
import { GIROS, transforma, volumen6 } from '../src/geo/entero.ts';
import { soluciones, TEATROS } from '../src/retos/sombra/logica.ts';

for (const [v, r] of ROMPECABEZAS.entries()) test(`Pirámides, ${r.nombre}: tiene solución y es la que se anuncia`, () => {
  const s = armar(r); assert.ok(s.length);
  for (const x of s) assert.ok(revisa(x.map((p) => ({ cuerpo: transforma(r.piezas[p.indice]!, GIROS[p.giro]!) })), r.objetivo).completo);
  const juegos = new Set(s.map((x) => x.map((p) => p.indice).sort().join()));
  if (v >= 1 && v <= 3) assert.deepEqual([...juegos].every((j) => j.split(',').every((i) => volumen6(r.piezas[+i]!) * 3 === volumen6(r.objetivo))), true);
  console.log('   ', r.nombre, s.length, 'armados,', juegos.size, 'juegos de piezas', [...juegos].join(' | '));
  assert.equal(reparte(r, 7).length, r.piezas.length);
});
for (const t of TEATROS) test(`Sombra, ${t.nombre}: una sola solución`, () => { const s = soluciones(t); assert.equal(s.length, 1); assert.equal(new Set(t.siluetas).size, 3); });
test('Escultura al doble: 8 veces el volumen, 4 veces la superficie, y cabe en la placa', () => {
  for (const e of ESCULTURAS.filter((x) => !x.meta)) { const g = aEscala(e.figura, 2); assert.equal(g.length, 8 * e.figura.length); assert.equal(superficie(g), 4 * superficie(e.figura)); assert.ok(mismaForma(g, g.map(([x, y, z]) => [-z, y, x]))); assert.ok(!mismaForma(g, e.figura)); }
});
test('Tres sombras: el ejemplo usa el mínimo de cubitos', () => {
  for (const s of SILUETAS.filter((x) => !x.lleno && !x.n)) { const m = minimo(s.ejemplo); assert.equal(m.cubitos, s.ejemplo.length, s.nombre); for (const f of m.formas) assert.ok(igualesSombras(f, s.ejemplo)); console.log('   ', s.nombre, m.cubitos, m.formas.length); }
});

test('Escultura: cuando no todas las medidas cambian igual', () => {
  const k = ESCULTURAS.filter((e) => e.meta).map((e) => { const g = metaDe(e); assert.ok(medidas(g).every((m) => m <= 7)); assert.ok(!mismaForma(g, e.figura)); return g.length / e.figura.length; });
  assert.deepEqual(k, [2, 4, 1]); assert.deepEqual(estira([[0, 0, 0]], [2, 2, 2]).map(clave).sort(), aEscala([[0, 0, 0]], 2).map(clave).sort());
});
test('Tres sombras: el más lleno y el de cuatro pisos', () => {
  const g = SILUETAS.find((s) => s.lleno)!; assert.equal(lleno(g.ejemplo, 3).length, g.ejemplo.length); assert.ok(minimo(g.ejemplo).cubitos < g.ejemplo.length);
  // En 4 × 4 × 4: ninguna construcción más pequeña da esas sombras, y con esa cantidad hay una sola.
  const c = SILUETAS.find((s) => s.n === 4)!, todas = lleno(c.ejemplo, 4), faltan = new Set<string>(), cubre = (q: Celda) => [`f${q[0]},${q[1]}`, `l${q[2]},${q[1]}`, `a${q[0]},${q[2]}`];
  sombras(c.ejemplo).forEach((s, i) => s.forEach((k) => faltan.add('fla'[i] + k))); assert.ok(c.ejemplo.every((q) => cubre(q).every((k) => faltan.has(k))));
  const cuenta = (tope: number) => { const s = new Set<string>(), ve = (el: Celda[], f: Set<string>) => { if (!f.size) { s.add(el.map(clave).sort().join(';')); return; } if (el.length === tope) return; const max = Math.max(...['f', 'l', 'a'].map((l) => [...f].filter((k) => k[0] === l).length)); if (max > tope - el.length) return; let op: Celda[] | null = null; for (const k of f) { const o = todas.filter((q) => cubre(q).includes(k)); if (!op || o.length < op.length) op = o; } for (const q of op!) ve([...el, q], new Set([...f].filter((k) => !cubre(q).includes(k)))); }; ve([], faltan); return s.size; };
  assert.equal(cuenta(c.ejemplo.length - 1), 0); assert.equal(cuenta(c.ejemplo.length), c.formas);
});
