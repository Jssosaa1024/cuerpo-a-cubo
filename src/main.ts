import * as THREE from 'three';
import './ui/taller.css';
import { sonido } from './juego/sonido.ts';
import { fichaBanda } from './retos/banda/reto.ts';
import { fichaBinomio } from './retos/binomio/reto.ts';
import { fichaDados } from './retos/dados/reto.ts';
import { fichaDatos } from './retos/datos/reto.ts';
import { fichaEngranajes } from './retos/engranajes/reto.ts';
import { fichaFlorero } from './retos/florero/reto.ts';
import { fichaMovil } from './retos/movil/reto.ts';
import { fichaRampa } from './retos/rampa/reto.ts';
import { fichaRectangulo } from './retos/rectangulo/reto.ts';
import { fichaViga } from './retos/viga/reto.ts';
import { fichaDoble } from './retos/cubitos/doble.ts';
import { fichaSombras } from './retos/cubitos/tres-sombras.ts';
import { fichaEnsamble } from './retos/ensamble/reto.ts';
import { fichaSombra } from './retos/sombra/reto.ts';
import { PROPUESTAS } from './propuestas.ts';
import { Consola } from './taller/consola.ts';
import { Gestos } from './taller/gestos.ts';
import { Mesa } from './taller/mesa.ts';
import { Historia, vibra, type Contexto, type FichaReto, type RetoVivo } from './taller/reto.ts';

const NUEVAS = [fichaBinomio, fichaRampa, fichaBanda];
const FICHAS: FichaReto[] = [...NUEVAS, fichaRectangulo, fichaMovil, fichaFlorero, fichaDatos, fichaDados, fichaEngranajes, fichaViga, fichaEnsamble, fichaSombra, fichaDoble, fichaSombras];
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const lienzo = $<HTMLCanvasElement>('lienzo');
const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setClearColor(0, 0);
const mesa = new Mesa(renderer);

let ficha: FichaReto | null = null, version = 0, reto: RetoVivo | null = null, historia = new Historia(''), inicial = '';
let segundos = 0, terminado = false, espera = 0, enPausa = false, alerta = false;
const consola = new Consola($('mandos'), () => reto);
new Gestos(lienzo, mesa, () => (terminado ? null : reto));

/* Marcas guardadas en este aparato */
const CLAVE = 'taller-marcas'; type Marcas = Record<string, number>;
const lee = (k: string): Marcas => { try { return JSON.parse(localStorage.getItem(k) ?? '{}') as Marcas; } catch { return {}; } };
const escribe = (k: string, v: Marcas) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin guardar */ } };

const ctx: Contexto = {
  mesa,
  jugada() {
    if (!reto || terminado) return;
    const nueva = historia.guarda(reto.foto());
    if (reto.completo()) { termina(); return; }
    if (nueva) sonido.encaja();
    pinta();
  },
  refresca() { pinta(); },
};
function pinta() {
  if (!reto) return;
  consola.pinta();
  if (terminado) { for (const b of ['deshacer', 'rehacer']) ($(b) as HTMLButtonElement).disabled = true; return; }
  const m = reto.mensaje(), p = $('mensaje');
  if (p.textContent !== m.texto) p.textContent = m.texto;
  p.classList.toggle('alerta', !!m.alerta);
  if (m.alerta && !alerta) sonido.choca();
  alerta = !!m.alerta;
  ($('deshacer') as HTMLButtonElement).disabled = !historia.puedeDeshacer; ($('rehacer') as HTMLButtonElement).disabled = !historia.puedeRehacer;
}
const reloj = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/* Distribución: con la pantalla vertical la consola va abajo; con la horizontal, a la derecha. */
const alto = (id: string, si: number) => $(id).getBoundingClientRect().height || si;
function acomoda() {
  const w = innerWidth, h = innerHeight, ancha = w > h * 1.05, n = reto?.enBandeja ?? 0;
  document.body.dataset.forma = ancha ? 'ancha' : 'alta';
  if (!reto) { mesa.mide(w, h, { x: 0, y: 0, ancho: w, alto: h }); return; }
  const arriba = Math.max($('mensaje').getBoundingClientRect().bottom || 110, $('volver').getBoundingClientRect().bottom), cons = $('consola').getBoundingClientRect(), b = $('bandeja');
  const libre = ancha ? { x: 8, y: arriba + 4, ancho: (cons.left || w - 240) - 16, alto: h - arriba - 12 } : { x: 0, y: arriba + 4, ancho: w, alto: h - (cons.height || 180) - arriba - 10 };
  b.hidden = !n; mesa.celdas = [];
  if (n) {
    const cols = ancha ? (n > 4 ? 2 : 1) : n === 5 || n === 6 ? 3 : Math.min(n, 4), filas = Math.ceil(n / cols), m = 8;
    const c = ancha ? Math.min(112, (libre.alto - m * 2) / filas, (libre.ancho * 0.4) / cols) : Math.min(86, (w - 24) / cols, (libre.alto * 0.42) / filas);
    const aw = c * cols + m * 2, ah = c * filas + m * 2, x = ancha ? 10 : (w - aw) / 2, y = ancha ? libre.y + (libre.alto - ah) / 2 : libre.y + libre.alto - ah;
    for (let i = 0; i < n; i++) mesa.celdas.push({ x: x + m + c * ((i % cols) + 0.5), y: y + m + c * (Math.floor(i / cols) + 0.5) });
    mesa.celda = c; Object.assign(b.style, { left: `${x}px`, top: `${y}px`, width: `${aw}px`, height: `${ah}px` });
    if (ancha) { libre.x = x + aw + 6; libre.ancho -= aw + 8; } else libre.alto -= ah + 4;
  }
  mesa.mide(w, h, libre);
}

function cierraReto() { if (reto) { mesa.escena.remove(reto.grupo); reto.quita(); reto = null; } consola.limpia(); $('etiquetas').replaceChildren(); $('bandeja').hidden = true; }
function abre(f: FichaReto, v: number) {
  cierraReto(); ficha = f; version = v; segundos = 0; terminado = false; espera = 0; alerta = false;
  document.body.dataset.vista = 'reto'; $('final').hidden = true; $('menu').inert = true;
  $('nombre').textContent = f.nombre; $('version').textContent = `${v + 1}. ${f.versiones[v]!}`; $('tiempo').textContent = '0:00';
  reto = f.crea(ctx, v); mesa.escena.add(reto.grupo); mesa.sombras(f.id !== 'sombra');
  inicial = reto.foto(); historia = new Historia(inicial);
  pinta(); acomoda(); mesa.encuadra(reto.caja, reto.mirada); acomoda(); mesa.actualiza(0, true);
  // Detrás de la hoja de ayuda el reto está en pausa: que las piezas ya se vean en su sitio.
  for (let i = 0; i < 12; i++) reto.actualiza(0.05);
  const vistas = lee('taller-ayuda'), k = `${f.id}/${v}`, primera = !vistas[f.id], nueva = !!f.novedad?.(v) && !vistas[k];
  if (primera || nueva) { vistas[f.id] = vistas[k] = 1; escribe('taller-ayuda', vistas); ayuda(primera, !primera); }
}
function termina() {
  if (!reto || !ficha) return;
  terminado = true; espera = 1.5; reto.celebra(); pinta(); $('mensaje').textContent = '¡Quedó armado!'; $('mensaje').classList.remove('alerta');
  sonido.triunfo(); vibra(60);
  const c = reto.cierre(), m = lee(CLAVE), k = `${ficha.id}/${version}`; m[k] = Math.max(m[k] ?? 0, c.estrellas); escribe(CLAVE, m);
  $('final-estrellas').innerHTML = estrellas(c.estrellas); $('final-estrellas').setAttribute('aria-label', `${c.estrellas} de 3 estrellas`);
  $('final-tiempo').textContent = reloj(segundos); $('final-dato').textContent = c.dato; $('final-idea').textContent = ficha.idea(version);
  $('sigue').textContent = version + 1 < ficha.versiones.length ? 'Siguiente nivel' : 'Siguiente puzzle';
}
const estrellas = (n: number) => [1, 2, 3].map((i) => `<svg class="${i <= n ? 'si' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.5 2.9 6.2 6.700.8-5 4.6 1.4 6.700-6-3.4-6 3.4 1.4-6.700-5-4.6 6.700-.8z"/></svg>`).join('');

/* Menú y dirección: cada nivel tiene su propia dirección, y así el botón Atrás del celular vuelve al menú. */
function menu() { cierraReto(); ficha = null; document.body.dataset.vista = 'menu'; $('final').hidden = true; $('menu').inert = false; pintaMenu(); acomoda(); }
function pintaMenu() {
  const m = lee(CLAVE);
  for (const f of FICHAS) f.versiones.forEach((_, v) => { const b = $(`v-${f.id}-${v}`), n = m[`${f.id}/${v}`] ?? 0; b.querySelector('span')!.innerHTML = estrellas(n); b.classList.toggle('hecho', n > 0); });
}
function haceMenu() {
  $('retos').replaceChildren();
  for (const f of FICHAS) {
    const li = document.createElement('li');
    li.innerHTML = `<div class="foto"><canvas id="foto-${f.id}"></canvas></div><div class="dice"><h2></h2><p></p><p class="aprende"><b></b> </p><details><summary>Error que corrige y qué enseñar a un compañero</summary><p class="falla"></p><p class="ensena"></p></details></div>`;
    li.querySelector('h2')!.textContent = f.nombre; li.querySelector('p')!.textContent = f.que;
    const a = li.querySelector('.aprende')!; a.querySelector('b')!.textContent = f.tema + '.'; a.append(f.objetivo);
    li.querySelector('.falla')!.textContent = f.error; li.querySelector('.ensena')!.textContent = f.companero;
    const d = f.dificiles ?? f.versiones.length, n = document.createElement('span'); n.className = 'nuevo'; n.textContent = NUEVAS.includes(f) ? 'Nuevo' : `${f.versiones.length - d} niveles nuevos`; li.querySelector('.foto')!.append(n);
    // Los niveles de siempre y, aparte, los que piden una idea más.
    const filas = [[0, d, ''], [d, f.versiones.length, 'Más difíciles']].filter(([a, b]) => a! < b!).map(([, , t]) => { const x = document.createElement('div'); x.className = 'versiones'; x.style.setProperty('--n', String(Math.max(d, 5))); if (t) { const h = document.createElement('h3'); h.textContent = String(t); x.append(h); } li.append(x); return x; });
    f.versiones.forEach((nombre, v) => { const x = document.createElement('a'); x.href = `#${f.id}/${v + 1}`; x.id = `v-${f.id}-${v}`; x.innerHTML = '<b></b><span></span>'; x.querySelector('b')!.textContent = String(v + 1); x.title = nombre; x.setAttribute('aria-label', `${f.nombre}, nivel ${v + 1}: ${nombre}`); filas[v < d ? 0 : 1]!.append(x); });
    $('retos').append(li);
  }
}
function haceIdeas() {
  $('ideas').replaceChildren(...PROPUESTAS.map((p) => { const li = document.createElement('li'); li.innerHTML = '<h3></h3><p></p><p class="aprende"><b></b> </p>'; li.querySelector('h3')!.textContent = p.nombre; li.querySelector('p')!.textContent = p.que; const a = li.querySelector('.aprende')!; a.querySelector('b')!.textContent = `${p.tema}.`; a.append(`Error que corrige: ${p.error[0]!.toLowerCase()}${p.error.slice(1)}`); return li; }));
}
/** Cada ficha del menú muestra el puzzle de verdad, a medio armar. */
function fotografia() {
  for (const f of FICHAS) {
    const w = 460, h = 300, r = f.crea({ mesa, jugada() {}, refresca() {} }, 0);
    mesa.escena.add(r.grupo); mesa.sombras(f.id !== 'sombra');
    if (r.enBandeja) { mesa.celda = 74; mesa.celdas = Array.from({ length: r.enBandeja }, (_, i) => ({ x: i % 2 ? w - 46 : 46, y: 40 + Math.floor(i / 2) * 73 })); }
    if (f.muestra) r.pon(f.muestra);
    mesa.mide(w, h, r.enBandeja ? { x: 90, y: 0, ancho: w - 180, alto: h } : { x: 0, y: 0, ancho: w, alto: h }); mesa.encuadra(r.caja, r.mirada); mesa.mide(w, h, mesa.libre);
    mesa.actualiza(0, true); for (let i = 0; i < 40; i++) r.actualiza(0.05);
    mesa.dibuja();
    const c = $<HTMLCanvasElement>(`foto-${f.id}`); c.width = lienzo.width; c.height = lienzo.height; c.getContext('2d')?.drawImage(lienzo, 0, 0);
    mesa.escena.remove(r.grupo); r.quita();
  }
  mesa.celdas = []; renderer.clear();
}
function ruta() {
  const [id, n] = location.hash.slice(1).split('/'), f = FICHAS.find((x) => x.id === id), v = Number(n) - 1;
  if (f && f.versiones[v] !== undefined) abre(f, v); else menu();
}
const va = (f: FichaReto, v: number) => { const h = `#${f.id}/${v + 1}`; if (location.hash === h) abre(f, v); else location.replace(h); };

/** Al abrir un nivel con una regla nueva se cuenta solo esa regla; con el botón se ve todo. */
function ayuda(primera = false, soloNuevo = false) {
  if (!ficha) return; enPausa = true; const nueva = ficha.novedad?.(version);
  $('ayuda-titulo').textContent = soloNuevo ? ficha.versiones[version]! : ficha.nombre; $('ayuda-que').textContent = soloNuevo ? nueva! : `${ficha.que} Se termina solo, cuando queda bien.`;
  $('ayuda-nuevo').hidden = soloNuevo || !nueva; $('ayuda-nuevo').textContent = nueva ? `En este nivel: ${nueva[0]!.toLowerCase()}${nueva.slice(1)}` : ''; $('ayuda-listas').hidden = soloNuevo;
  const tactil = matchMedia('(pointer: coarse)').matches, raton = matchMedia('(any-pointer: fine)').matches || !tactil;
  const lista = (t: string, l: string[]) => `${raton && tactil ? `<h3>${t}</h3>` : ''}<ul>${l.map((x) => `<li>${x}</li>`).join('')}</ul>`;
  $('ayuda-listas').innerHTML = (tactil ? lista('Con el dedo', ficha.controles.dedo) : '') + (raton ? lista('Con ratón y teclado', [...ficha.controles.raton, 'Ctrl + Z deshace. La C centra la vista.']) : '');
  $('ayuda-cierra').textContent = primera || soloNuevo ? 'Empezar' : 'Seguir'; $('hoja-ayuda').hidden = false; $('ayuda-cierra').focus({ preventScroll: true });
}
function cierraAyuda() { $('hoja-ayuda').hidden = true; enPausa = false; $('ayuda-cierra').blur(); }

const mueveHistoria = (f: string | null) => { if (f !== null && reto && !terminado) { reto.pon(f); sonido.giro(); pinta(); } };
$('deshacer').onclick = () => mueveHistoria(historia.deshace());
$('rehacer').onclick = () => mueveHistoria(historia.rehace());
$('reiniciar').onclick = () => { if (reto && !terminado) { reto.pon(inicial); historia.guarda(inicial); sonido.giro(); pinta(); } };
$('centrar').onclick = () => mesa.centra();
$('volver').onclick = $('al-menu').onclick = () => { history.replaceState(null, '', location.pathname + location.search); menu(); };
$('ayuda').onclick = () => ayuda(); $('ayuda-cierra').onclick = cierraAyuda;
$('hoja-ayuda').addEventListener('click', (e) => { if (e.target === e.currentTarget) cierraAyuda(); });
$('otra').onclick = () => { if (ficha) abre(ficha, version); };
$('sigue').onclick = () => { if (!ficha) return; if (version + 1 < ficha.versiones.length) va(ficha, version + 1); else va(FICHAS[(FICHAS.indexOf(ficha) + 1) % FICHAS.length]!, 0); };
$('sonido').onclick = () => { sonido.activo = !sonido.activo; $('sonido').setAttribute('aria-pressed', String(sonido.activo)); };
addEventListener('pointerdown', () => sonido.despierta(), { capture: true });
addEventListener('keydown', (e) => {
  if (!reto) return;
  if (!$('hoja-ayuda').hidden) { if (e.key === 'Escape') cierraAyuda(); return; }
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, b = document.activeElement;
  if (e.ctrlKey || e.metaKey) { if (k === 'z') { (e.shiftKey ? $('rehacer') : $('deshacer')).click(); e.preventDefault(); } else if (k === 'y') { $('rehacer').click(); e.preventDefault(); } return; }
  if (e.altKey || (b instanceof HTMLButtonElement && (k === 'Enter' || k === ' ' || k === 'Tab') && b.matches(':focus-visible'))) return;
  if (!terminado && reto.tecla?.(k, e.shiftKey)) { e.preventDefault(); return; }
  if (k === 'c') mesa.centra(); else if (k === '?' || k === 'h') ayuda();
});
addEventListener('resize', acomoda); addEventListener('hashchange', ruta);
new ResizeObserver(() => { if (reto) acomoda(); }).observe($('consola'));

/* Rótulos de medidas sobre la escena */
const rotulos: HTMLSpanElement[] = [];
function rotula() {
  const e = reto?.etiquetas?.() ?? [], caja = $('etiquetas');
  while (rotulos.length < e.length) rotulos.push(document.createElement('span'));
  rotulos.forEach((s, i) => {
    const x = e[i]; if (!x) { s.remove(); return; }
    if (s.parentNode !== caja) caja.append(s);
    if (s.textContent !== x.texto || s.dataset.ancho === undefined) { s.textContent = x.texto; s.dataset.ancho = String(s.offsetWidth || 0); } if (s.className !== (x.clase ?? '')) s.className = x.clase ?? '';
    // Ningún rótulo se sale por los lados de la pantalla.
    const p = mesa.enPixeles(x.en), m = +s.dataset.ancho! / 2 + 4, px = m * 2 < innerWidth && p.x > -40 && p.x < innerWidth + 40 ? Math.max(m, Math.min(innerWidth - m, p.x)) : p.x; s.style.transform = `translate(${px.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%)`; s.style.visibility = p.atras ? 'hidden' : '';
  });
}
let antes = 0;
renderer.setAnimationLoop((t) => {
  const dt = Math.min(0.05, (t - antes) / 1000); antes = t;
  if (!reto) return;
  if (!terminado && !enPausa) { segundos += dt; const s = reloj(segundos); if ($('tiempo').textContent !== s) $('tiempo').textContent = s; }
  if (espera > 0 && (espera -= dt) <= 0) $('final').hidden = false;
  if (!enPausa) reto.actualiza(dt);
  mesa.actualiza(dt); rotula(); mesa.dibuja();
});
// Para las pruebas automáticas y para mirar el estado desde la consola del navegador.
Object.assign(window, { taller: { mesa, reto: () => reto, abre: (id: string, v: number) => abre(FICHAS.find((f) => f.id === id)!, v), FICHAS } });
haceMenu(); haceIdeas(); try { fotografia(); } catch (e) { console.warn('Sin fotos del menú', e); }
ruta(); void document.fonts?.ready.then(acomoda);
