// Dibuja la escena sin navegador (headless-gl) para revisarla en varios tamaños.
//   xvfb-run -a node pruebas/imagen/dibuja.ts <carpeta de salida>      (necesita `gl` 9 y python con pillow)
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { dispone } from '../../src/escena/disposicion.ts';
import { Estudio } from '../../src/escena/estudio.ts';
import { GIROS } from '../../src/geo/entero.ts';
import { EnsambleEstado } from '../../src/retos/ensamble/logica.ts';
import { NIVELES } from '../../src/retos/ensamble/niveles.ts';
import { resuelve } from '../../src/retos/ensamble/solucionador.ts';
import { VistaEnsamble } from '../../src/retos/ensamble/vista.ts';

const require = createRequire(process.env.GL_DIR ?? import.meta.url);
const salida = process.argv[2] ?? '/tmp';
(globalThis as any).self ??= globalThis;
const glb = async (n: string) => {
  const b = readFileSync(new URL(`../../public/modelos/${n}.glb`, import.meta.url));
  return (await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, '')).scene;
};
const [foco, camara] = [await glb('foco'), await glb('camara')];

function toma(nombre: string, w: number, h: number, nivel: number, prepara: (e: EnsambleEstado, v: VistaEnsamble) => void) {
  const k = 2;
  const gl = require('gl')(w * k, h * k, { createWebGL2Context: true, preserveDrawingBuffer: true, antialias: true });
  const lienzo = { width: w * k, height: h * k, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => gl };
  const r = new THREE.WebGLRenderer({ canvas: lienzo as any, context: gl, antialias: true });
  r.setPixelRatio(k); r.setSize(w, h, false);
  const est = new Estudio(r);
  est.utileria(foco.clone(), camara.clone());
  const n = NIVELES[nivel]!;
  const e = new EnsambleEstado(n.bandeja, n.objetivo, 7);
  est.encuadra(dispone(w, h, e.piezas.length));
  const v = new VistaEnsamble(est, e);
  prepara(e, v);
  v.marcaChoques(e.estado().choca);
  v.asienta(); est.actualiza(0.4);
  est.dibuja();
  const px = new Uint8Array(w * h * k * k * 4);
  gl.readPixels(0, 0, w * k, h * k, gl.RGBA, gl.UNSIGNED_BYTE, px);
  writeFileSync(`${salida}/${nombre}.rgba`, px);
  writeFileSync(`${salida}/${nombre}.txt`, `${w * k} ${h * k}`);
  console.log(nombre, r.info.render.calls, 'llamadas', r.info.render.triangles, 'triángulos', 'error', gl.getError());
  gl.getExtension('STACKGL_destroy_context')?.destroy();
}
const pon = (e: EnsambleEstado, cuantas: number, nivel = 0) => {
  const sol = resuelve(NIVELES[nivel]!.bandeja, NIVELES[nivel]!.objetivo)[0]!;
  const usadas = new Set<number>();
  sol.slice(0, cuantas).forEach((s) => {
    const p = e.piezas.find((x) => x.tipo === s.tipo && !usadas.has(x.id))!;
    usadas.add(p.id); p.giro = GIROS[s.giro]!; p.puesta = true;
  });
};
const cel = [390, 844] as const, pc = [1280, 720] as const, acostado = [844, 390] as const;
toma('cel-inicio', ...cel, 0, (_, v) => { v.elegida = 2; });
toma('cel-dos', ...cel, 0, (e) => pon(e, 2));
toma('cel-choque', ...cel, 0, (e, v) => { pon(e, 1); const p = e.piezas.find((x) => !x.puesta && x.tipo === 'recta')!; p.puesta = true; v.elegida = p.id; });
toma('cel-fin', ...cel, 0, (e, v) => { pon(e, 3); v.yaw = 0.7; });
toma('pc-inicio', ...pc, 0, (e, v) => { pon(e, 1); v.elegida = 4; });
toma('pc-tetra', ...pc, 2, (e) => pon(e, 4, 2));
toma('acostado', ...acostado, 1, (e) => pon(e, 2, 1));
