import * as THREE from 'three';
import { bloque, pinta, plano, RetoFichas } from '../../taller/fichas.ts';
import { COLORES, vibra, type Contexto, type FichaReto, type Mando } from '../../taller/reto.ts';
import { cuadrado, cuadrados, OBRAS, type Obra } from './logica.ts';

const G = 0.42, ESC = 1.3, EJEX = new THREE.Vector3(1, 0, 0);
const nombre = (n: number) => { const r = Math.sqrt(n); return Number.isInteger(r) ? String(r) : `√${n}`; };
/** Ranuras: 0 y 1 son los brazos de la escuadra; 2 es la diagonal del cuarto. */
class RetoViga extends RetoFichas {
  caja: THREE.Box3; mirada = { yaw: 0.5, pitch: 0.62 };
  private o: Obra; private q: number[]; /** Vigas que forman cada ficha; las que se restaron van como ~i. */ private dentro: number[][]; private palos: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] = []; private hipo: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; private dir: THREE.Vector3; private cateto: THREE.Mesh; private apoyo: THREE.Mesh; private pruebas = 0; private marcas: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = []; private punta: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  constructor(ctx: Contexto, o: Obra) {
    super(ctx); this.o = o; this.q = cuadrados(o); this.dentro = this.q.map((_, i) => [i]); this.alcance = 2.6; const [a, f, h] = o.cuarto; this.dir = new THREE.Vector3(a, h, -f).normalize();
    const cx = a / 2, pisoZ = ESC + 6.6;
    const piso = bloque(Math.max(a, 6.6) + 0.8, 0.2, f + pisoZ + 0.6, pinta('#fbf3df'), Math.max(a, 6.6) / 2, -0.11, (pisoZ - f) / 2); piso.receiveShadow = true; this.grupo.add(piso);
    // El cuarto: piso y dos paredes con cuadrícula de 1 × 1, y las aristas.
    const cuadros = (w: number, l: number, pon: (m: THREE.Mesh) => void) => { for (let i = 0; i <= w; i++) { const m = bloque(0.035, l, 0.01, plano('#8fb9b2'), i - w / 2, 0); pon(m); } for (let i = 0; i <= l; i++) { const m = bloque(w, 0.035, 0.01, plano('#8fb9b2'), 0, i - l / 2); pon(m); } };
    const pared = (w: number, l: number, p: THREE.Vector3, r: THREE.Euler) => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.PlaneGeometry(w, l), new THREE.MeshBasicMaterial({ color: '#d5eae6', side: THREE.DoubleSide }))); g.children[0]!.position.z = -0.012; cuadros(w, l, (m) => g.add(m)); g.position.copy(p); g.rotation.copy(r); this.grupo.add(g); };
    pared(a, f, new THREE.Vector3(cx, 0.02, -f / 2), new THREE.Euler(-Math.PI / 2, 0, 0)); pared(a, h, new THREE.Vector3(cx, h / 2, -f), new THREE.Euler()); pared(f, h, new THREE.Vector3(0, h / 2, -f / 2), new THREE.Euler(0, Math.PI / 2, 0));
    const ar = pinta('#1d2742'); for (const y of [0, h]) { for (const z of [0, -f]) this.grupo.add(bloque(a, 0.06, 0.06, ar, cx, y, z)); for (const x of [0, a]) this.grupo.add(bloque(0.06, 0.06, f, ar, x, y, -f / 2)); } for (const x of [0, a]) for (const z of [0, -f]) this.grupo.add(bloque(0.06, h, 0.06, ar, x, h / 2, z));
    const bola = (c: string, p: THREE.Vector3) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.27, 24, 16), pinta(c)); b.position.copy(p); this.grupo.add(b); return b; }; bola('#f4b52e', new THREE.Vector3(0, 0, 0)); this.punta = bola('#f4b52e', new THREE.Vector3(a, h, -f));
    // La escuadra.
    const e = pinta('#8a93a8'); this.grupo.add(bloque(6.5, 0.05, 0.62, e, 3.25, 0.02, ESC), bloque(0.62, 0.05, 6.2, e, 0, 0.02, ESC + 3.2));
    for (const [x, z, w, l] of [[3.25, ESC, 6.5, 0.62], [0, ESC + 3.2, 0.62, 6.2]] as const) { const m = bloque(w, 0.03, l, plano('#f4b52e', 0.75), x, 0.06, z); this.marcas.push(m); this.grupo.add(m); }
    this.hipo = bloque(1, G, G, plano('#2c4bd8', 0.4)); this.hipo.visible = false; this.grupo.add(this.hipo);
    this.cateto = bloque(1, 0.14, 0.14, plano('#f2503b')); this.apoyo = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14), plano('#f2503b')); this.cateto.visible = this.apoyo.visible = false; this.grupo.add(this.cateto, this.apoyo);
    this.q.forEach((_, i) => { const g = new THREE.Group(), p = new THREE.Mesh(new THREE.BufferGeometry(), pinta(COLORES[i % 8]!)); p.receiveShadow = true; g.add(p); this.palos.push(p); this.nueva(g, 1); });
    this.talla(); this.caja = new THREE.Box3(new THREE.Vector3(-0.4, -0.1, -f - 0.1), new THREE.Vector3(Math.max(a, 6.6) + 0.3, h + 0.2, pisoZ - 0.2));
  }
  /** Cuadrado del largo de la viga i. */
  private c2(i: number) { return this.dentro[i]!.reduce((s, j) => s + (j < 0 ? -this.q[~j]! : this.q[j]!), 0); }
  private largo(i: number) { return Math.sqrt(this.c2(i)); }
  private talla() { this.fichas.forEach((f, i) => { f.fuera = !this.dentro[i]!.length; if (f.fuera) { f.lugar = null; return; } const l = this.largo(i), p = this.palos[i]!; if (p.userData.l !== l) { p.userData.l = l; p.geometry.dispose(); p.geometry = new THREE.BoxGeometry(l, G, G); } f.radio = Math.max(2.6, l / 2 + 0.1); }); }
  ranuras() { const [a, f, h] = this.o.cuarto; return [new THREE.Vector3(3, 0.2, ESC), new THREE.Vector3(0, 0.2, ESC + 3), new THREE.Vector3(a / 2, h / 2, -f / 2)]; }
  sitio(i: number, r: number) {
    const l = this.largo(i) / 2; if (r === 0) return { p: new THREE.Vector3(l, G / 2 + 0.06, ESC) };
    if (r === 1) return { p: new THREE.Vector3(0, G / 2 + 0.06, ESC + l), q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2) };
    return { p: this.dir.clone().multiplyScalar(l), q: new THREE.Quaternion().setFromUnitVectors(EJEX, this.dir) };
  }
  protected override extra() { return this.dentro; }
  protected override ponExtra(x: unknown) { if (Array.isArray(x)) { this.dentro = structuredClone(x) as number[][]; this.talla(); } }
  protected override pone(i: number, r: number | null) { if (r === 2 && this.fichas[i]!.lugar !== 2) this.pruebas++; super.pone(i, r); }
  private brazos() { const a = this.enRanura(0), b = this.enRanura(1); return a !== null && b !== null && !this.arrastre ? ([a, b] as const) : null; }
  private une() { const b = this.brazos(); if (!b) return; const [i, j] = b; this.dentro[i] = [...this.dentro[i]!, ...this.dentro[j]!]; this.dentro[j] = []; this.fichas[i]!.lugar = null; this.talla(); this.elegida = i; this.movidas++; vibra(20); this.ctx.jugada(); }
  /** La viga larga es la hipotenusa y la corta un cateto: queda el otro cateto. */
  private resta() { const b = this.brazos(); if (!b || !this.o.resta || this.c2(b[0]) === this.c2(b[1])) return; const [i, j] = this.c2(b[0]) > this.c2(b[1]) ? b : [b[1], b[0]]; this.dentro[i] = [...this.dentro[i]!, ...this.dentro[j]!.map((x) => ~x)]; this.dentro[j] = []; this.fichas[i]!.lugar = null; this.talla(); this.elegida = i; this.movidas++; vibra(20); this.ctx.jugada(); }
  private separa() { const i = this.elegida; if (i === null || this.dentro[i]!.length < 2) return; for (const x of this.dentro[i]!) { const j = x < 0 ? ~x : x; if (j !== i) this.dentro[j] = [j]; } this.dentro[i] = [i]; this.fichas[i]!.lugar = null; this.talla(); this.movidas++; vibra(12); this.ctx.jugada(); }
  override mandos(): Mando[] {
    const i = this.elegida, junta = i !== null && this.dentro[i]!.length > 1;
    return [
      { tipo: 'boton', id: 'une', texto: 'Unir', principal: true, apagado: !this.brazos(), pulsa: () => this.une() },
      ...(this.o.resta ? [{ tipo: 'boton', id: 'resta', texto: 'Restar', principal: true, apagado: !this.brazos() || this.c2(this.enRanura(0)!) === this.c2(this.enRanura(1)!), pulsa: () => this.resta() } as Mando] : []),
      { tipo: 'boton', id: 'cuarto', texto: 'Al cuarto', apagado: i === null || this.fichas[i]!.lugar === 2, pulsa: () => { if (this.elegida !== null) this.pone(this.elegida, 2); } },
      { ...this.devuelve(), id: 'devuelve', ...(junta && this.fichas[i!]!.lugar === null ? { texto: 'Separar', apagado: false, pulsa: () => this.separa() } : {}) } as Mando,
    ];
  }
  override tecla(k: string, mayus = false) { if (k === 'Enter' || k === 'u') { this.une(); return true; } if (k === ' ') { if (this.elegida !== null) this.pone(this.elegida, 2); return true; } if (k === 's') { this.separa(); return true; } if (k === 'r' && this.o.resta) { this.resta(); return true; } return super.tecla(k, mayus); }
  protected override rotulo(i: number) { return { texto: nombre(this.c2(i)), sube: this.fichas[i]!.lugar === null ? 0 : 0.5 }; }
  protected override cuadro(dt: number) {
    const b = this.brazos(); this.hipo.visible = !!b;
    if (b) { const x = this.largo(b[0]), z = this.largo(b[1]); this.hipo.scale.x = Math.hypot(x, z); this.hipo.position.set(x / 2, G / 2 + 0.06, ESC + z / 2); this.hipo.rotation.y = Math.atan2(z, x); this.hipo.material.opacity = 0.34 + 0.12 * Math.sin(this.reloj * 4); }
    // Para restar, la viga larga se recuesta desde la punta de la corta: marca en el otro brazo lo que queda.
    const d2 = b && this.o.resta ? Math.abs(this.c2(b[0]) - this.c2(b[1])) : 0; this.cateto.visible = this.apoyo.visible = d2 > 0;
    if (b && d2) { const enX = this.c2(b[0]) > this.c2(b[1]), c = Math.min(this.largo(b[0]), this.largo(b[1])), l = Math.sqrt(d2), x = enX ? l : c, z = enX ? c : l; this.cateto.scale.x = Math.hypot(x, z); this.cateto.position.set(x / 2, G + 0.16, ESC + z / 2); this.cateto.rotation.y = Math.atan2(z, x); this.apoyo.position.set(enX ? l : 0, G + 0.16, ESC + (enX ? 0 : l)); }
    this.marcas.forEach((m, r) => { m.visible = this.enRanura(r) === null && (this.arrastre?.ranura === r); });
    const d = this.enRanura(2), bien = d !== null && this.c2(d) === cuadrado(this.o); this.punta.material.color.set(bien ? '#1b8a5f' : '#f4b52e'); this.punta.scale.setScalar(this.arrastre?.ranura === 2 ? 1.5 : 1);
    if (this.fin >= 0) this.ctx.mesa.gira(-dt * 45, 0);
  }
  protected override masEtiquetas() {
    const [a, f, h] = this.o.cuarto, b = this.brazos(), e = [{ texto: String(a), en: new THREE.Vector3(a / 2, h + 0.3, -f), clase: 'meta' }, { texto: String(f), en: new THREE.Vector3(a + 0.35, 0.1, -f / 2), clase: 'meta' }, { texto: String(h), en: new THREE.Vector3(a + 0.1, h / 2, -f), clase: 'meta' }];
    if (b && this.cateto.visible) e.push({ texto: `Restar: ${nombre(Math.abs(this.c2(b[0]) - this.c2(b[1])))}`, en: this.apoyo.position.clone().add(new THREE.Vector3(0.2, 0.7, -0.3)), clase: 'mal' });
    if (b) e.push({ texto: (this.o.resta ? 'Unir: ' : '') + nombre(this.c2(b[0]) + this.c2(b[1])), en: this.hipo.position.clone().add(new THREE.Vector3(0.3, 0.6, 0.3)), clase: '' }); return e;
  }
  mensaje() {
    const d = this.enRanura(2), n = d === null ? 0 : this.c2(d), m = cuadrado(this.o);
    if (d !== null && n !== m) { const casi = Math.abs(Math.sqrt(n) - Math.sqrt(m)) < 0.45 ? 'Por muy poco: la' : 'La'; return { texto: `${casi} viga ${n < m ? 'no alcanza a llegar a' : 'se pasa de'} la esquina de arriba.`, alerta: true }; }
    if (this.brazos() && this.o.resta) return { texto: 'Únelas para sumar sus cuadrados, o réstalas: la larga se recuesta y queda el otro cateto.' };
    if (this.brazos()) return { texto: 'Únelas: queda una viga que va de una punta a la otra.' };
    if (this.fichas.some((f) => f.fuera)) return { texto: 'Puedes unir otra vez, o llevar la viga al cuarto.' };
    return { texto: 'Haz una viga que vaya de una bola amarilla a la otra. En la escuadra gris unes dos vigas en ángulo recto.' };
  }
  completo() { const d = this.enRanura(2); return !this.arrastre && d !== null && this.c2(d) === cuadrado(this.o); }
  cierre() { const n = this.pruebas; return { estrellas: (n <= 1 ? 3 : n <= 3 ? 2 : 1) as 1 | 2 | 3, dato: n === 1 ? 'Calzó a la primera' : `${n} pruebas en el cuarto` }; }
}
export const fichaViga: FichaReto = {
  id: 'viga', nombre: 'La viga diagonal', que: 'Fabrica una viga que vaya de una esquina del piso a la esquina opuesta del techo.',
  tema: 'Teorema de Pitágoras', objetivo: 'Usar Pitágoras dos veces en el espacio y ver que se suman los cuadrados.',
  error: 'Sumar los largos en vez de los cuadrados.', companero: 'Por qué la diagonal del cuarto se saca en dos pasos: primero el piso y después la altura.',
  idea: (v) => OBRAS[v]!.idea,
  controles: {
    dedo: ['Arrastra dos vigas a los brazos de la escuadra gris y toca Unir.', 'La viga nueva se puede volver a unir con otra.', 'Llévala al cuarto para probarla. Separar la deshace.', 'Arrastra el fondo para girar la vista. Con dos dedos acercas.'],
    raton: ['Arrastra las vigas, o escógelas con las teclas 1 a 6.', 'Las flechas las pasan de un brazo a otro. Enter une las dos.', 'Espacio lleva la viga al cuarto. La S la separa.', 'Arrastra el fondo o usa el botón derecho para girar la vista. La rueda acerca.'],
  },
  muestra: JSON.stringify({ l: [null, null, 1, 0, null], t: 0, x: [[0], [1], [2], [3], [4]] }),
  novedad: (v) => [, , , , , 'Hay vigas que miden una raíz, como √6. Su cuadrado es fácil: 6.', 'Ahora también puedes restar: la viga larga hace de hipotenusa, la corta de cateto, y te queda el otro cateto.', 'Aquí hay raíces, y vas a necesitar unir y restar.'][v],
  dificiles: 5,
  versiones: OBRAS.map((o) => o.nombre), crea: (c, v) => new RetoViga(c, OBRAS[v]!),
};
