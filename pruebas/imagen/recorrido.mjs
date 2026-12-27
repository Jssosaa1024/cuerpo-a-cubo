// Juega una partida completa con el paquete ya compilado, dentro de un DOM simulado (jsdom) y con WebGL por software.
// No reemplaza una prueba en navegador: no comprueba CSS ni gestos reales del sistema.
//   GL_DIR=<carpeta con gl y jsdom>/ xvfb-run -a node pruebas/imagen/recorrido.mjs <salida> <ancho> <alto>
import { createRequire } from 'node:module';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const require = createRequire(process.env.GL_DIR ?? import.meta.url);
const { JSDOM } = require('jsdom');
const [, , salida, W = '390', H = '844'] = process.argv; const w = +W, h = +H, k = 2;
const dist = new URL(process.env.DIST ?? '../../docs/', import.meta.url);
const html = readFileSync(new URL('programa.html', dist), 'utf8').replace(/<script type="module"[^>]*><\/script>|<link rel="modulepreload"[^>]*>/g, '');
const dom = new JSDOM(html, { url: 'https://prueba.test/', pretendToBeVisual: true });
const win = dom.window;
Object.assign(win, { innerWidth: w, innerHeight: h, devicePixelRatio: k });
win.HTMLElement.prototype.setPointerCapture = () => {};
const gl = require('gl')(w * k, h * k, { createWebGL2Context: true, preserveDrawingBuffer: true, antialias: true });
win.HTMLCanvasElement.prototype.getContext = function (t) { return t === 'webgl2' ? gl : null; };
const errores = [];
win.addEventListener('error', (e) => errores.push(e.message));
for (const n of ['window', 'document', 'location', 'localStorage', 'HTMLElement', 'HTMLButtonElement', 'Element', 'MutationObserver', 'devicePixelRatio', 'innerWidth', 'innerHeight', 'requestAnimationFrame', 'cancelAnimationFrame'])
  Object.defineProperty(globalThis, n, { get: () => (n === 'window' ? win : win[n]), configurable: true });
globalThis.self = globalThis; globalThis.ProgressEvent = win.ProgressEvent;
globalThis.addEventListener = win.addEventListener.bind(win);
globalThis.matchMedia = () => ({ matches: false });
globalThis.AudioContext = class { constructor() { throw new Error('sin audio'); } };
// Los modelos se leen del disco en vez de la red.
globalThis.fetch = async (r) => { const u = String(r.url ?? r); return new Response(readFileSync(new URL('modelos/' + u.split('/').pop(), dist)), { status: 200 }); };
globalThis.Request = class { constructor(u) { this.url = u; } };
const js = readdirSync(new URL('assets/', dist)).find((f) => f.startsWith('programa') && f.endsWith('.js'));
await import(new URL('assets/' + js, dist));

const $ = (id) => win.document.getElementById(id), espera = (t) => new Promise((r) => setTimeout(r, t));
const lienzo = $('lienzo');
const ev = (t, x, y, tipo = 'touch') => { const e = new win.Event(t, { bubbles: true }); Object.assign(e, { clientX: x, clientY: y, pointerId: 1, isPrimary: true, pointerType: tipo }); lienzo.dispatchEvent(e); };
const pica = (x, y) => { ev('pointerdown', x, y); ev('pointerup', x, y); };
const lleva = (a, b) => { ev('pointerdown', a.x, a.y); for (let i = 1; i <= 6; i++) ev('pointermove', a.x + ((b.x - a.x) * i) / 6, a.y + ((b.y - a.y) * i) / 6); ev('pointerup', b.x, b.y); };
const foto = async (n) => {
  if (!salida) return; await espera(700);
  const px = new Uint8Array(w * h * k * k * 4); gl.readPixels(0, 0, w * k, h * k, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const f = `${salida}/${n}-${w}`; writeFileSync(f + '.rgba', px); writeFileSync(f + '.txt', `${w * k} ${h * k}`);
  writeFileSync(f + '.html', win.document.body.outerHTML.replace(/<canvas[^>]*><\/canvas>/, ''));
};
const { dispone } = await import('../../src/escena/disposicion.ts');
const { EnsambleEstado } = await import('../../src/retos/ensamble/logica.ts');
const { NIVELES } = await import('../../src/retos/ensamble/niveles.ts');
const { resuelve } = await import('../../src/retos/ensamble/solucionador.ts');
const { GIROS, claveGiro, compone, cuartoDeVuelta } = await import('../../src/geo/entero.ts');

await espera(400);
assert.equal($('jugar').disabled, false); assert.equal($('jugar').textContent, 'Jugar');
await foto('1-portada');
const azarReal = Math.random;
for (let nivel = 0; nivel < NIVELES.length; nivel++) {
  Math.random = () => 0.25; // semilla conocida para poder seguir el tablero desde fuera
  (nivel ? $('sigue') : $('jugar')).click(); Math.random = azarReal;
  const n = NIVELES[nivel], copia = new EnsambleEstado(n.bandeja, n.objetivo, Math.floor(0.25 * 2 ** 31));
  await espera(300); if (!nivel) await foto('2-conteo');
  for (let t = 0; t < 60 && win.document.body.dataset.fase !== 'juego'; t++) await espera(100);
  assert.equal(win.document.body.dataset.fase, 'juego');
  const d = dispone(w, h, copia.piezas.length);
  if (!nivel) {
    await foto('3-inicio');
    pica(d.celdas[0].x, d.celdas[0].y); assert.equal($('meter').textContent, 'Meter al cubo');
    $('meter').click(); assert.equal($('meter').textContent, 'Sacar del cubo');
    const otra = copia.piezas.find((p) => p.id && p.tipo === 'recta'); lleva(d.celdas[otra.id], d.cubo);
    assert.match($('consigna').textContent, /atraviesan/); await foto('4-choque');
    $('meter').click(); // saca la segunda
    lleva({ x: 5, y: d.cubo.y }, { x: 60, y: d.cubo.y }); lleva({ x: 60, y: d.cubo.y }, { x: 5, y: d.cubo.y }); // mira alrededor y vuelve
    pica(d.cubo.x, d.cubo.y); if ($('meter').textContent !== 'Sacar del cubo') pica(d.cubo.x, d.cubo.y);
    $('meter').click(); assert.equal(win.document.body.dataset.fase, 'juego');
  }
  // Resuelve girando con las flechas y arrastrando con el dedo. La vista inicial deja los ejes sin permutar.
  const ejes = { derecha: [0, 1, 0], arriba: [-1, 0, 0], derRueda: [0, 0, -1] };
  const sol = resuelve(n.bandeja, n.objetivo)[nivel === 1 ? 40 : 0], usadas = new Set();
  let i = 0;
  for (const s of sol) {
    const p = copia.piezas.find((q) => q.tipo === s.tipo && !usadas.has(q.id)); usadas.add(p.id);
    const meta = claveGiro(GIROS[s.giro]), cola = [[p.giro, []]], vistos = new Set();
    let camino; while (!camino) { const [g, c] = cola.shift(); if (claveGiro(g) === meta) { camino = c; break; } if (vistos.has(claveGiro(g))) continue; vistos.add(claveGiro(g)); for (const [b, e] of Object.entries(ejes)) cola.push([compone(cuartoDeVuelta(e), g), [...c, b]]); }
    assert.equal(win.document.body.dataset.fase, 'juego', 'no puede terminar antes de la última pieza');
    pica(d.celdas[p.id].x, d.celdas[p.id].y);
    for (const b of camino) win.document.querySelector(`[data-giro=${b}]`).click();
    if (++i === 2) await foto(`5-nivel${nivel + 1}`);
    lleva(d.celdas[p.id], { x: d.cubo.x, y: d.cubo.y + 46 });
    if (process.env.DEPURA) console.log(p.id, p.tipo, camino.join(' '), '|', $('consigna').textContent, '|', $('meter').textContent);
  }
  await espera(1700);
  assert.equal(win.document.body.dataset.fase, 'fin', 'debe terminar solo, sin botón');
  assert.equal($('suma').children.length, sol.length);
  await foto(`6-fin${nivel + 1}`);
}
assert.match($('sigue').textContent, /^Total \d+:\d\d/);
assert.ok(win.localStorage.getItem('cuerpo-a-cubo:marca:tres-piramides'));
assert.deepEqual(errores, []);
console.log(`Partida completa en ${w}x${h}: tres pruebas terminadas sin errores`);
process.exit(0);
