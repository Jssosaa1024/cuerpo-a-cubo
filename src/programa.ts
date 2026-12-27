import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import './ui/programa.css';
import { dispone } from './escena/disposicion.ts';
import { COLORES_PIEZAS, Estudio, LADO } from './escena/estudio.ts';
import { GIROS, volumen6, type V3 } from './geo/entero.ts';
import { fraccionEn, guardaMarca, leeMarca, type Marca } from './juego/marcas.ts';
import { piezaQueSobra } from './juego/pista.ts';
import { sonido } from './juego/sonido.ts';
import { TransporteLocal } from './red/protocolo.ts';
import { Sesion } from './red/sesion.ts';
import { EnsambleEstado } from './retos/ensamble/logica.ts';
import { NIVELES } from './retos/ensamble/niveles.ts';
import { VOLUMEN } from './retos/ensamble/piezas.ts';
import { resuelve } from './retos/ensamble/solucionador.ts';
import { VistaEnsamble } from './retos/ensamble/vista.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
type Fase = 'portada' | 'conteo' | 'juego' | 'fin';
const PENA = 20_000;
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Escena ----------
const lienzo = $<HTMLCanvasElement>('lienzo');
let renderer: THREE.WebGLRenderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  $('bajada').textContent = 'Este navegador no pudo abrir gráficos 3D. Prueba con otro navegador o activa la aceleración por hardware.';
  $('jugar').hidden = true;
  throw e;
}
let calidad = Math.min(devicePixelRatio, 2);
renderer.setPixelRatio(calidad);
const estudio = new Estudio(renderer);

// ---------- Estado de la partida ----------
let fase: Fase = 'portada';
let nivel = 0;
let estado: EnsambleEstado;
let vista: VistaEnsamble;
let inicio = 0, pena = 0, total = 0, tiempoFin = 0;
let hitos: Marca['hitos'] = [];
let marca: Marca | null = null;
let avance = 0;
let aprendido = 0; // 0: tocar, 1: girar, 2: meter, 3: ya sabe
let jugada = 0; // invalida conteos viejos

const pasa = (f: Fase) => {
  fase = f; document.body.dataset.fase = f;
  if (f === 'fin') altoHoja = $('resultado').offsetHeight || 400;
};
const ms = () => (fase === 'juego' ? performance.now() - inicio + pena : tiempoFin);
const reloj = (t: number) => `${Math.floor(t / 60000)}:${String(Math.floor(t / 1000) % 60).padStart(2, '0')}`;
const fraccion = (f: number) => (['0', '1/6', '1/3', '1/2', '2/3', '5/6', '1'][Math.round(f * 6)] ?? '');

function monta(i: number, semilla: number) {
  vista?.quita();
  nivel = i;
  estado = new EnsambleEstado(NIVELES[i]!.bandeja, NIVELES[i]!.objetivo, semilla);
  encuadra();
  vista = new VistaEnsamble(estudio, estado);
}
function encuadra() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  corrido = conHoja() ? 1 : 0;
  acomoda();
}
/** 0: el cubo en su sitio de juego. 1: corrido para dejarle lugar a la tarjeta. */
let corrido = 0;
let altoHoja = 290; // se mide al mostrar cada tarjeta
const conHoja = () => fase === 'portada' || fase === 'fin';
function acomoda() {
  const w = innerWidth, h = innerHeight, n = estado.piezas.length;
  const a = dispone(w, h, n), b = dispone(w, h, n, altoHoja), k = corrido * corrido * (3 - 2 * corrido);
  const m = (x: number, y: number) => x + (y - x) * k;
  a.cubo = { x: m(a.cubo.x, b.cubo.x), y: m(a.cubo.y, b.cubo.y), lado: m(a.cubo.lado, b.cubo.lado) };
  estudio.encuadra(a);
  $('conteo').style.left = `${a.cubo.x}px`; $('conteo').style.top = `${a.cubo.y}px`;
}

// ---------- Multijugador (opcional: ?sala=nombre&yo=Ana) ----------
const url = new URLSearchParams(location.search);
const sala = url.get('sala');
const sesion = sala
  ? new Sesion(new TransporteLocal(sala), crypto.randomUUID(), (url.get('yo') ?? 'Jugador').slice(0, 16), {
      inicio: (n, s) => { if (n === 0) total = 0; void arranca(n, s); },
      cambio: () => { pintaSala(); pintaBarras(); },
      termino: (r) => { if (fase === 'juego') di(`${r.nombre} terminó en ${reloj(r.ms!)}. Te falta poco.`); },
    })
  : null;
if (sesion) addEventListener('pagehide', () => sesion.cierra());

function pintaSala() {
  if (!sesion) return;
  $('sala').hidden = false;
  $('sala').replaceChildren(...[sesion.nombre + ' (tú)', ...[...sesion.rivales.values()].map((r) => r.nombre)].map((n) => {
    const li = document.createElement('li'); li.textContent = n; return li;
  }));
}
function pintaBarras() {
  const filas: [string, number, string][] = [['Tú', avance, 'var(--coral)']];
  if (sesion) for (const r of [...sesion.rivales.values()].slice(0, 4)) filas.push([r.nombre, r.fraccion, 'var(--cielo)']);
  else if (marca) filas.push(['Tu marca', fraccionEn(marca, ms()), 'var(--cielo)']);
  const caja = $('barras');
  while (caja.children.length < filas.length) {
    const d = document.createElement('div'); d.className = 'barra'; d.append(document.createElement('b'), document.createElement('i')); caja.append(d);
  }
  while (caja.children.length > filas.length) caja.lastElementChild!.remove();
  filas.forEach(([n, f, c], i) => {
    const [b, barra] = caja.children[i]!.children as unknown as [HTMLElement, HTMLElement];
    if (b.textContent !== n) b.textContent = n;
    barra.style.setProperty('--v', `${f * 100}%`); barra.style.setProperty('--c', c);
  });
}

// ---------- Flujo ----------
const espera = (t: number) => new Promise((r) => setTimeout(r, t));
function pide(i: number) {
  sonido.despierta();
  const semilla = Math.floor(Math.random() * 2 ** 31);
  if (i === 0) total = 0;
  if (sesion) sesion.inicia(i, semilla); else void arranca(i, semilla);
}
async function arranca(i: number, semilla: number) {
  const esta = ++jugada, n = NIVELES[i]!;
  monta(i, semilla);
  marca = sesion ? null : leeMarca(n.id);
  avance = 0; pena = 0; hitos = []; tiempoFin = 0;
  $('ronda').textContent = `Prueba ${i + 1} de ${NIVELES.length}`;
  $('tiempo').textContent = '0:00';
  $<HTMLButtonElement>('pista').disabled = false;
  pasa('conteo'); pintaBarras(); pintaMandos();
  for (const c of ['3', '2', '1']) {
    const s = document.createElement('span'); s.textContent = c;
    $('conteo').replaceChildren(s); sonido.conteo(false);
    await espera(quieto ? 500 : 800);
    if (esta !== jugada) return;
  }
  $('conteo').replaceChildren(); sonido.conteo(true);
  inicio = performance.now();
  pasa('juego'); guia();
}
function termina() {
  tiempoFin = Math.round(ms());
  jugada++;
  const n = NIVELES[nivel]!, colocacion = estado.colocacion();
  sesion?.termina(tiempoFin, colocacion);
  total += tiempoFin;
  hitos.push({ ms: tiempoFin, fraccion: 1 });
  const previa = marca, record = !sesion && guardaMarca(n.id, { ms: tiempoFin, hitos });
  vista.celebra(); if (!quieto) estudio.fiesta(); sonido.triunfo();
  const puestas = estado.piezas.filter((p) => p.puesta), V = volumen6(n.objetivo);
  $('suma').replaceChildren(...puestas.map((p) => {
    const s = document.createElement('span'), f = VOLUMEN[p.tipo] / V;
    s.style.setProperty('--p', String(VOLUMEN[p.tipo])); s.style.setProperty('--c', COLORES_PIEZAS[p.id % COLORES_PIEZAS.length]!);
    s.textContent = fraccion(f); return s;
  }));
  const estrellas = n.tiempos.filter((t) => tiempoFin <= t * 1000).length;
  $('estrellas').innerHTML = [0, 1, 2].map((k) => `<svg viewBox="0 0 24 24" class="${k < estrellas ? 'si' : ''}"><path d="m12 2 3 6.6 7 .8-5.200 4.800 1.400 7.100L12 17.700 5.800 21.300l1.400-7.100L2 9.400l7-.8z"/></svg>`).join('');
  $('estrellas').setAttribute('aria-label', `${estrellas} de 3 estrellas`);
  $('res-titulo').textContent = n.nombre;
  $('res-tiempo').textContent = reloj(tiempoFin);
  $('res-marca').textContent = sesion
    ? `Llevas ${sesion.puntos} puntos`
    : !previa ? 'Ya tienes una marca por superar.' : record ? `Nueva marca. Antes: ${reloj(previa.ms)}` : `Tu marca sigue en ${reloj(previa.ms)}`;
  $('res-idea').textContent = n.idea;
  $('sigue').textContent = nivel + 1 < NIVELES.length ? 'Siguiente prueba' : `Total ${reloj(total)}. Jugar otra vez`;
  $('conteo').replaceChildren();
  setTimeout(() => pasa('fin'), quieto ? 300 : 1300);
}

// ---------- Jugadas ----------
function di(t: string, alerta = false) { const c = $('consigna'); c.textContent = t; c.classList.toggle('alerta', alerta); }
function guia() {
  const r = estado.estado();
  if (r.choca.size) return di('Esas piezas se atraviesan. Gira una o sácala.', true);
  if (aprendido === 0) return di('Toca una pieza de la repisa para escogerla.');
  if (aprendido === 1) return di('Gírala con las flechas. Arrastra el fondo para mirar alrededor.');
  if (aprendido === 2) return di('Arrástrala hasta el cubo.');
  di(r.avance > 0 ? `Llevas ${fraccion(r.avance)} del cubo.` : NIVELES[nivel]!.consigna);
}
function pintaMandos() {
  const p = vista.elegida === null ? null : estado.piezas[vista.elegida]!;
  $('consola').classList.toggle('apagada', !p);
  $('muestra').style.background = p ? COLORES_PIEZAS[p.id % COLORES_PIEZAS.length]! : '';
  const b = $<HTMLButtonElement>('meter');
  b.disabled = !p; b.textContent = !p ? 'Toca una pieza' : p.puesta ? 'Sacar del cubo' : 'Meter al cubo';
}
function escoge(id: number | null) {
  if (id !== vista.elegida && id !== null) sonido.toma();
  vista.elegida = id;
  if (id !== null && aprendido === 0) aprendido = 1;
  pintaMandos(); guia();
}
/** Después de cada cambio: ¿choca?, ¿avanzó?, ¿ya quedó? */
function revisa(suelta = true) {
  const r = estado.estado();
  vista.marcaChoques(r.choca);
  if (r.avance !== avance) {
    avance = r.avance; hitos.push({ ms: Math.round(ms()), fraccion: avance });
    if (!r.completo) sesion?.avanza(avance, Math.round(ms()));
    pintaBarras();
  }
  if (suelta && r.completo && fase === 'juego') return termina();
  if (suelta) guia();
}
function pon(id: number, dentro: boolean) {
  estado.pon(id, dentro);
  if (dentro) aprendido = 3;
  revisa();
  if (fase !== 'juego' || tiempoFin) return;
  if (estado.estado().choca.has(id)) sonido.choca(); else sonido.encaja();
  pintaMandos();
}
function gira(cual: string) {
  if (fase !== 'juego' || tiempoFin || vista.elegida === null) return;
  const e = vista.ejesDePantalla(), no = (v: V3): V3 => [-v[0], -v[1], -v[2]];
  const eje = { derecha: e.arriba, izquierda: no(e.arriba), arriba: no(e.derecha), abajo: e.derecha, izqRueda: e.frente, derRueda: no(e.frente) }[cual];
  if (!eje) return;
  estado.gira(vista.elegida, eje); sonido.giro();
  if (aprendido === 1) aprendido = 2;
  revisa();
}
$('mando').addEventListener('click', (e) => gira((e.target as Element).closest('button')?.dataset.giro ?? ''));
$('meter').addEventListener('click', () => { if (vista.elegida !== null && fase === 'juego' && !tiempoFin) pon(vista.elegida, !estado.piezas[vista.elegida]!.puesta); });
$('pista').addEventListener('click', () => {
  if (fase !== 'juego' || tiempoFin) return;
  const id = piezaQueSobra(estado, NIVELES[nivel]!, vista.retiradas);
  if (id === null) { $<HTMLButtonElement>('pista').disabled = true; return di('Ya no sobra ninguna. Con las que quedan se arma.'); }
  pena += PENA; estado.pon(id, false); vista.retiradas.add(id);
  if (vista.elegida === id) vista.elegida = null;
  pintaMandos(); revisa();
});
$('sonido').addEventListener('click', () => { sonido.despierta(); sonido.activo = !sonido.activo; $('sonido').setAttribute('aria-pressed', String(sonido.activo)); });
$('jugar').addEventListener('click', () => pide(0));
$('sigue').addEventListener('click', () => pide((nivel + 1) % NIVELES.length));

// ---------- Dedo y ratón ----------
let toque: { id: number; x: number; y: number; x0: number; y0: number; modo: 'espera' | 'orbita' | 'pieza'; pieza: number | null; tactil: boolean } | null = null;
lienzo.addEventListener('pointerdown', (e) => {
  if (toque || !e.isPrimary || fase !== 'juego' || tiempoFin) return;
  lienzo.setPointerCapture(e.pointerId);
  const x = e.clientX, y = e.clientY;
  const enBandeja = vista.tocaBandeja(x, y), puesta = enBandeja === null ? vista.tocaPuesta(x, y) : null;
  toque = { id: e.pointerId, x, y, x0: x, y0: y, modo: 'espera', pieza: enBandeja ?? puesta, tactil: e.pointerType === 'touch' };
});
lienzo.addEventListener('pointermove', (e) => {
  if (!toque || e.pointerId !== toque.id) return;
  const x = e.clientX, y = e.clientY;
  if (toque.modo === 'espera' && Math.hypot(x - toque.x0, y - toque.y0) > 8) {
    const p = toque.pieza;
    // De la repisa se arrastra de una; dentro del cubo hay que escogerla antes, para poder girar la vista sin sacarla.
    toque.modo = p !== null && (!estado.piezas[p]!.puesta || vista.elegida === p) ? 'pieza' : 'orbita';
    if (toque.modo === 'pieza') escoge(p);
  }
  if (toque.modo === 'orbita') vista.gira((x - toque.x) * 0.009, (y - toque.y) * 0.009);
  if (toque.modo === 'pieza') mueve(toque.pieza!, x, y - (toque.tactil ? 46 : 0));
  toque.x = x; toque.y = y;
});
function mueve(id: number, x: number, y: number) {
  const c = estudio.disp.cubo, cerca = Math.hypot(x - c.x, y - c.y) < c.lado * 0.82;
  vista.arrastre = { id, punto: estudio.enPantalla(x, y, LADO * 1.4) };
  if (estado.piezas[id]!.puesta !== cerca) { estado.pon(id, cerca); revisa(false); }
}
function suelta(e: PointerEvent) {
  if (!toque || e.pointerId !== toque.id) return;
  const t = toque; toque = null; vista.arrastre = null;
  if (e.type === 'pointercancel') { if (t.modo === 'pieza') pon(t.pieza!, estado.piezas[t.pieza!]!.puesta); return; }
  if (t.modo === 'pieza') pon(t.pieza!, estado.piezas[t.pieza!]!.puesta);
  else if (t.modo === 'espera') escoge(t.pieza);
}
lienzo.addEventListener('pointerup', suelta);
lienzo.addEventListener('pointercancel', suelta);

addEventListener('keydown', (e) => {
  if (fase !== 'juego' || tiempoFin || e.ctrlKey || e.metaKey || e.altKey) return;
  const giros: Record<string, string> = { ArrowLeft: 'izquierda', ArrowRight: 'derecha', ArrowUp: 'arriba', ArrowDown: 'abajo', q: 'izqRueda', e: 'derRueda' };
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (giros[k]) { e.preventDefault(); gira(giros[k]); }
  else if (/^[1-8]$/.test(k) && !vista.retiradas.has(+k - 1)) escoge(+k - 1);
  else if ((k === ' ' || k === 'Enter') && !(document.activeElement instanceof HTMLButtonElement)) { e.preventDefault(); if (vista.elegida !== null) pon(vista.elegida, !estado.piezas[vista.elegida]!.puesta); }
  else if (k === 'a') vista.gira(-0.2, 0); else if (k === 'd') vista.gira(0.2, 0);
  else if (k === 'w') vista.gira(0, -0.2); else if (k === 's') vista.gira(0, 0.2);
});
// Con ratón o dedo, el botón no se queda con el foco: así la barra espaciadora sigue siendo del juego.
addEventListener('click', (e) => { if (e.detail > 0) (document.activeElement as HTMLElement | null)?.blur(); });
addEventListener('resize', encuadra);
// Jugando solo, el reloj se detiene si cambias de aplicación.
let oculto = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) oculto = performance.now();
  else if (oculto && fase === 'juego' && !sesion) inicio += performance.now() - oculto;
});

// ---------- Bucle ----------
let antes = performance.now(), lentos = 0, segundo = -1;
renderer.setAnimationLoop((t) => {
  const dt = Math.min((t - antes) / 1000, 0.05);
  // Si el equipo va lento, baja la nitidez antes que la fluidez.
  lentos = t - antes > 30 && t - antes < 200 ? lentos + 1 : Math.max(0, lentos - 1);
  if (lentos > 45 && calidad > 1) { calidad = Math.max(1, calidad - 0.5); renderer.setPixelRatio(calidad); encuadra(); lentos = 0; }
  antes = t;
  const meta = conHoja() ? 1 : 0;
  if (corrido !== meta) { corrido = quieto ? meta : Math.max(0, Math.min(1, corrido + Math.sign(meta - corrido) * dt * 2)); acomoda(); }
  vista.actualiza(dt); estudio.actualiza(dt); estudio.dibuja();
  if (fase === 'juego' && !tiempoFin) {
    const s = Math.floor(ms() / 1000);
    if (s !== segundo) { segundo = s; $('tiempo').textContent = reloj(ms()); if (marca) pintaBarras(); }
  }
});

// ---------- Portada: el cubo ya armado, dando vueltas ----------
monta(0, 11);
{
  const usadas = new Set<number>();
  for (const s of resuelve(NIVELES[0]!.bandeja, NIVELES[0]!.objetivo)[0]!) {
    const p = estado!.piezas.find((q) => q.tipo === s.tipo && !usadas.has(q.id))!;
    usadas.add(p.id); p.giro = GIROS[s.giro]!; p.puesta = true;
  }
  vista!.celebra();
  vista!.asienta();
}
pintaSala();
const cargador = new GLTFLoader(), base = import.meta.env.BASE_URL + 'modelos/';
Promise.all([cargador.loadAsync(base + 'foco.glb'), cargador.loadAsync(base + 'camara.glb')])
  .then(([f, c]) => estudio.utileria(f.scene, c.scene))
  .catch((e: unknown) => console.warn('La utilería no cargó; se juega sin ella.', e))
  .finally(() => { const b = $<HTMLButtonElement>('jugar'); b.disabled = false; b.textContent = sesion ? 'Empezar para todos' : 'Jugar'; });
