import * as THREE from 'three';
import { COLORES, suave, vibra, type Contexto, type FichaReto, type Mando, type Punto, type RetoVivo } from '../../taller/reto.ts';
import { calza, CERCA, lejos, pared as enPared, sombra, TEATROS, type Lugar, type Teatro } from './logica.ts';

const CARRIL = [-5.2, 0, 5.2], ANCHO = 4.6, LADO = ['la izquierda', 'el centro', 'la derecha'];
/** Un cohete recortado en cartón, de altura 1 y apoyado en el piso. */
function cohete() {
  const s = new THREE.Shape(), a = 0.17;
  s.moveTo(-0.07, 0); s.lineTo(-0.1, 0.1); s.lineTo(-0.23, 0); s.lineTo(-0.23, 0.2); s.lineTo(-a / 1.25, 0.42);
  s.bezierCurveTo(-a, 0.7, -0.08, 0.9, 0, 1); s.bezierCurveTo(0.08, 0.9, a, 0.7, a / 1.25, 0.42);
  s.lineTo(0.23, 0.2); s.lineTo(0.23, 0); s.lineTo(0.1, 0.1); s.lineTo(0.07, 0); s.closePath();
  return s;
}
const medida = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ','));
interface Figura { h: number; g: THREE.Group; pos: THREE.Vector3; lugar: Lugar | null; casa: THREE.Vector3; aro: THREE.Mesh }

class Sombra implements RetoVivo {
  grupo = new THREE.Group(); caja: THREE.Box3; mirada = { yaw: 0.13, pitch: 0.56 };
  private figuras: Figura[]; private t: Teatro; private ctx: Contexto; private elegida: number | null = null; private sobreF: number | null = null;
  private sombras: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = []; private focos: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = []; private haces: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  private arrastre: { i: number; antes: Lugar | null; y: number; dx: number; dz: number; en: THREE.Vector3; vio: string } | null = null; private candidata = -1; private agarre = new THREE.Vector3();
  private prendida = false; private espera = 0; private encendidas = 0; private luz = 0; private fin = -1; private marca: THREE.Mesh;

  constructor(ctx: Contexto, t: Teatro) {
    this.ctx = ctx; this.t = t; const L = lejos(t), alto = 13, varias = typeof t.D !== 'number';
    this.caja = new THREE.Box3(new THREE.Vector3(-8, -0.3, -L - 0.3), new THREE.Vector3(8, 13, 5.1));
    const mat = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 });
    const piso = new THREE.Mesh(new THREE.BoxGeometry(16, 0.3, L + 5.4), mat('#fbf3df')); piso.position.set(0, -0.16, (5.4 - L) / 2);
    this.grupo.add(piso);
    const linea = (w: number, h: number, l: number, x: number, y: number, z: number, c: string) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); this.grupo.add(m); };
    // Una sola pared, o una por carril cuando están a distintas distancias.
    for (const [x, w, D] of varias ? CARRIL.map((x, c) => [x, 5.2, enPared(t, c)] as const) : [[0, 16, L] as const]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, alto, 0.3), mat('#fffaf0')); m.position.set(x, alto / 2, -D - 0.16); this.grupo.add(m);
      for (let y = 1; y < alto; y++) linea(w, y % 5 ? 0.03 : 0.08, 0.02, x, y, -D, y % 5 ? '#e3d5b4' : '#cdb988');
    }
    const g = new THREE.ExtrudeGeometry(cohete(), { depth: 0.16, bevelEnabled: false }); g.translate(0, 0, -0.08);
    const plano = new THREE.ShapeGeometry(cohete());
    CARRIL.forEach((x, c) => {
      const D = enPared(t, c);
      const via = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO, D - 1.4), new THREE.MeshBasicMaterial({ color: '#d5eae6' })); via.rotation.x = -Math.PI / 2; via.position.set(x, 0.005, -(D + 1.4) / 2); this.grupo.add(via);
      for (let d = CERCA; d < D; d++) linea(d % 5 ? 2.2 : ANCHO, 0.012, d % 5 ? 0.06 : 0.12, x, 0.012, -d, d % 5 ? '#8fb9b2' : '#1d2742');
      const H = t.siluetas[c]!, meta = new THREE.Mesh(plano, new THREE.MeshBasicMaterial({ color: '#f4b52e' })); meta.scale.set(H, H, 1); meta.position.set(x, 0, -D + 0.03); this.grupo.add(meta);
      const s = new THREE.Mesh(plano, new THREE.MeshBasicMaterial({ color: '#1d2742', transparent: true })); s.position.set(x, 0, -D + 0.07); s.visible = false; this.sombras.push(s); this.grupo.add(s);
      const pie = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.75, 0.34, 28), mat('#1d2742')); pie.position.set(x, 0.17, 0.1);
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), new THREE.MeshBasicMaterial({ color: '#8a93a8' })); f.position.set(x, 0.42, 0); this.focos.push(f);
      const haz = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#ffd45e', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      const w = ANCHO / 2; haz.geometry.setAttribute('position', new THREE.Float32BufferAttribute([x, 0.1, 0, x - w, 0.02, -D + 0.1, x + w, 0.02, -D + 0.1], 3));
      this.haces.push(haz); this.grupo.add(pie, f, haz);
    });
    this.marca = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO, 0.7), new THREE.MeshBasicMaterial({ color: '#f4b52e', transparent: true, opacity: 0.85 })); this.marca.rotation.x = -Math.PI / 2; this.marca.visible = false; this.grupo.add(this.marca);
    this.figuras = t.figuras.map((h, i) => {
      const gr = new THREE.Group(), m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: COLORES[[0, 1, 3, 4][i]!]!, roughness: 0.7 })); m.scale.set(h, h, 1); m.castShadow = false;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.8, 0.14, 28), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 })); base.position.y = 0.07;
      const aro = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.1, 10, 36), new THREE.MeshBasicMaterial({ color: '#1d2742' })); aro.rotation.x = Math.PI / 2; aro.position.y = 0.1; aro.visible = false;
      gr.add(m, base, aro); this.grupo.add(gr); const casa = new THREE.Vector3(-5.7 + i * 3.8, 0, 3); gr.position.copy(casa);
      return { h, g: gr, pos: casa.clone(), lugar: null, casa, aro };
    });
  }
  private en(l: Lugar) { return new THREE.Vector3(CARRIL[l.carril], 0, -l.d); }
  private ocupa(c: number) { return this.figuras.findIndex((f) => f.lugar?.carril === c); }
  private caeEn(x: number, z: number): Lugar | null { const c = CARRIL.findIndex((k) => Math.abs(k - x) < 2.6); return c >= 0 && z < -0.8 && z > -enPared(this.t, c) - 1 ? { carril: c, d: Math.max(CERCA, Math.min(enPared(this.t, c) - 1, Math.round(-z))) } : null; }
  private apaga() { this.prendida = false; this.espera = 0; }
  private pone(i: number, l: Lugar | null) {
    if (l) { const o = this.ocupa(l.carril); if (o >= 0 && o !== i) this.figuras[o]!.lugar = this.figuras[i]!.lugar; }
    this.figuras[i]!.lugar = l; this.apaga(); vibra(); this.ctx.jugada();
  }
  private busca(p: Punto) {
    const b = new THREE.Box3(), h = new THREE.Vector3(); let mejor = -1, dm = Infinity;
    this.figuras.forEach((f, i) => { const w = Math.max(1.15, 0.24 * f.h), q = f.pos; b.min.set(q.x - w, 0, q.z - 0.7); b.max.set(q.x + w, Math.max(1.6, f.h), q.z + 0.7); if (p.rayo.intersectBox(b, h)) { const d = h.distanceTo(p.rayo.origin); if (d < dm) { dm = d; mejor = i; this.agarre.copy(h); } } });
    return mejor;
  }
  private suelo(p: Punto, y = 0) { const t = (y - p.rayo.origin.y) / p.rayo.direction.y; return t > 0 && t < 500 ? p.rayo.at(t, new THREE.Vector3()) : null; }
  private escoge(i: number | null) { if (this.elegida !== i) { this.elegida = i; vibra(); this.ctx.refresca(); } }
  abajo(p: Punto) { this.candidata = this.busca(p); return this.candidata >= 0; }
  mueve(p: Punto) {
    const i = this.candidata, f = this.figuras[i]!;
    if (!this.arrastre) { this.arrastre = { i, antes: f.lugar, y: this.agarre.y, dx: f.pos.x - this.agarre.x, dz: f.pos.z - this.agarre.z, en: f.pos.clone(), vio: '' }; f.lugar = null; this.apaga(); this.escoge(i); }
    const a = this.arrastre, s = this.suelo(p, a.y); if (!s) return;
    a.en.set(Math.max(-8, Math.min(8, s.x + a.dx)), 0.25, Math.max(-lejos(this.t) + 0.6, Math.min(4.2, s.z + a.dz)));
    const l = this.caeEn(a.en.x, a.en.z), v = l ? `${l.carril},${l.d}` : ''; if (v !== a.vio) { a.vio = v; vibra(5); }
  }
  suelta() { const a = this.arrastre; if (!a) return; this.arrastre = null; const l = this.caeEn(a.en.x, a.en.z); this.figuras[a.i]!.lugar = a.antes; this.pone(a.i, l); }
  cancela() { const a = this.arrastre; if (a) { this.figuras[a.i]!.lugar = a.antes; this.arrastre = null; } }
  toca(p: Punto) {
    const i = this.busca(p); if (i >= 0) { this.escoge(i); return; }
    const s = this.suelo(p), l = s && Math.abs(s.x) < 8 ? this.caeEn(s.x, s.z) : null;
    if (l && this.elegida !== null) this.pone(this.elegida, l); else this.escoge(null);
  }
  sobre(p: Punto | null) { this.sobreF = p ? this.busca(p) : null; }
  private corre(d: number) { const f = this.elegida === null ? null : this.figuras[this.elegida]!; if (!f?.lugar) return; const n = f.lugar.d + d; if (n >= CERCA && n < enPared(this.t, f.lugar.carril)) this.pone(this.elegida!, { carril: f.lugar.carril, d: n }); }
  mandos(): Mando[] {
    const f = this.elegida === null ? null : this.figuras[this.elegida]!;
    return [{ tipo: 'pasos', id: 'd', texto: !f ? 'Toca una figura' : f.lugar ? `A ${f.lugar.d} de la lámpara` : 'Llévala a un carril', menos: 'Acercar a la lámpara', mas: 'Alejar de la lámpara', apagado: !f?.lugar, mueve: (d) => this.corre(d) }];
  }
  tecla(k: string) {
    if (this.figuras[+k - 1]) { this.escoge(+k - 1); return true; }
    if (k === 'Escape') { this.escoge(null); return true; }
    const f = this.elegida === null ? null : this.figuras[this.elegida]!; if (!f) return false;
    if (k === 'ArrowUp' || k === '+') { if (f.lugar) this.corre(1); else { const c = [0, 1, 2].find((x) => this.ocupa(x) < 0) ?? 0; this.pone(this.elegida!, { carril: c, d: CERCA }); } return true; }
    if (k === 'ArrowDown' || k === '-') { if (f.lugar?.d === CERCA) this.pone(this.elegida!, null); else this.corre(-1); return true; }
    if (k === 'ArrowLeft' || k === 'ArrowRight') { const s = k === 'ArrowLeft' ? -1 : 1, l = f.lugar; const c = l ? l.carril + s : s < 0 ? 0 : 2; if (c >= 0 && c < 3) this.pone(this.elegida!, { carril: c, d: Math.min(l?.d ?? CERCA, enPared(this.t, c) - 1) }); return true; }
    return false;
  }
  etiquetas() {
    const e: { texto: string; en: THREE.Vector3; clase?: string }[] = typeof this.t.D === 'number' ? [...new Set([5, 10, this.t.D])].map((d) => ({ texto: String(d), en: new THREE.Vector3(8.6, 0, -d), clase: 'nota' })) : CARRIL.map((x, c) => ({ texto: `Pared a ${enPared(this.t, c)}`, en: new THREE.Vector3(x, 0.15, -enPared(this.t, c) + 0.1), clase: 'nota' }));
    this.t.siluetas.forEach((H, c) => {
      const D = enPared(this.t, c), i = this.ocupa(c), f = i < 0 ? null : this.figuras[i]!, s = f && sombra(f.h, f.lugar!.d, D);
      const ok = f && calza(f.h, f.lugar!.d, H, D);
      e.push({ texto: this.prendida && f && !ok ? `${H} (salió ${medida(s!)})` : String(H), en: new THREE.Vector3(CARRIL[c], Math.min(H, 11.4) + 0.75, -D), clase: this.prendida ? (ok ? 'bien' : 'mal') : 'meta' });
    });
    this.figuras.forEach((f, i) => {
      const a = this.arrastre?.i === i ? this.caeEn(this.arrastre.en.x, this.arrastre.en.z) : f.lugar;
      e.push({ texto: `Mide ${i === this.t.oculta && this.fin < 0 ? '?' : f.h}${a ? `, a ${a.d}` : ''}`, en: new THREE.Vector3(f.pos.x, f.h + 0.55, f.pos.z), clase: this.elegida === i ? 'fuerte' : '' });
    });
    return e;
  }
  private aciertos() { return this.t.siluetas.filter((H, c) => { const f = this.figuras[this.ocupa(c)]; return f && calza(f.h, f.lugar!.d, H, enPared(this.t, c)); }).length; }
  mensaje() {
    const n = this.figuras.filter((f) => f.lugar).length;
    if (this.prendida && !this.completo()) { const b = this.aciertos(), c = this.t.siluetas.findIndex((H, k) => { const f = this.figuras[this.ocupa(k)]!; return !calza(f.h, f.lugar!.d, H, enPared(this.t, k)); }); const f = this.figuras[this.ocupa(c)]!; return { texto: `${b} de 3 sombras calzan. La de ${LADO[c]} quedó muy ${f.h * enPared(this.t, c) > this.t.siluetas[c]! * f.lugar!.d ? 'grande' : 'pequeña'}.`, alerta: true }; }
    if (n === 3) return { texto: 'Se encienden las lámparas…' };
    if (n) return { texto: `Las lámparas se encienden cuando los tres carriles tengan figura. ${n === 2 ? 'Falta uno.' : 'Faltan dos.'}` };
    if (this.t.oculta !== undefined) return { texto: 'Una figura no dice cuánto mide. Ponla donde quieras, enciende las lámparas y mide su sombra para averiguarlo.' };
    if (typeof this.t.D !== 'number') return { texto: 'Cada pared está a otra distancia. Pon una figura en cada carril para que su sombra llene la silueta. Sobra una.' };
    return { texto: 'Pon una figura en cada carril, a la distancia justa para que su sombra llene la silueta. Sobra una.' };
  }
  completo() { return this.prendida && !this.arrastre && this.aciertos() === 3; }
  cierre() { const n = this.encendidas; return { estrellas: (n <= 2 ? 3 : n <= 4 ? 2 : 1) as 1 | 2 | 3, dato: n === 1 ? 'A la primera encendida' : `${n} encendidas` }; }
  celebra() { this.fin = 0; this.elegida = null; }
  foto() { return JSON.stringify(this.figuras.map((f) => f.lugar && [f.lugar.carril, f.lugar.d])); }
  pon(t: string) { (JSON.parse(t) as ([number, number] | null)[]).forEach((l, i) => { this.figuras[i]!.lugar = l && { carril: l[0], d: l[1] }; }); this.apaga(); this.ctx.refresca(); }
  actualiza(dt: number) {
    const listos = !this.arrastre && [0, 1, 2].every((c) => this.ocupa(c) >= 0);
    if (listos && !this.prendida && (this.espera += dt) > 1.1) { this.prendida = true; this.encendidas++; vibra(20); this.ctx.jugada(); this.ctx.refresca(); }
    if (!listos) this.espera = 0;
    // Mientras calientan, las lámparas parpadean: todavía se alcanza a corregir.
    const brillo = this.prendida ? 1 : listos ? 0.25 + 0.25 * Math.abs(Math.sin(this.espera * 9)) : 0;
    this.luz += (brillo - this.luz) * suave(dt, 20);
    const apagada = new THREE.Color('#8a93a8'), viva = new THREE.Color('#ffcf3f');
    for (let c = 0; c < 3; c++) {
      this.focos[c]!.material.color.copy(apagada).lerp(viva, this.luz); this.haces[c]!.material.opacity = this.luz > 0.6 ? this.luz * 0.42 : 0;
      const s = this.sombras[c]!, i = this.ocupa(c), f = this.figuras[i]; s.visible = this.prendida && !!f?.lugar;
      if (s.visible) { const D = enPared(this.t, c), H = Math.min(sombra(f!.h, f!.lugar!.d, D), 12.9), k = Math.min(1, H), v = s.scale.y || k, n = v + (H - v) * suave(dt, 9); s.scale.set(n, n, 1); s.material.opacity = 0.82; s.material.color.set(calza(f!.h, f!.lugar!.d, this.t.siluetas[c]!, D) ? '#1b7f63' : '#1d2742'); } else s.scale.set(0.2, 0.2, 1);
    }
    this.figuras.forEach((f, i) => {
      const a = this.arrastre?.i === i ? this.arrastre : null; f.pos.lerp(a ? a.en : f.lugar ? this.en(f.lugar) : f.casa, suave(dt, a ? 40 : 14)); f.g.position.copy(f.pos);
      if (this.fin >= 0 && f.lugar) f.g.position.y = Math.max(0, 0.7 * Math.sin(this.fin * 6 - f.lugar.carril)) * Math.exp(-this.fin * 0.7);
      f.aro.visible = this.elegida === i || this.sobreF === i;
    });
    const l = this.arrastre && this.caeEn(this.arrastre.en.x, this.arrastre.en.z); this.marca.visible = !!l; if (l) this.marca.position.set(CARRIL[l.carril]!, 0.03, -l.d);
    if (this.fin >= 0) { this.fin += dt; this.ctx.mesa.gira(Math.cos(this.fin * 1.3) * dt * 22, 0); }
  }
  quita() { this.grupo.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); }
}
export const fichaSombra: FichaReto = {
  id: 'sombra', nombre: 'La sombra gigante', que: 'Acomoda figuras frente a las lámparas para que sus sombras llenen las siluetas.',
  tema: 'Semejanza y proporción inversa', objetivo: 'Usar triángulos semejantes: la sombra crece tantas veces como la distancia de la figura cabe en la distancia a la pared.',
  error: 'Creer que al alejar la figura una raya la sombra siempre cambia lo mismo.', companero: 'Cómo comparar la silueta con la figura para saber cuántas veces debe crecer.',
  novedad: (v) => [, , , , , , 'Cada carril tiene su pared, y no están a la misma distancia. La misma figura a la misma raya da sombras distintas.', 'Otra vez tres paredes a distintas distancias.', 'Una figura no dice cuánto mide. Su sombra sí se puede medir, y con eso la descubres.'][v],
  idea: (v) => { const t = TEATROS[v]!; if (t.oculta !== undefined) return `La figura medía ${t.figuras[t.oculta]}. La sombra y la figura guardan la misma razón que las distancias: figura = sombra × distancia ÷ ${t.D}. Así se miden alturas que no se alcanzan.`; if (typeof t.D !== 'number') return 'Lo que importa no es la distancia sola, sino cuántas veces cabe en la distancia a la pared. Por eso la misma raya agranda distinto en cada carril.'; return `Figura y sombra forman triángulos semejantes. Si la pared está a ${t.D}, una figura a distancia d se agranda ${t.D} ÷ d veces: a la mitad de la distancia, el doble de sombra.`; },
  controles: {
    dedo: ['Arrastra una figura hasta un carril: se acomoda en la raya más cercana.', 'Con los botones − y + la mueves de a una raya.', 'Las lámparas se encienden solas cuando los tres carriles tienen figura.', 'Arrastra el fondo para girar la vista. Con dos dedos acercas.'],
    raton: ['Arrastra una figura, o escógela con las teclas 1 a 4.', 'Flechas arriba y abajo cambian la distancia; izquierda y derecha, el carril.', 'Las lámparas se encienden solas cuando los tres carriles tienen figura.', 'Arrastra el fondo o usa el botón derecho para girar la vista. La rueda acerca.'],
  },
  muestra: JSON.stringify([[2, 6], [0, 5], null, [1, 9]]),
  dificiles: 6,
  versiones: TEATROS.map((t) => t.nombre), crea: (c, v) => new Sombra(c, TEATROS[v]!),
};
