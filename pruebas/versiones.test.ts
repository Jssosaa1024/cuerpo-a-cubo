import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aEscala, ESCULTURAS, igualesSombras, minimo, mismaForma, SILUETAS, superficie } from '../src/retos/cubitos/logica.ts';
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
  for (const e of ESCULTURAS) { const g = aEscala(e.figura, 2); assert.equal(g.length, 8 * e.figura.length); assert.equal(superficie(g), 4 * superficie(e.figura)); assert.ok(mismaForma(g, g.map(([x, y, z]) => [-z, y, x]))); assert.ok(!mismaForma(g, e.figura)); }
});
test('Tres sombras: el ejemplo usa el mínimo de cubitos', () => {
  for (const s of SILUETAS) { const m = minimo(s.ejemplo); assert.equal(m.cubitos, s.ejemplo.length, s.nombre); for (const f of m.formas) assert.ok(igualesSombras(f, s.ejemplo)); console.log('   ', s.nombre, m.cubitos, m.formas.length); }
});
