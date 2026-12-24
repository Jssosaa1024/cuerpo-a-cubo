import assert from 'node:assert/strict';
import { test } from 'node:test';
import { piezaQueSobra } from '../src/juego/pista.ts';
import { TransporteLocal, type Mensaje } from '../src/red/protocolo.ts';
import { Sesion } from '../src/red/sesion.ts';
import { EnsambleEstado } from '../src/retos/ensamble/logica.ts';
import { NIVELES } from '../src/retos/ensamble/niveles.ts';
import { resuelve } from '../src/retos/ensamble/solucionador.ts';

const pausa = () => new Promise((r) => setTimeout(r, 40));
test('dos jugadores: misma prueba, avance a la vista y puntos por orden de llegada', async () => {
  const visto: string[] = [];
  const crea = (n: string) => new Sesion(new TransporteLocal('prueba'), n, n, {
    inicio: (nivel, s) => visto.push(`${n}:inicio:${nivel}:${s}`), cambio() {}, termino: (r) => visto.push(`${n}:${r.nombre} llegó`),
  });
  const ana = crea('Ana'); await pausa(); const beto = crea('Beto'); await pausa();
  assert.equal(ana.rivales.get('Beto')?.nombre, 'Beto'); assert.equal(beto.rivales.get('Ana')?.nombre, 'Ana');
  ana.inicia(0, 77); await pausa();
  assert.deepEqual(visto, ['Ana:inicio:0:77', 'Beto:inicio:0:77']);
  beto.avanza(1 / 3, 5000); await pausa(); assert.equal(ana.rivales.get('Beto')!.fraccion, 1 / 3);
  const sol = resuelve(NIVELES[0]!.bandeja, NIVELES[0]!.objetivo)[0]!;
  // Un «terminé» con una construcción incompleta no cuenta.
  beto.termina(6000, sol.slice(0, 2)); await pausa(); assert.equal(ana.rivales.get('Beto')!.ms, null);
  ana.termina(9000, sol); await pausa();
  assert.equal(beto.rivales.get('Ana')!.ms, 9000); assert.equal(ana.puntos, 5);
  assert.ok(visto.includes('Beto:Ana llegó'));
  beto.cierra(); await pausa(); assert.equal(ana.rivales.size, 0); ana.cierra();
});
test('los mensajes sobreviven a JSON (lo que usa un servidor de tiempo real)', () => {
  const m: Mensaje = { t: 'fin', id: 'a', nivel: 0, ms: 1, colocacion: [{ tipo: 'cuna', giro: 3 }] };
  assert.deepEqual(JSON.parse(JSON.stringify(m)), m);
});
test('la pista solo quita piezas que sobran', () => {
  for (const n of NIVELES) for (let s = 0; s < 20; s++) {
    const e = new EnsambleEstado(n.bandeja, n.objetivo, s), fuera = new Set<number>();
    for (let id; (id = piezaQueSobra(e, n, fuera)) !== null;) {
      fuera.add(id);
      assert.ok(resuelve(e.piezas.filter((p) => !fuera.has(p.id)).map((p) => p.tipo), n.objetivo).length > 0);
    }
    assert.ok(fuera.size >= 3);
  }
});
