// Juega todas las versiones del taller con el paquete compilado, en un DOM simulado y con WebGL por software.
// Los toques entran por los mismos eventos que en un navegador. No comprueba CSS ni gestos del sistema.
//   GL_DIR=<carpeta con gl y jsdom>/ xvfb-run -a node pruebas/imagen/taller.mjs <ancho> <alto> <carpeta de fotos o -> [puzzle]
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const require = createRequire(process.env.GL_DIR ?? import.meta.url), { JSDOM } = require('jsdom');
const [, , W = '390', H = '844', salida0, solo] = process.argv, salida = salida0 === '-' ? '' : salida0, w = +W, h = +H;
const dist = new URL('../../docs/', import.meta.url), pagina = readFileSync(new URL('index.html', dist), 'utf8');
const dom = new JSDOM(pagina.replace(/<script[^>]*type="module"[^>]*><\/script>|<link rel="modulepreload"[^>]*>/g, ''), { url: 'https://prueba.test/', pretendToBeVisual: true }), win = dom.window;
Object.assign(win, { innerWidth: w, innerHeight: h, devicePixelRatio: 1 });
win.HTMLElement.prototype.setPointerCapture = () => {};
let tam = [w, h]; const gl = require('gl')(w, h, { createWebGL2Context: true, preserveDrawingBuffer: true, antialias: true }), agranda = gl.getExtension('STACKGL_resize_drawingbuffer');
win.HTMLCanvasElement.prototype.getContext = function (t) { return t === 'webgl2' ? gl : null; };
const errores = []; win.addEventListener('error', (e) => errores.push(e.message));
for (const n of ['window', 'document', 'location', 'history', 'localStorage', 'HTMLElement', 'HTMLButtonElement', 'Element', 'MutationObserver', 'devicePixelRatio', 'innerWidth', 'innerHeight', 'requestAnimationFrame', 'cancelAnimationFrame'])
  Object.defineProperty(globalThis, n, { get: () => (n === 'window' ? win : win[n]), configurable: true });
Object.assign(globalThis, { self: globalThis, ProgressEvent: win.ProgressEvent, addEventListener: win.addEventListener.bind(win), matchMedia: () => ({ matches: false }), ResizeObserver: class { observe() {} }, AudioContext: class { constructor() { throw new Error('sin audio'); } } });
await import(new URL(pagina.match(/src="\.\/(assets\/index[^"]+)"/)[1], dist));

const $ = (id) => win.document.getElementById(id), espera = (t) => new Promise((r) => setTimeout(r, t)), lienzo = $('lienzo'), T = win.taller;
const ev = (t, x, y, mas = {}) => { const e = new win.Event(t, { bubbles: true, cancelable: true }); Object.assign(e, { clientX: x, clientY: y, pointerId: 1, pointerType: 'touch', button: 0, detail: 1, ...mas }); lienzo.dispatchEvent(e); };
const pica = (p) => { ev('pointerdown', p.x, p.y); ev('pointerup', p.x, p.y); };
const lleva = (a, b) => { ev('pointerdown', a.x, a.y); for (let i = 1; i <= 6; i++) ev('pointermove', a.x + ((b.x - a.x) * i) / 6, a.y + ((b.y - a.y) * i) / 6); ev('pointerup', b.x, b.y); };
const tecla = (key, mas = {}) => { const e = new win.Event('keydown', { bubbles: true, cancelable: true }); Object.assign(e, { key, ...mas }); win.dispatchEvent(e); };
const boton = (texto) => { const b = [...$('mandos').querySelectorAll('button')].find((x) => x.textContent.startsWith(texto)); assert.ok(b, `botón ${texto}`); b.click(); };
const hasta = async (f, max = 12000) => { for (let t = 0; t < max && !f(); t += 50) await espera(50); };
const V = () => T.mesa.camara.position.clone(), en = (x, y, z) => T.mesa.enPixeles(V().set(x, y, z));
const foto = async (n) => { if (!salida) return; await espera(500); const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); const f = `${salida}/${n}-${w}`; writeFileSync(f + '.rgba', px); writeFileSync(f + '.txt', `${w} ${h}`); writeFileSync(f + '.html', win.document.body.outerHTML); };
const L = await import('../../src/retos/cubitos/logica.ts'), S = await import('../../src/retos/sombra/logica.ts'), P = await import('../../src/retos/ensamble/rompecabezas.ts'), { GIROS, claveGiro } = await import('../../src/geo/entero.ts');
const deshaceYRehace = () => { const f = T.reto().foto(); $('deshacer').click(); assert.notEqual(T.reto().foto(), f); tecla('y', { ctrlKey: true }); assert.equal(T.reto().foto(), f); };

const resuelve = {
  async piramides(v) {
    const r = T.reto(), R = P.ROMPECABEZAS[v], sol = P.soluciones(R)[0], usadas = new Set(), idx = new Map(GIROS.map((g, i) => [claveGiro(g), i]));
    for (const s of sol) {
      const i = r.piezas.findIndex((p, k) => !usadas.has(k) && p.poliedro === R.piezas[s.indice] || (!usadas.has(k) && JSON.stringify(p.poliedro.vertices) === JSON.stringify(R.piezas[s.indice].vertices))); usadas.add(i);
      pica(T.mesa.celdas[i]);
      // Busca los cuartos de vuelta que llevan la pieza a su posición probando con las flechas.
      const de = r.piezas[i].giro, vistos = new Map([[de, []]]), cola = [de]; const pasos = ['ArrowLeft', 'ArrowUp', 'q'];
      while (!vistos.has(s.giro)) { const g = cola.shift(); r.piezas[i].giro = g; for (const k of pasos) { r.piezas[i].giro = g; const antes = r.piezas[i].giro; r.bola.paso({ ArrowLeft: 'izquierda', ArrowUp: 'arriba', q: 'ladeoIzq' }[k]); const n = r.piezas[i].giro; if (!vistos.has(n)) { vistos.set(n, [...vistos.get(antes), k]); cola.push(n); } } }
      r.piezas[i].giro = de; for (const k of vistos.get(s.giro)) tecla(k);
      if (usadas.size === 1) { boton('Meter'); deshaceYRehace(); if (!v) await foto('piramides'); }
      else lleva(T.mesa.celdas[i], { ...en(0, 0, 0), y: en(0, 0, 0).y + 52 });
      await espera(60);
    }
  },
  async sombra(v) {
    const t = S.TEATROS[v], [s] = S.soluciones(t); let n = 0;
    for (const [c, [i, d]] of s.entries()) {
      await espera(500); const x = [-5.2, 0, 5.2][c], g = T.reto().grupo, f = [-5.7 + i * 3.8, 0.4, 3];
      lleva(en(...f), en(x, 0.4, -d + (v % 2 ? 0.3 : -0.3))); if (!n++) { deshaceYRehace(); if (!v) await foto('sombra'); }
    }
    await hasta(() => /armado|calzan/.test($('mensaje').textContent));
  },
  async doble(v) {
    const f = L.ESCULTURAS[v].figura, meta = L.aEscala(f, 2).map(([x, y, z]) => [x + 1, y, z + 1]).sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[0] - b[0]);
    pica(en(3.5, 0, 3.5)); assert.match($('mensaje').textContent, /pide cubitos/);
    for (let i = f.length; i < meta.length; i++) tecla('+'); tecla('Enter'); assert.equal(T.reto().hechos.size, 0);
    // Toca desde arriba la cara superior de lo que ya hay, capa por capa.
    T.mesa.gira(0, 400); await espera(700); let k = 0;
    for (const [x, y, z] of meta) { pica(en(x + 0.5, y, z + 0.5)); assert.ok(T.reto().hechos.has(`${x},${y},${z}`), `poner ${x},${y},${z}: ${$('mensaje').textContent}`); if (++k === 9) { deshaceYRehace(); if (!v) { T.mesa.centra(); await foto('doble'); T.mesa.gira(0, 400); await espera(700); } } }
  },
  async 'tres-sombras'(v) {
    const s = L.SILUETAS[v].ejemplo; let n = 0;
    T.mesa.gira(0, 90); await espera(600);
    for (const p of [0, 1, 2]) { boton(`Piso ${p + 1}`); for (const [x, y, z] of s) if (y === p) { pica(en(x + 0.5, y, z + 0.5)); assert.ok(T.reto().hechos.has(`${x},${y},${z}`), `poner ${x},${y},${z}`); if (++n === 2) deshaceYRehace(); } if (!v && p === 1) await foto('tres-sombras'); }
  },
};
await espera(200); await foto('menu'); let total = 0;
for (const f of T.FICHAS.filter((x) => !solo || x.id === solo)) for (let v = 0; v < f.versiones.length; v++) {
  T.abre(f.id, v); await espera(60); if (!v) { assert.equal($('hoja-ayuda').hidden, false); $('ayuda-cierra').click(); } await espera(250);
  assert.equal(win.document.body.dataset.vista, 'reto'); if (!v) await foto(f.id + '-inicio');
  await resuelve[f.id](v);
  await espera(100); assert.match($('mensaje').textContent, /armado/, `${f.id} ${v}: ${$('mensaje').textContent}`);
  await hasta(() => !$('final').hidden); assert.equal($('final').hidden, false); assert.equal($('final-estrellas').querySelectorAll('.si').length >= 1, true); if (!v) await foto(f.id + '-final');
  console.log('ok', f.id, v + 1, $('final-dato').textContent); total++;
}
assert.deepEqual(errores, []); console.log(`${w}x${h}: ${total} versiones jugadas hasta el final`); process.exit(0);
