import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as dados from '../src/retos/dados/logica.ts';
import * as datos from '../src/retos/datos/logica.ts';
import * as engranajes from '../src/retos/engranajes/logica.ts';
import * as florero from '../src/retos/florero/logica.ts';
import * as movil from '../src/retos/movil/logica.ts';
import * as recta from '../src/retos/rectangulo/logica.ts';
import * as viga from '../src/retos/viga/logica.ts';
/** Cada versión tiene solución, y armar al azar acierta menos de una vez en veinte. */
const informa = (reto: string, nombre: string, buenas: number, total: number) => { console.log('   ', reto, '|', nombre, '|', buenas, 'de', total); assert.ok(buenas > 0); assert.ok(buenas / total < 0.05, `${nombre}: ${buenas} de ${total}`); };
const orden = (n: number, k: number) => { let p = 1; for (let i = 0; i < k; i++) p *= n - i; return p; };

test('Móvil: una sola manera de colgar las pesas', () => { for (const m of movil.MOVILES) { const s = movil.soluciones(m); assert.equal(s.length, 1, m.nombre); informa('móvil', m.nombre, 1, orden(m.pesas.length, movil.ganchos(m.arbol).length)); } });
test('Balanza de datos: hay solución, y la media nunca coincide con la mediana', () => { for (const m of datos.MUESTRAS) { assert.notEqual(m.media, m.mediana); informa('datos', m.nombre, datos.soluciones(m).length, datos.posibles(m.libres).length); } });
test('Florero: un solo recipiente da esa curva', () => { for (const f of florero.FLOREROS) { const a = florero.armables(f), s = a.filter((x) => florero.mismaCurva(x, f.meta)); assert.equal(s.length, 1, f.nombre); assert.equal(florero.seSepara(s[0]!, f.meta), -1); informa('florero', f.nombre, 1, a.length); } });
test('Engranajes: un solo montaje llega a la meta', () => { for (const t of engranajes.TRENES) { const s = engranajes.soluciones(t); assert.equal(s.length, 1, t.nombre); informa('engranajes', `${t.nombre}: ${s[0]}`, 1, new Set(engranajes.montajes(t).map(String)).size); } });
test('Viga: un solo juego de vigas sirve, y copiar las medidas del cuarto no alcanza', () => {
  for (const o of viga.OBRAS) {
    const s = viga.soluciones(o); assert.equal(new Set(s.map((p) => p.map((i) => o.vigas[i]).join())).size, 1, o.nombre);
    const quedan = [...o.vigas]; assert.ok(!o.cuarto.every((c) => { const i = quedan.indexOf(c); if (i >= 0) quedan.splice(i, 1); return i >= 0; }), `${o.nombre}: están las tres medidas`);
    console.log('    viga |', o.nombre, '|', s.map((p) => p.map((i) => o.vigas[i]).join('+')).join(' '), 'de', 2 ** o.vigas.length - 1, 'juegos');
  }
});
test('Rectángulo: una sola pareja de lados', () => {
  for (const a of recta.ARREGLOS) {
    const f = recta.factores(a); if (a.cuadrado === undefined) assert.equal(f.length, 1, a.nombre);
    const [p, q] = f.find(([x, y]) => a.cuadrado === undefined || String(x) === String(y))!; assert.ok(recta.listo(a, arma(p, q)), a.nombre);
    assert.ok(!recta.listo(a, arma(p, q).slice(1))); console.log('    rectángulo |', a.nombre, '|', JSON.stringify(f));
  }
});
/** Arma el rectángulo de lados p y q por filas. */
export function arma(p: recta.Med, q: recta.Med): recta.Puesta[] {
  const tramos = (m: recta.Med) => { const s: { d: recta.Med; x: boolean }[] = []; let d: recta.Med = [0, 0]; for (let i = 0; i < m[1]; i++) { s.push({ d, x: true }); d = recta.mas(d, [0, 1]); } for (let i = 0; i < m[0]; i++) { s.push({ d, x: false }); d = recta.mas(d, [1, 0]); } return s; };
  return tramos(p).flatMap((a) => tramos(q).map((b) => ({ t: a.x && b.x ? 'xx' : a.x || b.x ? 'x' : 'u', giro: !a.x && b.x, x: a.d, y: b.d }) as recta.Puesta));
}
test('Dados: un solo reparto de colores', () => { for (const p of dados.PARES) { const s = dados.soluciones(p); assert.equal(s.length, 1, p.nombre); const n = dados.repartos(p.colores).length; informa('dados', `${p.nombre}: ${JSON.stringify(s)}`, 1, (n * (n + 1)) / 2); } });
