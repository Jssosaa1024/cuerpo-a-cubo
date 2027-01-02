import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as dados from '../src/retos/dados/logica.ts';
import * as datos from '../src/retos/datos/logica.ts';
import * as engranajes from '../src/retos/engranajes/logica.ts';
import * as florero from '../src/retos/florero/logica.ts';
import * as movil from '../src/retos/movil/logica.ts';
import * as recta from '../src/retos/rectangulo/logica.ts';
import * as viga from '../src/retos/viga/logica.ts';
import * as banda from '../src/retos/banda/logica.ts';
import * as binomio from '../src/retos/binomio/logica.ts';
import * as rampa from '../src/retos/rampa/logica.ts';
/** Cada versión tiene solución, y armar al azar acierta menos de una vez en veinte. */
const informa = (reto: string, nombre: string, buenas: number, total: number) => { console.log('   ', reto, '|', nombre, '|', buenas, 'de', total); assert.ok(buenas > 0); assert.ok(buenas / total < 0.05, `${nombre}: ${buenas} de ${total}`); };
const orden = (n: number, k: number) => { let p = 1; for (let i = 0; i < k; i++) p *= n - i; return p; };

test('Móvil: una sola manera de colgar las pesas', () => { for (const m of movil.MOVILES) { const s = movil.soluciones(m); assert.equal(s.length, 1, m.nombre); informa('móvil', m.nombre, 1, orden(m.pesas.length, movil.libres(m).length)); } });
test('Móvil: los niveles difíciles piden lo que anuncian', () => {
  for (const m of movil.MOVILES.slice(5)) {
    const [s] = movil.soluciones(m); if (m.pesas.some((p) => p < 0)) assert.ok(s!.some((p) => p! < 0), `${m.nombre}: no usa el globo`);
    // Con cualquier otro valor de x no habría solución con las mismas pesas: la barra obliga a descubrirlo.
    for (const f of m.fijas ?? []) assert.ok(!m.pesas.includes(f.pesa) || m.fijas!.length > 1 || f.pesa > 6);
  }
});
test('Balanza de datos: hay solución, y la media nunca coincide con la mediana', () => { for (const m of datos.MUESTRAS) { assert.notEqual(m.media, m.mediana); informa('datos', m.nombre, datos.soluciones(m).length, datos.posibles(m.libres).length); } });
test('Florero: un solo recipiente da esa curva', () => { for (const f of florero.FLOREROS) { const a = florero.armables(f), s = a.filter((x) => florero.mismaCurva(x, f.meta, f.chorro)); assert.equal(s.length, 1, f.nombre); assert.equal(florero.seSepara(s[0]!, f.meta), -1); informa('florero', f.nombre, 1, a.length); } });
test('Engranajes: un solo montaje llega a la meta', () => { for (const t of engranajes.TRENES) { const s = engranajes.soluciones(t); assert.equal(s.length, 1, t.nombre); informa('engranajes', `${t.nombre}: ${s[0]}`, 1, new Set(engranajes.montajes(t).map(String)).size); } });
test('Viga: un solo juego de vigas sirve, y copiar las medidas del cuarto no alcanza', () => {
  for (const o of viga.OBRAS) {
    const q = viga.cuadrados(o), s = viga.soluciones(o), dice = (r: viga.Receta) => [...r.mas.map((i) => q[i]!), ...r.menos.map((i) => -q[i]!)].join(' '); assert.equal(new Set(s.map(dice)).size, 1, o.nombre); if (o.resta) assert.ok(s[0]!.menos.length, `${o.nombre}: no hace falta restar`);
    const quedan = [...q]; assert.ok(!o.cuarto.every((c) => { const i = quedan.indexOf(c * c); if (i >= 0) quedan.splice(i, 1); return i >= 0; }), `${o.nombre}: están las tres medidas`);
    console.log('    viga |', o.nombre, '|', dice(s[0]!), 'de', (o.resta ? 3 : 2) ** q.length - 1, 'juegos');
  }
});
test('Rectángulo: una sola pareja de lados', () => {
  for (const a of recta.ARREGLOS) {
    const f = recta.factores(a); if (a.cuadrado === undefined && a.medio === undefined) assert.equal(f.length, 1, a.nombre);
    const [p, q] = f.find(([x, y]) => (a.cuadrado === undefined && a.medio === undefined) || String(x) === String(y))!; assert.ok(recta.listo(a, arma(p, q)), a.nombre);
    for (const l of [p, q]) assert.ok(recta.vale(l, 3.5) < (a.mesa ?? recta.MESA) + 0.2, `${a.nombre}: no cabe en el tablero`);
    assert.ok(!recta.listo(a, arma(p, q).slice(1))); console.log('    rectángulo |', a.nombre, '|', JSON.stringify(f));
  }
});
/** Arma el rectángulo de lados p y q por filas. */
export function arma(p: recta.Med, q: recta.Med): recta.Puesta[] {
  const tramos = (m: recta.Med) => { const s: { d: recta.Med; x: boolean }[] = []; let d: recta.Med = [0, 0]; for (let i = 0; i < m[1]; i++) { s.push({ d, x: true }); d = recta.mas(d, [0, 1]); } for (let i = 0; i < m[0]; i++) { s.push({ d, x: false }); d = recta.mas(d, [1, 0]); } return s; };
  return tramos(p).flatMap((a) => tramos(q).map((b) => ({ t: a.x && b.x ? 'xx' : a.x || b.x ? 'x' : 'u', giro: !a.x && b.x, x: a.d, y: b.d }) as recta.Puesta));
}
test('Dados: un solo reparto de colores', () => { for (const p of dados.PARES) { const s = dados.soluciones(p); assert.equal(s.length, 1, p.nombre); const n = dados.repartos(p.colores).length; informa('dados', `${p.nombre}: ${JSON.stringify(s)}`, 1, (n * (n + 1)) / 2); } });

test('Engranajes: los niveles de marcas usan el mínimo común múltiplo', () => { assert.equal(engranajes.encuentro([24, 20]), 5); assert.equal(engranajes.encuentro([28, 12, 24]), 6); });
test('Rampa: un solo juego de tramos llega, sin hundirse', () => {
  for (const r of rampa.RUTAS) {
    const { buenas, todas } = rampa.rampas(r), juegos = new Set(buenas.map((l) => l.map(String).sort().join(' '))), usados = buenas[0]!;
    assert.equal(juegos.size, 1, r.nombre); console.log('    rampa |', r.nombre, '|', buenas.length, 'de', todas, 'rampas |', usados.join(' '));
    for (const a of r.aros ?? []) assert.ok(rampa.pasa(usados, a)); assert.ok(buenas.length / todas < 0.25);
    if (r.aros) { const sin = rampa.rampas({ ...r, aros: undefined }); assert.ok(sin.buenas.length >= buenas.length * 4, 'el aro no cambia nada'); }
    if (r.justos) assert.ok(rampa.rampas({ ...r, justos: undefined }).buenas.some((l) => l.length !== r.justos), 'la cantidad no cambia nada');
  }
});
test('Banda: un solo orden sirve', () => { for (const b of banda.BANDAS) { const s = banda.soluciones(b); assert.equal(s.length, 1, b.nombre); informa('banda', `${b.nombre}: ${s[0]!.map(banda.nombre).join(' ')}`, 1, banda.cuantas(b)); } });
test('Cubo de a + b: hay cómo armarlo, siempre con los mismos bloques', () => {
  for (const o of binomio.OBRAS) {
    const s = binomio.soluciones(o, 120); assert.ok(s.armados.length, o.nombre); assert.equal(s.juegos.length, 1, o.nombre); for (const l of s.armados) { assert.ok(binomio.completo(o, l)); assert.ok(!binomio.completo(o, l.slice(1))); }
    // Se puede armar soltando los bloques desde arriba, de abajo hacia arriba.
    const m = binomio.muestras(o)[0]!, l = [...s.armados[0]!].sort((a, b) => binomio.vale(a.p[1], m) - binomio.vale(b.p[1], m)), puestas: binomio.Puesto[] = [];
    for (const q of l) { const n = binomio.sitios(o, puestas, q.t, q.m).find((x) => String(x.p) === String(q.p)); assert.ok(n, `${o.nombre}: no cae en su sitio`); puestas.push(n); } assert.ok(binomio.completo(o, puestas));
    console.log('    binomio |', o.nombre, '|', s.juegos[0], '|', s.armados.length, 'armados o más');
  }
});
test('Cubo de a + b: por volumen no hay otra mezcla de bloques', () => {
  for (const o of binomio.OBRAS) {
    const ms = o.numeros ? [o.numeros] : binomio.MUESTRAS, buenas: number[][] = [], ve = (i: number, l: number[]) => { if (i === o.tipos.length) { if (ms.every((s) => Math.abs([...(o.fijos ?? []).map((f) => binomio.volumen(f.m, s)), ...l.map((n, k) => n * binomio.volumen(o.tipos[k]!.m, s))].reduce((a, b) => a + b, 0) - binomio.volumen(o.molde, s)) < 1e-6)) buenas.push(l); return; } for (let n = 0; n <= o.tipos[i]!.hay; n++) ve(i + 1, [...l, n]); };
    ve(0, []); assert.equal(buenas.length, 1, `${o.nombre}: ${buenas.join(' | ')}`);
  }
});
test('Cubo de a + b: un hueco debajo de otro bloque también se puede llenar', () => {
  for (const o of binomio.OBRAS) for (const l of binomio.soluciones(o, 30).armados) {
    const puestas: binomio.Puesto[] = [], faltan = [...l].sort((a, b) => binomio.vale(b.p[1], binomio.muestras(o)[0]!) - binomio.vale(a.p[1], binomio.muestras(o)[0]!));
    while (faltan.length) { const k = faltan.findIndex((q) => binomio.sitios(o, puestas, q.t, q.m).some((x) => String(x.p) === String(q.p))); assert.ok(k >= 0, o.nombre); puestas.push(faltan.splice(k, 1)[0]!); }
    assert.ok(binomio.completo(o, puestas), o.nombre);
  }
});
