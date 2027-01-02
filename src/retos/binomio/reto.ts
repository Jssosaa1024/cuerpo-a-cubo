import * as THREE from 'three';
import { bloque, libera, pinta, plano } from '../../taller/fichas.ts';
import { suave, vibra, type Contexto, type FichaReto, type Mando, type Punto, type RetoVivo } from '../../taller/reto.ts';
import { completo, giros, mas, muestras, OBRAS, pisa, sitios, todos, vale, type Med, type Obra, type Puesto, type Trio } from './logica.ts';

const TINTE = ['#f2503b', '#2c4bd8', '#f4b52e', '#1b8a5f'];
type Caja = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
const letra = ([i, j]: Med) => { const a = i ? (i > 1 ? `${i}a` : 'a') : '', b = j ? `${Math.abs(j) > 1 ? Math.abs(j) : ''}b` : ''; return a && b ? `${a} ${j < 0 ? '−' : '+'} ${b}` : a || b; };
class RetoBinomio implements RetoVivo {
  grupo = new THREE.Group(); caja: THREE.Box3; mirada = { yaw: 0.62, pitch: 0.58 }; enBandeja: number;
  private o: Obra; private ctx: Contexto; private s: number[]; private puestas: Puesto[] = []; private giro: number[]; private tipo: number | null = null; private elegida = -1; private sobreI = -1; private cursor = 0;
  private bloques: Caja[] = []; private montones: Caja[]; private viva: Caja; private sombra: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; private marco = new THREE.Group(); private aristas: { m: THREE.Mesh; e: number; u: number; v: number }[] = []; private grises: Caja[] = [];
  private candidata: { t: number; i: number } | null = null; private arrastre: { t: number; m: Trio; en: THREE.Vector3; cae: Puesto | null; previa: string; sitios: Puesto[] } | null = null;
  private movidas = 0; private quieto = 0; private fin = -1; private aviso = ''; private recien = false;
  constructor(ctx: Contexto, o: Obra) {
    this.ctx = ctx; this.o = o; this.s = [...muestras(o)[0]!]; this.giro = o.tipos.map(() => 0); this.enBandeja = o.tipos.length;
    const t = this.talla(o.molde); this.caja = new THREE.Box3(new THREE.Vector3(-0.5, -0.3, -0.5), new THREE.Vector3(t[0]! + 0.5, t[1]! + 0.5, t[2]! + 0.5));
    for (let e = 0; e < 3; e++) for (const u of [0, 1]) for (const v of [0, 1]) { const m = bloque(1, 1, 1, pinta('#1d2742')); this.aristas.push({ m, e, u, v }); this.marco.add(m); }
    const piso = bloque(1, 0.14, 1, pinta('#fbf3df')); piso.receiveShadow = true; piso.userData.piso = true; this.marco.add(piso); this.grupo.add(this.marco);
    for (const _ of o.fijos ?? []) { const b = this.nuevo('#8a93a8'); this.grises.push(b); }
    this.montones = o.tipos.map((_, i) => this.nuevo(TINTE[i]!)); this.viva = this.nuevo('#ffffff'); this.viva.visible = false;
    this.sombra = bloque(1, 1, 1, plano('#2c4bd8', 0.32)); this.sombra.visible = false; this.grupo.add(this.sombra); this.viste(0, true);
  }
  private nuevo(c: string): Caja { const b = bloque(1, 1, 1, pinta(c, { roughness: 0.6 })); b.castShadow = b.receiveShadow = true; this.grupo.add(b); return b; }
  private talla(m: Trio) { return m.map((x) => vale(x, this.s)) as [number, number, number]; }
  private centro(q: { m: Trio; p: Trio }) { const t = this.talla(q.m), p = this.talla(q.p); return new THREE.Vector3(p[0] + t[0] / 2, p[1] + t[1] / 2, p[2] + t[2] / 2); }
  private hay(t: number) { return this.o.tipos[t]!.hay - this.puestas.filter((q) => q.t === t).length; }
  private forma(t: number) { const g = giros(this.o.tipos[t]!.m); return g[this.giro[t]! % g.length]!; }
  private gira1(t: number, m: Trio) { const g = giros(this.o.tipos[t]!.m), k = g.findIndex((x) => String(x) === String(m)); return g[(k + 1) % g.length]!; }
  nombra(t: number) {
    const m = this.o.tipos[t]!.m; if (this.o.numeros) return this.talla(m).join('×');
    const n = new Map<string, number>(); for (const x of m) n.set(letra(x), (n.get(letra(x)) ?? 0) + 1);
    return [...n].map(([l, k]) => (l.length > 2 ? `(${l.replaceAll(' ', '')})` : l) + ['', '', '²', '³'][k]!).join('');
  }
  private monton(p: Punto) { const m = this.ctx.mesa, i = m.celdas.findIndex((c) => Math.abs(c.x - p.x) < m.celda / 2 && Math.abs(c.y - p.y) < m.celda / 2); return i >= 0 && i < this.o.tipos.length ? i : -1; }
  private puesta(p: Punto) { const h = new THREE.Raycaster(p.rayo.origin, p.rayo.direction).intersectObjects(this.bloques.filter((b) => b.visible), false)[0]; return h ? this.bloques.indexOf(h.object as Caja) : -1; }
  /** Solo se levanta un bloque que no tenga otro encima. */
  private libre(i: number) { const q = this.puestas[i]!, s = muestras(this.o)[0]!, techo = vale(mas(q.p[1], q.m[1]), s); return !this.puestas.some((r) => r !== q && vale(r.p[1], s) > techo - 1e-6 && pisa(q, r, s, [0, 2])); }
  private cerca(l: Puesto[], x: number, y: number, tope: number) { let d = tope, n: Puesto | null = null; for (const q of l) { const c = this.ctx.mesa.enPixeles(this.centro(q)), e = Math.hypot(c.x - x, c.y - y); if (e < d) { d = e; n = q; } } return n; }
  private tope() { const m = this.ctx.mesa; return Math.max(64, (Math.min(...this.s) * 1.1) / m.unidad(m.distancia())); }
  private hecha() { this.recien = true; this.movidas++; this.aviso = ''; vibra(12); this.ctx.jugada(); }
  abajo(p: Punto) {
    this.recien = false;
    this.quieto = 0; const t = this.monton(p); if (t >= 0) { this.candidata = this.hay(t) > 0 ? { t, i: -1 } : null; return !!this.candidata; }
    const i = this.puesta(p); this.candidata = i >= 0 ? { t: this.puestas[i]!.t, i } : null; return i >= 0;
  }
  mueve(p: Punto) {
    const c = this.candidata; if (!c) return; this.quieto = 0;
    if (!this.arrastre) {
      if (c.i >= 0 && !this.libre(c.i)) { if (!this.aviso) { this.aviso = 'Ese bloque tiene otro encima. Quita primero el de arriba.'; this.ctx.refresca(); } return; }
      const previa = this.foto(), m = c.i >= 0 ? this.puestas[c.i]!.m : this.forma(c.t); if (c.i >= 0) this.puestas.splice(c.i, 1);
      this.arrastre = { t: c.t, m, en: new THREE.Vector3(), cae: null, previa, sitios: sitios(this.o, this.puestas, c.t, m) }; this.elegida = -1; this.tipo = c.t; this.aviso = ''; this.ctx.refresca();
    }
    const a = this.arrastre, y = p.y - (p.tactil ? 46 : 0), m = this.ctx.mesa, antes = a.cae; a.en = m.aDistancia(p.x, y, m.distancia() * 0.8); a.cae = this.monton({ ...p, y }) >= 0 ? null : this.cerca(a.sitios, p.x, y, this.tope() * 1.25);
    if (a.cae && a.cae !== antes) vibra(5);
  }
  suelta() { const a = this.arrastre; this.candidata = null; if (!a) return; this.arrastre = null; if (a.cae) this.puestas.push(a.cae); if (!a.cae && a.previa === this.foto()) { this.ctx.refresca(); return; } this.hecha(); }
  cancela() { const a = this.arrastre; this.arrastre = null; this.candidata = null; if (a) this.pon(a.previa); }
  toca(p: Punto) {
    this.quieto = 0; this.aviso = ''; const t = this.monton(p);
    if (t >= 0) { if (this.tipo === t && this.elegida < 0) this.giro[t] = this.giro[t]! + 1; this.tipo = t; this.elegida = -1; this.cursor = -1; vibra(); this.ctx.refresca(); return; }
    if (p.secundario) { const i = this.puesta(p); if (i >= 0) this.devuelve(i); return; }
    if (this.tipo !== null && this.elegida < 0 && this.hay(this.tipo) > 0) { const q = this.cerca(sitios(this.o, this.puestas, this.tipo, this.forma(this.tipo)), p.x, p.y, this.tope()); if (q) { this.puestas.push(q); this.hecha(); return; } }
    const i = this.puesta(p); this.elegida = i === this.elegida ? -1 : i; this.tipo = null; this.ctx.refresca();
  }
  larga(p: Punto) { const i = this.puesta(p); if (i >= 0) this.devuelve(i); }
  sobre(p: Punto | null) { this.sobreI = p ? this.puesta(p) : -1; }
  private devuelve(i: number) { if (!this.puestas[i]) return; if (!this.libre(i)) { this.aviso = 'Ese bloque tiene otro encima. Quita primero el de arriba.'; this.ctx.refresca(); return; } this.puestas.splice(i, 1); this.elegida = -1; this.hecha(); }
  private gira() {
    this.recien = false;
    const q = this.puestas[this.elegida];
    if (!q) { if (this.tipo === null) this.tipo = this.o.tipos.findIndex((_, t) => this.hay(t) > 0 && giros(this.o.tipos[t]!.m).length > 1); if (this.tipo >= 0) this.giro[this.tipo] = this.giro[this.tipo]! + 1; else this.tipo = null; this.cursor = -1; vibra(); this.ctx.refresca(); return; }
    if (!this.libre(this.elegida)) { this.aviso = 'Ese bloque tiene otro encima. Quita primero el de arriba.'; this.ctx.refresca(); return; }
    // Gira en su lugar si cabe; si no, vuelve a la bandeja ya girado.
    const m = this.gira1(q.t, q.m), resto = this.puestas.filter((r) => r !== q), c = this.ctx.mesa.enPixeles(this.centro(q)), n = this.cerca(sitios(this.o, resto, q.t, m), c.x, c.y, this.tope() * 1.6);
    this.puestas = resto; if (n) { this.puestas.push(n); this.elegida = this.puestas.length - 1; } else { this.elegida = -1; this.tipo = q.t; const g = giros(this.o.tipos[q.t]!.m); this.giro[q.t] = g.findIndex((x) => String(x) === String(m)); } this.hecha();
  }
  mandos(): Mando[] {
    const q = this.puestas[this.elegida], t = q ? q.t : this.tipo, uno = t !== null && giros(this.o.tipos[t]!.m).length < 2;
    return [{ tipo: 'boton', id: 'gira', texto: 'Girar', principal: true, apagado: uno, pulsa: () => this.gira() }, { tipo: 'boton', id: 'devuelve', texto: 'Devolver', apagado: !q, pulsa: () => this.devuelve(this.elegida) }];
  }
  private opciones() { return this.tipo !== null && this.hay(this.tipo) > 0 ? sitios(this.o, this.puestas, this.tipo, this.forma(this.tipo)) : []; }
  tecla(k: string) {
    this.recien = false;
    if (/^[1-4]$/.test(k) && this.o.tipos[+k - 1]) { this.tipo = +k - 1; this.elegida = -1; this.cursor = -1; this.ctx.refresca(); return true; }
    if (k === 'r') { this.gira(); return true; } if (k === 'Delete' || k === 'Backspace') { this.devuelve(this.elegida >= 0 ? this.elegida : this.puestas.length - 1); return true; }
    if (k === 'Escape') { this.elegida = -1; this.tipo = null; this.ctx.refresca(); return true; }
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[k], l = d || k === 'Enter' ? this.opciones() : []; if (!l.length) return false;
    if (d) { this.cursor = this.cursor < 0 ? 0 : (this.cursor + d + l.length) % l.length; return true; }
    this.puestas.push(l[Math.max(0, this.cursor) % l.length]!); this.cursor = -1; this.hecha(); return true;
  }
  etiquetas() {
    const m = this.ctx.mesa, [x, y, z] = this.talla(this.o.molde), n = (v: Med) => (this.o.numeros ? String(vale(v, this.s)) : letra(v)), M = this.o.molde;
    const e: { texto: string; en: THREE.Vector3; clase?: string }[] = [{ texto: n(M[0]), en: new THREE.Vector3(x / 2, -0.15, z + 0.45), clase: 'meta' }, { texto: n(M[2]), en: new THREE.Vector3(x + 0.5, -0.15, z / 2), clase: 'meta' }, { texto: n(M[1]), en: new THREE.Vector3(-0.3, y / 2, z), clase: 'meta' }];
    this.o.tipos.forEach((_, i) => { const k = m.celdas[i]; if (k) e.push({ texto: `${this.nombra(i)}: ${this.hay(i)}`, en: m.aDistancia(k.x, k.y + m.celda / 2 - 11, m.distancia() * 0.7), clase: this.tipo === i ? 'fuerte' : '' }); });
    if (this.o.fijos && !this.arrastre) e.push({ texto: 'b³', en: this.centro(this.o.fijos[0]!), clase: '' }); return e;
  }
  mensaje() {
    if (this.aviso) return { texto: this.aviso, alerta: true };
    const n = this.puestas.length, s = this.s, V = this.talla(this.o.molde).reduce((a, b) => a * b, 1), falta = V - todos(this.o, this.puestas).reduce((v, q) => v + this.talla(q.m).reduce((a, b) => a * b, 1), 0), nada = this.o.tipos.every((_, t) => this.hay(t) <= 0);
    if (!n) return { texto: this.o.fijos ? 'El cubo de lado a ya tiene un cubo gris de lado b. Llena lo que falta con los bloques de la bodega.' : this.o.numeros ? `Llena el cubo de lado ${s[0]! + s[1]!} sin dejar huecos. Sobran bloques.` : 'Llena el molde sin dejar huecos. Las medidas a y b cambian de largo, así que no sirve contarlas.' };
    if (nada) return { texto: 'Ya no quedan bloques y todavía hay huecos. Cambia alguno de lugar.', alerta: true };
    if (this.tipo !== null && this.elegida < 0 && this.hay(this.tipo) > 0 && !this.arrastre && !this.recien && !this.opciones().length) return { texto: `Ese bloque no cabe así. Gíralo o prueba otro.` };
    return { texto: this.o.numeros ? `Van ${Math.round(V - falta)} de ${Math.round(V)} cubitos.` : `${n === 1 ? 'Va 1 bloque' : `Van ${n} bloques`}. Mira qué hueco queda y qué medidas tiene.` };
  }
  completo() { return !this.arrastre && completo(this.o, this.puestas); }
  cierre() { const n = this.puestas.length, m = this.movidas; return { estrellas: (m <= n + 4 ? 3 : m <= n * 2 + 4 ? 2 : 1) as 1 | 2 | 3, dato: `${n} bloques en ${m} movimientos` }; }
  celebra() { this.fin = 0; this.elegida = -1; this.tipo = null; this.sobreI = -1; }
  foto() { return JSON.stringify(this.puestas); }
  pon(f: string) { this.puestas = JSON.parse(f) as Puesto[]; this.elegida = -1; this.aviso = ''; this.ctx.refresca(); }
  private ajusta(b: Caja, q: { m: Trio; p: Trio }, k: number, abre = 0) { const t = this.talla(q.m), M = this.talla(this.o.molde), c = this.centro(q); if (abre) c.add(new THREE.Vector3(c.x - M[0] / 2, 0, c.z - M[2] / 2).multiplyScalar(abre)).add(new THREE.Vector3(0, c.y * abre, 0)); b.scale.set(t[0] - 0.06, t[1] - 0.06, t[2] - 0.06); b.position.lerp(c, k); }
  private viste(dt: number, ya = false) {
    const M = this.talla(this.o.molde);
    for (const { m, e, u, v } of this.aristas) { const o = [0, 1, 2].filter((x) => x !== e) as [number, number], s = [0.055, 0.055, 0.055], p = [0, 0, 0]; s[e] = M[e]! + 0.055; p[e] = M[e]! / 2; p[o[0]] = u * M[o[0]]!; p[o[1]] = v * M[o[1]]!; m.scale.set(s[0]!, s[1]!, s[2]!); m.position.set(p[0]!, p[1]!, p[2]!); }
    const piso = this.marco.children.at(-1)!; piso.scale.set(M[0] + 0.7, 1, M[2] + 0.7); piso.position.set(M[0] / 2, -0.11, M[2] / 2);
    const abre = this.fin >= 0 ? 0.32 * Math.sin(Math.min(Math.PI, Math.max(0, this.fin - 0.3) * 0.9)) : 0;
    this.grises.forEach((b, i) => this.ajusta(b, this.o.fijos![i]!, 1, abre));
    while (this.bloques.length < this.puestas.length) { const b = this.nuevo('#ffffff'); this.bloques.push(b); }
    this.bloques.forEach((b, i) => {
      const q = this.puestas[i]; b.visible = !!q; if (!q) { b.userData.q = null; return; } const nueva = b.userData.q !== q; b.userData.q = q;
      b.material.color.set(TINTE[q.t]!); b.material.emissive.set('#ffffff'); b.material.emissiveIntensity = this.elegida === i ? 0.3 : this.sobreI === i ? 0.1 : 0; if (nueva) { this.ajusta(b, q, 1); b.position.y += 0.35; } this.ajusta(b, q, ya ? 1 : suave(dt, 22), abre);
    });
  }
  actualiza(dt: number) {
    const m = this.ctx.mesa, a = this.arrastre, base = muestras(this.o)[0]!; if (a) this.quieto = 0; else this.quieto += dt;
    // a y b cambian de largo cuando nadie toca nada: lo que solo calza por casualidad se nota.
    if (!this.o.numeros) { const t = this.fin >= 0 ? this.fin * 1.6 : Math.max(0, this.quieto - 1.6) * 0.9, k = suave(dt, 5), on = t > 0 ? 1 : 0; this.s[0]! += (base[0]! + on * 0.38 * Math.sin(t) - this.s[0]!) * k; this.s[1]! += (base[1]! - on * 0.34 * Math.sin(t * 1.3) - this.s[1]!) * k; }
    if (this.fin >= 0) { this.fin += dt; m.gira(-dt * 45, 0); }
    this.viste(dt); this.viva.visible = !!a; const l = !a && this.cursor >= 0 && this.fin < 0 ? this.opciones() : [], f = a ? a.cae : l[this.cursor] ?? null; this.sombra.visible = !!f;
    if (a) { const t = this.talla(a.m); this.viva.material.color.set(TINTE[a.t]!); this.viva.scale.set(t[0] - 0.06, t[1] - 0.06, t[2] - 0.06); if (a.cae) this.viva.position.lerp(this.centro(a.cae).add(new THREE.Vector3(0, 0.35, 0)), suave(dt, 30)); else this.viva.position.copy(a.en); }
    if (f) { const t = this.talla(f.m); this.sombra.scale.set(t[0] + 0.02, t[1] + 0.02, t[2] + 0.02); this.sombra.position.copy(this.centro(f)); }
    const dB = m.distancia() * 0.7, u = (m.celda * 0.66 * m.unidad(dB)) / (Math.max(...this.o.tipos.map((t) => Math.hypot(...this.talla(t.m)))) * 0.95);
    this.montones.forEach((b, i) => { const k = m.celdas[i]; b.visible = !!k && this.hay(i) > 0; if (!k) return; const t = this.talla(this.forma(i)), e = u * (this.tipo === i ? 1.13 : 1); b.scale.set(t[0] * e, t[1] * e, t[2] * e); b.position.copy(m.aDistancia(k.x, k.y - 8, dB)); b.castShadow = false; });
  }
  quita() { libera(this.grupo); }
}
export const fichaBinomio: FichaReto = {
  id: 'binomio', nombre: 'El cubo de a + b', que: 'Llena un molde con bloques de medidas a y b, sin dejar huecos.',
  tema: 'Binomio al cubo', objetivo: 'Ver (a + b)³ como un volumen y reconocer de dónde salen los términos 3a²b y 3ab².',
  error: 'Creer que (a + b)³ es a³ + b³: con esos dos cubos quedan seis huecos.', companero: 'Cómo leer las tres medidas de un hueco para saber qué bloque lo llena.',
  idea: (v) => OBRAS[v]!.idea,
  controles: {
    dedo: ['Arrastra un bloque al molde: cae y se pega al borde más cercano.', 'Girar cambia hacia dónde mira. Tocar dos veces el montón también.', 'También puedes tocar el montón y luego el lugar. Mantén oprimido un bloque para devolverlo.', 'Arrastra el fondo para girar la vista. Con dos dedos acercas.'],
    raton: ['Arrastra un bloque al molde: cae y se pega al borde más cercano.', 'Teclas 1 a 4 para escoger el montón y R para girar. Las flechas recorren los sitios y Enter lo pone.', 'Clic derecho sobre un bloque para devolverlo.', 'Arrastra el fondo o usa el botón derecho para girar la vista. La rueda acerca.'],
  },
  novedad: (v) => [, 'Ya no hay números: a y b cambian de largo mientras piensas. Solo sirve lo que calza siempre.', 'El molde es más alto: mide a + 2b. Van doce bloques.', 'Ahora hay unas tablas de medidas a, b y a + b. El cubo sale con solo cinco bloques.', 'El molde mide a de lado y ya tiene un cubo gris de lado b. Hay que llenar lo que falta: a³ − b³.'][v],
  muestra: JSON.stringify([{ t: 0, m: [[1, 0], [1, 0], [1, 0]], p: [[0, 0], [0, 0], [0, 0]] }, { t: 1, m: [[0, 1], [1, 0], [1, 0]], p: [[1, 0], [0, 0], [0, 0]] }, { t: 2, m: [[0, 1], [1, 0], [0, 1]], p: [[1, 0], [0, 0], [1, 0]] }]),
  versiones: OBRAS.map((o) => o.nombre), crea: (c, v) => new RetoBinomio(c, OBRAS[v]!),
};
