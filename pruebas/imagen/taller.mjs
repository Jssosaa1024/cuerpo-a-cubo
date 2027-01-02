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
const Mo = await import('../../src/retos/movil/logica.ts'), Da = await import('../../src/retos/datos/logica.ts'), Fl = await import('../../src/retos/florero/logica.ts'), En = await import('../../src/retos/engranajes/logica.ts'), Vi = await import('../../src/retos/viga/logica.ts'), Di = await import('../../src/retos/dados/logica.ts'), Re = await import('../../src/retos/rectangulo/logica.ts');
const Bi = await import('../../src/retos/binomio/logica.ts'), Ra = await import('../../src/retos/rampa/logica.ts'), Ba = await import('../../src/retos/banda/logica.ts');
/** Con TODAS=1 guarda una foto del comienzo, la mitad y el final de cada nivel. */
const todas = !!process.env.TODAS;
/** Lleva la ficha i de la bandeja (o de donde esté) a la ranura r. El dedo va 46 px por debajo de la ficha. */
const aRanura = (i, r) => { const t = T.reto(), f = t.fichas[i], de = f.lugar === null ? T.mesa.celdas[i] : T.mesa.enPixeles(f.pos), a = T.mesa.enPixeles(t.ranuras()[r]); lleva(de, { x: a.x, y: a.y + 46 }); assert.equal(t.fichas[i].lugar, r, `ficha ${i} a la ranura ${r}, quedó en ${t.fichas[i].lugar}`); };
const alerta = () => assert.ok($('mensaje').classList.contains('alerta'), `debía avisar: ${$('mensaje').textContent}`);
const noTermina = () => assert.equal(T.reto().completo(), false);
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
    if (t.oculta !== undefined) { assert.match($('etiquetas').textContent, /Mide \?/); lleva(en(-5.7 + t.oculta * 3.8, 0.4, 3), en(0, 0.4, -6)); $('deshacer').click(); }
    for (const [c, [i, d]] of s.entries()) {
      await espera(500); const x = [-5.2, 0, 5.2][c], g = T.reto().grupo, f = [-5.7 + i * 3.8, 0.4, 3];
      lleva(en(...f), en(x, 0.4, -d + (v % 2 ? 0.3 : -0.3))); if (!n++) { deshaceYRehace(); if (!v) await foto('sombra'); }
    }
    await hasta(() => /armado|calzan/.test($('mensaje').textContent));
  },
  async doble(v) {
    const f = L.ESCULTURAS[v].figura, meta = L.metaDe(L.ESCULTURAS[v]).map(([x, y, z]) => [x + 1, y, z + 1]).sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[0] - b[0]);
    pica(en(3.5, 0, 3.5)); assert.match($('mensaje').textContent, /pide cubitos/);
    for (let i = T.reto().pedido; i < meta.length; i++) tecla('+'); tecla('Enter'); assert.equal(T.reto().hechos.size, 0);
    // Toca desde arriba la cara superior de lo que ya hay, capa por capa.
    T.mesa.gira(0, 400); await espera(700); let k = 0;
    for (const [x, y, z] of meta) { pica(en(x + 0.5, y, z + 0.5)); assert.ok(T.reto().hechos.has(`${x},${y},${z}`), `poner ${x},${y},${z}: ${$('mensaje').textContent}`); if (++k === 9) { deshaceYRehace(); if (!v) { T.mesa.centra(); await foto('doble'); T.mesa.gira(0, 400); await espera(700); } } }
  },
  async movil(v) {
    const m = Mo.MOVILES[v], [s] = Mo.soluciones(m), g0 = Mo.libres(m), i = g0.map((g) => m.pesas.indexOf(s[g]));
    // Primero mal: las dos primeras pesas cambiadas.
    const mal = [...i]; [mal[0], mal[1]] = [mal[1], mal[0]];
    for (const [g, p] of mal.entries()) { aRanura(p, g0[g]); if (!g) { deshaceYRehace(); if (!v) await foto('movil'); } await espera(500); }
    noTermina(); alerta(); if (!v || todas) await foto(`movil-mal-${v + 1}`); aRanura(i[0], g0[0]);
  },
  async datos(v) {
    const m = Da.MUESTRAS[v], s = Da.soluciones(m)[0]; let n = 0;
    for (const [i, x] of s.entries()) { if (i % 2) aRanura(i, x - 1); else { pica(T.mesa.celdas[i]); pica(en(x - m.media, 0.1, 0)); if (T.reto().fichas[i].lugar !== x - 1) aRanura(i, x - 1); } if (!n++) deshaceYRehace(); await espera(450); if (!v && n === 3) await foto('datos'); }
  },
  async florero(v) {
    const f = Fl.FLOREROS[v], usadas = new Set(), cual = (t) => { const i = f.piezas.findIndex((p, k) => !usadas.has(k) && (Fl.igual(p, t) || Fl.igual(p, Fl.volteado(t)))); usadas.add(i); return i; }, ix = f.meta.map(cual);
    for (const [k, i] of [...ix.entries()].reverse()) { aRanura(i, k); if (!Fl.igual(f.piezas[i], f.meta[k])) boton('Voltear'); }
    // Mal a propósito: los dos primeros tramos al revés.
    aRanura(ix[0], 1); await hasta(() => /En el tramo|armado/.test($('mensaje').textContent)); if (!v) await foto('florero-mal'); noTermina(); alerta(); aRanura(ix[0], 0); deshaceYRehace();
    if (!v) { await espera(3200); await foto('florero'); } await hasta(() => /armado/.test($('mensaje').textContent));
  },
  async engranajes(v) {
    const t = En.TRENES[v], [s] = En.soluciones(t), usadas = new Set();
    for (const [e, n] of s.entries()) { const i = t.ruedas.findIndex((r, k) => r === n && !usadas.has(k)); usadas.add(i); aRanura(i, e); if (!e) deshaceYRehace(); await espera(80); }
    if (!v) { await espera(2600); await foto('engranajes'); } await hasta(() => /armado|dio/.test($('mensaje').textContent), 20000);
  },
  async viga(v) {
    const o = Vi.OBRAS[v], [rec] = Vi.soluciones(o), s = rec.mas;
    aRanura(s[0], 2); noTermina(); alerta(); deshaceYRehace(); let junta = s[0]; await espera(300);
    for (const i of s.slice(1)) { aRanura(junta, 0); aRanura(i, 1); await espera(500); if (!v) await foto('viga'); boton('Unir'); await espera(400); deshaceYRehace(); await espera(400); }
    for (const i of rec.menos) { aRanura(junta, 0); aRanura(i, 1); await espera(500); if (todas) await foto(`viga-resta-${v + 1}`); boton('Restar'); await espera(400); deshaceYRehace(); await espera(400); }
    if (v === 1) { boton('Separar'); assert.ok(T.reto().fichas.every((f) => !f.fuera)); $('deshacer').click(); await espera(400); }
    aRanura(junta, 2);
  },
  async dados(v) {
    const p = Di.PARES[v], [[a, b]] = Di.soluciones(p), lista = [...Di.caras(a), ...Di.caras(b)], nombres = ['Rojo', 'Azul', 'Amarillo'], mal = [...lista]; mal[0] = (mal[0] + 1) % p.colores;
    const c = (k) => en(...(k < 6 ? [k + 0.5, 0.6, 7] : [-1, 0.6, k - 5.5]));
    boton(nombres[lista[1]]); lleva(c(1), c(2)); if (lista[1] === lista[2]) assert.equal(T.reto().caras[2], lista[2]); deshaceYRehace();
    mal.forEach((x, k) => { if (T.reto().caras[k] === x) return; boton(nombres[x]); pica(c(k)); assert.equal(T.reto().caras[k], x, `cara ${k}`); });
    await hasta(() => /cumplidas/.test($('mensaje').textContent), 3000); alerta(); noTermina(); if (!v) await foto('dados'); boton(nombres[lista[0]]); pica(c(0));
    await hasta(() => /armado/.test($('mensaje').textContent), 3000);
  },
  async rectangulo(v) {
    const a = Re.ARREGLOS[v], [p, q] = Re.factores(a)[0], tr = (m) => { const s = []; let d = [0, 0]; for (let i = 0; i < m[1]; i++) { s.push([d, 1]); d = [d[0], d[1] + 1]; } for (let i = 0; i < m[0]; i++) { s.push([d, 0]); d = [d[0] + 1, d[1]]; } return s; };
    const l = tr(p).flatMap(([x, i]) => tr(q).map(([y, j]) => ({ t: i && j ? 'xx' : i || j ? 'x' : 'u', giro: !i && !!j, x, y }))).sort((m, n) => Re.vale(m.x, 3.5) + Re.vale(m.y, 3.5) - Re.vale(n.x, 3.5) - Re.vale(n.y, 3.5)); let n = 0;
    for (const f of l) {
      const r = T.reto(), k = ['xx', 'x', 'u'].indexOf(f.t); if (f.t === 'x' && r.giro !== f.giro) boton('Girar');
      const X = r.x, c = en(Re.vale(f.x, X) + Re.vale(Re.ancho(f), X) / 2, 0.34, -Re.vale(f.y, X) - Re.vale(Re.fondo(f), X) / 2); noTermina();
      if (n % 3 === 2) { pica(T.mesa.celdas[k]); if (f.t === 'x' && r.giro !== f.giro) pica(T.mesa.celdas[k]); pica(c); } else lleva(T.mesa.celdas[k], { x: c.x, y: c.y + 40 });
      const u = r.puestas.at(-1); assert.deepEqual([u.t, u.giro, [...u.x], [...u.y]], [f.t, f.giro, f.x, f.y], `ficha ${n}`); if (++n === 2) deshaceYRehace(); if (!v && n === 8) await foto('rectangulo');
    }
  },
  async binomio(v) {
    const o = Bi.OBRAS[v], m0 = Bi.muestras(o)[0], l = [...Bi.soluciones(o, 1).armados[0]].sort((a, b) => Bi.vale(a.p[1], m0) - Bi.vale(b.p[1], m0)); let n = 0;
    for (const q of l) {
      const r = T.reto(); tecla(String(q.t + 1)); for (let k = 0; k < 6 && String(r.forma(q.t)) !== String(q.m); k++) n % 2 ? boton('Girar') : pica(T.mesa.celdas[q.t]); assert.equal(String(r.forma(q.t)), String(q.m));
      const c = T.mesa.enPixeles(r.centro(q)); noTermina(); if (n % 3 === 2) pica(c); else lleva(T.mesa.celdas[q.t], { x: c.x, y: c.y + 46 });
      const u = r.puestas.at(-1); assert.equal(String([u.t, u.m, u.p]), String([q.t, q.m, q.p]), `bloque ${n}`); if (++n === 2) deshaceYRehace(); await espera(120); if (n === Math.min(5, l.length - 1)) await foto(`binomio-${v + 1}-medio`);
    }
  },
  async rampa(v) {
    const r = Ra.RUTAS[v], l = Ra.rampas(r).buenas[0], usadas = new Set(), ix = l.map((t) => { const i = r.tramos.findIndex((x, k) => String(x) === String(t) && !usadas.has(k)); usadas.add(i); return i; });
    // El segundo tramo se pone primero, y el primero se mete después por delante.
    aRanura(ix[1], 0); aRanura(ix[0], 0); assert.equal(T.reto().fichas[ix[1]].lugar, 1); deshaceYRehace();
    for (const [k, i] of ix.entries()) { if (k < 2) continue; await espera(60); tecla('Escape'); noTermina(); if (k % 2) { pica(T.mesa.celdas[i]); pica(T.mesa.enPixeles(T.reto().ranuras()[k])); assert.equal(T.reto().fichas[i].lugar, k); } else { const q = T.reto().ranuras()[k].clone(), [x, y] = r.tramos[i]; q.x += x / 2; q.y += y / 2; const e = T.mesa.enPixeles(q); lleva(T.mesa.celdas[i], { x: e.x, y: e.y + 46 }); assert.equal(T.reto().fichas[i].lugar, k, 'soltado donde queda'); } if (k === 3) await foto(`rampa-${v + 1}-medio`); }
  },
  async banda(v) {
    const b = Ba.BANDAS[v], [s] = Ba.soluciones(b), usadas = new Set(), ix = s.map((m) => { const i = b.maquinas.findIndex((x, k) => Ba.nombre(x) === Ba.nombre(m) && !usadas.has(k)); usadas.add(i); return i; }), mal = [ix[1], ix[0], ...ix.slice(2)];
    for (const [k, i] of mal.entries()) { aRanura(i, k); if (!k) deshaceYRehace(); await espera(60); }
    await espera(2200); await foto(`banda-${v + 1}-corre`); await hasta(() => /Entró/.test($('mensaje').textContent), 15000); alerta(); noTermina(); await foto(`banda-${v + 1}-mal`); aRanura(ix[0], 0); await hasta(() => /armado/.test($('mensaje').textContent), 15000);
  },
  async 'tres-sombras'(v) {
    const s = L.SILUETAS[v].ejemplo; let n = 0;
    T.mesa.gira(0, 90); await espera(600);
    for (const p of Array.from({ length: L.SILUETAS[v].n ?? 3 }, (_, i) => i)) { boton(`Piso ${p + 1}`); for (const [x, y, z] of s) if (y === p) { pica(en(x + 0.5, y, z + 0.5)); assert.ok(T.reto().hechos.has(`${x},${y},${z}`), `poner ${x},${y},${z}`); if (++n === 2) deshaceYRehace(); } if (!v && p === 1) await foto('tres-sombras'); }
  },
};
await espera(200); await foto('menu'); let total = 0;
for (const f of T.FICHAS.filter((x) => !solo || x.id === solo)) for (let v = 0; v < f.versiones.length; v++) {
  if (process.env.DESDE && v < +process.env.DESDE) continue;
  T.abre(f.id, v); await espera(60); if (!v) { assert.equal($('hoja-ayuda').hidden, false); } assert.equal($('hoja-ayuda').hidden, !(f.novedad?.(v) || !v)); if (!$('hoja-ayuda').hidden) $('ayuda-cierra').click(); await espera(250);
  assert.equal(win.document.body.dataset.vista, 'reto'); if (!v || todas) await foto(`${f.id}-${v + 1}-inicio`);
  await resuelve[f.id](v);
  await espera(100); assert.match($('mensaje').textContent, /armado/, `${f.id} ${v}: ${$('mensaje').textContent}`);
  await hasta(() => !$('final').hidden); assert.equal($('final').hidden, false); assert.equal($('final-estrellas').querySelectorAll('.si').length >= 1, true); if (!v || todas) await foto(`${f.id}-${v + 1}-final`);
  console.log('ok', f.id, v + 1, $('final-dato').textContent); total++;
}
assert.deepEqual(errores, []); console.log(`${w}x${h}: ${total} niveles jugados hasta el final`); process.exit(0);
