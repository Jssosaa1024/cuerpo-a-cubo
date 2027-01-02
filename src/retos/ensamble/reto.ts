import * as THREE from 'three';
import { claveGiro, compone, cuartoDeVuelta, GIROS, transforma, type Giro, type Poliedro, type V3 } from '../../geo/entero.ts';
import { COLORES, suave, vibra, type Contexto, type FichaReto, type Mando, type Paso, type Punto, type RetoVivo } from '../../taller/reto.ts';
import { centroide, malla } from './malla.ts';
import { reparte, revisa, ROMPECABEZAS, type Rompecabezas } from './rompecabezas.ts';

const E = 1 / 6, INDICE = new Map(GIROS.map((g, i) => [claveGiro(g), i]));
const cuaternio = (g: Giro) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().set(...g[0], 0, ...g[1], 0, ...g[2], 0, 0, 0, 0, 1));
const CUATERNIOS = GIROS.map(cuaternio);

interface Pieza {
  poliedro: Poliedro; giro: number; puesta: boolean; centro: THREE.Vector3; radio: number;
  malla: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>; borde: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  q: THREE.Quaternion; pos: THREE.Vector3; escala: number; dentro: number;
}

class Ensamble implements RetoVivo {
  grupo = new THREE.Group();
  caja: THREE.Box3;
  mirada = { yaw: 0.52, pitch: 0.42 };
  enBandeja: number;
  piezas: Pieza[]; private r: Rompecabezas; private ctx: Contexto;
  private elegida: number | null = null; private sobreP: number | null = null;
  private arrastre: { id: number; antes: boolean; punto: THREE.Vector3 } | null = null;
  private libre = false; private estado; private movidas = 0; private reloj = 0; private fin = -1;
  private marco = new THREE.Group(); private matMarco = new THREE.MeshStandardMaterial({ color: '#1d2742', roughness: 0.4 });

  constructor(ctx: Contexto, r: Rompecabezas) {
    this.ctx = ctx; this.r = r;
    this.caja = new THREE.Box3().setFromPoints(r.objetivo.vertices.map((v) => new THREE.Vector3(...v).multiplyScalar(E * 1.06)));
    this.piezas = reparte(r, Math.floor(Math.random() * 2 ** 31)).map(({ poliedro, giro }, i) => {
      const g = malla(poliedro), c = centroide(poliedro);
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: COLORES[i % 8]!, roughness: 0.55, flatShading: true }));
      m.castShadow = m.receiveShadow = true;
      const borde = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#1d2742', side: THREE.BackSide }));
      borde.scale.setScalar(1.055); borde.position.copy(c).multiplyScalar(-0.055); m.add(borde); this.grupo.add(m);
      g.computeBoundingSphere();
      const k = INDICE.get(claveGiro(giro))!;
      return { poliedro, giro: k, puesta: false, centro: c, radio: Math.max(...poliedro.vertices.map((v) => new THREE.Vector3(...v).multiplyScalar(E).distanceTo(c))), malla: m, borde, q: CUATERNIOS[k]!.clone(), pos: new THREE.Vector3(), escala: 0.01, dentro: 0 };
    });
    this.enBandeja = this.piezas.length;
    this.estado = revisa([], r.objetivo);
    this.haceMarco(); this.grupo.add(this.marco);
  }
  private haceMarco() {
    // Aristas del molde, un poco por fuera para que no tapen las piezas.
    const o = this.r.objetivo, c = centroide(o), r = 0.024, v = o.vertices.map((p) => new THREE.Vector3(...p).multiplyScalar(E).sub(c).multiplyScalar(1.035).add(c)), vistas = new Set<string>();
    for (const p of v) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), this.matMarco); b.position.copy(p); this.marco.add(b); }
    for (const cara of o.caras) cara.forEach((i, k) => {
      const j = cara[(k + 1) % cara.length]!, id = [i, j].sort().join(); if (vistas.has(id)) return; vistas.add(id);
      const a = v[i]!, b = v[j]!, t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 10), this.matMarco); t.position.copy(a).lerp(b, 0.5); t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); this.marco.add(t);
    });
    const fondo = new THREE.Mesh(malla(o), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.42, side: THREE.BackSide, depthWrite: false }));
    fondo.renderOrder = -1; this.marco.add(fondo);
  }
  private calcula() {
    const p = this.piezas.filter((x) => x.puesta);
    this.estado = revisa(p.map((x) => ({ cuerpo: transforma(x.poliedro, GIROS[x.giro]!) })), this.r.objetivo);
    this.malas = new Set(p.filter((_, i) => this.estado.choca[i]).map((x) => this.piezas.indexOf(x)));
  }
  private malas = new Set<number>();
  private casilla(p: Punto) {
    const m = this.ctx.mesa, i = m.celdas.findIndex((c) => Math.abs(c.x - p.x) < m.celda / 2 && Math.abs(c.y - p.y) < m.celda / 2);
    return i >= 0 && this.piezas[i] && !this.piezas[i]!.puesta ? i : null;
  }
  private enCubo(p: Punto) {
    const h = new THREE.Raycaster(p.rayo.origin, p.rayo.direction).intersectObjects(this.piezas.filter((x) => x.puesta).map((x) => x.malla), false)[0];
    return h ? this.piezas.findIndex((x) => x.malla === h.object) : null;
  }
  private escoge(i: number | null) { if (this.elegida !== i) { this.elegida = i; if (i !== null) vibra(); this.ctx.refresca(); } }

  // De la bandeja se arrastra de una. Dentro del cubo hay que escogerla primero: así se puede girar la vista encima de ella.
  private candidata: number | null = null;
  abajo(p: Punto) {
    const b = this.casilla(p), c = b ?? this.enCubo(p);
    this.candidata = b !== null || (c !== null && c === this.elegida) ? c : null;
    return this.candidata !== null;
  }
  mueve(p: Punto) {
    const id = this.candidata!, m = this.ctx.mesa, x = this.piezas[id]!;
    if (!this.arrastre) { this.arrastre = { id, antes: x.puesta, punto: x.pos }; this.escoge(id); }
    const y = p.y - (p.tactil ? 52 : 0); // el dedo no tapa la pieza
    this.arrastre.punto = m.aDistancia(p.x, y, m.distancia() * 0.72);
    const c = m.enPixeles(new THREE.Vector3()), r = this.caja.max.length() / m.unidad(m.distancia());
    const cerca = Math.hypot(p.x - c.x, y - c.y) < r * 0.62;
    if (x.puesta !== cerca) { x.puesta = cerca; this.calcula(); if (cerca) vibra(12); this.ctx.refresca(); }
  }
  suelta() { this.arrastre = null; this.movidas++; this.ctx.jugada(); }
  cancela() { const a = this.arrastre; if (a) { this.piezas[a.id]!.puesta = a.antes; this.arrastre = null; this.calcula(); this.ctx.refresca(); } }
  toca(p: Punto) { this.escoge(this.casilla(p) ?? this.enCubo(p)); }
  sobre(p: Punto | null) { this.sobreP = p ? this.casilla(p) ?? this.enCubo(p) : null; }

  private cambia() { if (this.elegida === null) return; const p = this.piezas[this.elegida]!; p.puesta = !p.puesta; this.calcula(); this.movidas++; vibra(12); this.ctx.jugada(); }
  /** Ejes del cubo que ahora apuntan a la derecha, arriba y al frente de la pantalla. */
  private ejes() {
    const R = new THREE.Matrix4().makeRotationFromQuaternion(this.ctx.mesa.camara.quaternion.clone().invert()).elements;
    let mejor = GIROS[0]!, max = -Infinity;
    for (const g of GIROS) { let t = 0; for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) t += R[k * 4 + i]! * g[k]![i]!; if (t > max) { max = t; mejor = g; } }
    return (j: number, s = 1): V3 => [s * mejor[0][j]!, s * mejor[1][j]!, s * mejor[2][j]!];
  }
  bola = {
    gira: (dx: number, dy: number) => {
      if (this.elegida === null) return;
      this.libre = true;
      const c = this.ctx.mesa.camara, x = this.piezas[this.elegida]!, d = new THREE.Vector3(1, 0, 0).applyQuaternion(c.quaternion), a = new THREE.Vector3(0, 1, 0).applyQuaternion(c.quaternion);
      x.q.premultiply(new THREE.Quaternion().setFromAxisAngle(a, dx * 0.017)).premultiply(new THREE.Quaternion().setFromAxisAngle(d, dy * 0.017)).normalize();
    },
    suelta: () => {
      if (this.elegida === null || !this.libre) return;
      this.libre = false;
      const x = this.piezas[this.elegida]!; let mejor = 0, max = -1;
      CUATERNIOS.forEach((q, i) => { const d = Math.abs(q.dot(x.q)); if (d > max) { max = d; mejor = i; } });
      if (mejor !== x.giro) { x.giro = mejor; vibra(); this.calcula(); this.movidas++; this.ctx.jugada(); }
    },
    paso: (que: Paso) => {
      if (this.elegida === null) return;
      const e = this.ejes(), eje = { derecha: e(1), izquierda: e(1, -1), arriba: e(0, -1), abajo: e(0), ladeoIzq: e(2), ladeoDer: e(2, -1) }[que];
      const x = this.piezas[this.elegida]!; x.giro = INDICE.get(claveGiro(compone(cuartoDeVuelta(eje), GIROS[x.giro]!)))!;
      vibra(); this.calcula(); this.movidas++; this.ctx.jugada();
    },
  };
  mandos(): Mando[] {
    const p = this.elegida === null ? null : this.piezas[this.elegida]!;
    return [
      { tipo: 'bola', id: 'bola', color: p ? COLORES[this.elegida! % 8]! : null },
      { tipo: 'boton', id: 'meter', texto: !p ? 'Toca una pieza' : p.puesta ? 'Sacar' : 'Meter', principal: true, apagado: !p, pulsa: () => this.cambia() },
    ];
  }
  tecla(k: string, mayus: boolean) {
    const g: Record<string, Paso> = { ArrowLeft: 'izquierda', ArrowRight: 'derecha', ArrowUp: 'arriba', ArrowDown: 'abajo', q: 'ladeoIzq', e: 'ladeoDer' };
    if (g[k]) { this.bola.paso(g[k]); return true; }
    if (k === ' ' || k === 'Enter') { this.cambia(); return true; }
    if (k === 'Tab') { const n = this.piezas.length, i = this.elegida ?? (mayus ? 0 : -1); this.escoge((i + (mayus ? n - 1 : 1)) % n); return true; }
    const i = +k - 1; if (this.piezas[i]) { this.escoge(i); return true; }
    if (k === 'Escape') { this.escoge(null); return true; }
    return false;
  }
  mensaje() {
    if (this.malas.size) return { texto: this.estado.seSale ? `Esa pieza se sale de ${this.molde}. Gírala o sácala.` : 'Esas piezas se atraviesan. Gira una o sácala.', alerta: true };
    if (this.estado.lleno > 0) return { texto: `Llenaste ${this.fraccion(this.estado.lleno)} de ${this.molde}.` };
    return { texto: this.elegida === null ? `Escoge las piezas que llenan ${this.molde}. Sobran varias.` : `Gírala con la bola y arrástrala a ${this.molde}.` };
  }
  private get molde() { return this.r.molde ?? 'la caja'; }
  private fraccion(f: number) { return ['', '1/6', '1/3', '1/2', '2/3', '5/6'][Math.round(f * 6)] || 'una parte'; }
  completo() { return this.estado.completo && !this.arrastre && !this.libre; }
  cierre() { const n = this.piezas.filter((p) => p.puesta).length, m = this.movidas; return { estrellas: (m <= n * 5 ? 3 : m <= n * 10 ? 2 : 1) as 1 | 2 | 3, dato: `${m} movimientos` }; }
  celebra() { this.fin = 0; this.elegida = null; this.sobreP = null; }
  foto() { return JSON.stringify(this.piezas.map((p) => [p.giro, +p.puesta])); }
  pon(f: string) { (JSON.parse(f) as [number, number][]).forEach(([g, d], i) => { this.piezas[i]!.giro = g; this.piezas[i]!.puesta = !!d; }); this.calcula(); this.ctx.refresca(); }

  actualiza(dt: number) {
    this.reloj += dt; const m = this.ctx.mesa;
    if (this.fin >= 0) { this.fin += dt; m.gira(-dt * (40 + 700 * Math.exp(-this.fin * 2.2)), 0); }
    this.matMarco.color.set(this.fin >= 0 ? '#f4b52e' : '#1d2742');
    const dB = m.distancia() * 0.7, meta = new THREE.Vector3(), c = new THREE.Vector3();
    this.piezas.forEach((p, i) => {
      const el = this.elegida === i, dedo = this.arrastre?.id === i;
      let escala = (m.celda * m.unidad(dB) * (el ? 0.5 : this.sobreP === i ? 0.46 : 0.42)) / p.radio;
      if (p.puesta) { meta.set(0, 0, 0); escala = 1; }
      else if (dedo) { meta.copy(this.arrastre!.punto); escala = 0.7; }
      else { const k = m.celdas[i]; if (k) meta.copy(m.aDistancia(k.x, k.y, dB)); }
      // En la bandeja la pieza va pegada a la pantalla: no se atrasa cuando la cámara gira.
      const s = !p.puesta && !dedo && p.dentro < 0.02 && p.escala > 0.05 ? 1 : suave(dt, dedo && !p.puesta ? 45 : 16);
      p.pos.lerp(meta, s); p.escala += (escala - p.escala) * suave(dt, 18); p.dentro += ((p.puesta ? 1 : 0) - p.dentro) * suave(dt, 16);
      if (!(this.libre && el)) p.q.slerp(CUATERNIOS[p.giro]!, suave(dt, 18));
      p.malla.quaternion.copy(p.q); p.malla.scale.setScalar(p.escala);
      p.malla.position.copy(p.pos).sub(c.copy(p.centro).applyQuaternion(p.q).multiplyScalar(p.escala * (1 - p.dentro)));
      const mal = p.puesta && this.malas.has(i), t = p.malla.material;
      if (t.transparent !== mal) { t.transparent = mal; t.depthWrite = !mal; t.needsUpdate = true; }
      t.opacity = mal ? 0.62 : 1; t.emissive.set(mal ? '#ff1f1f' : '#000000'); t.emissiveIntensity = mal ? 0.35 + 0.2 * Math.sin(this.reloj * 7) : 0;
      p.borde.visible = el || dedo || this.sobreP === i; p.borde.material.color.set(mal ? '#c81414' : el || dedo ? '#1d2742' : '#8a93a8');
      p.malla.castShadow = p.puesta;
    });
  }
  quita() { this.grupo.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); }
}

export const fichaEnsamble: FichaReto = {
  id: 'piramides',
  nombre: 'La caja partida en tres',
  que: 'Escoge entre varias figuras las que llenan la caja y acomódalas.',
  tema: 'Volumen de la pirámide',
  objetivo: 'Explicar por qué una pirámide ocupa un tercio de su caja, aunque las tres piezas tengan formas distintas.',
  error: 'Creer que una pirámide ocupa la mitad de su caja, como un triángulo en su rectángulo.', companero: 'Cómo mirar una esquina de la caja y buscar qué pieza tiene la punta ahí.',
  idea: (v) => ROMPECABEZAS[v]!.idea,
  controles: {
    dedo: ['Toca una pieza para escogerla.', 'Desliza sobre la bola para girarla. Un toque en la flecha gira 90°.', 'Arrástrala a la caja, o pulsa Meter.', 'Arrastra el fondo para mirar alrededor. Con dos dedos acercas.'],
    raton: ['Clic en una pieza para escogerla, o las teclas 1 a 8.', 'Flechas para girarla, Q y E para ladearla, o arrastra la bola.', 'Arrástrala a la caja, o pulsa Espacio.', 'Arrastra el fondo o usa el botón derecho para mirar. La rueda acerca.'],
  },
  novedad: (v) => [, , , , , , 'Busca seis piezas iguales. Cada una se apoya en una cara del cubo.', 'El molde ya no es una caja: es medio cubo. Las fracciones se miden con la cuña, no con el cubo.', 'El molde es un prisma triangular. Las tres piezas que lo llenan no son iguales, pero ocupan lo mismo.'][v],
  dificiles: 6,
  versiones: ROMPECABEZAS.map((r) => r.nombre),
  crea: (ctx, v) => new Ensamble(ctx, ROMPECABEZAS[v]!),
};
