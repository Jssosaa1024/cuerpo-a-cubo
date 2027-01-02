import * as THREE from 'three';
import { bloque, pinta, plano, RetoFichas } from '../../taller/fichas.ts';
import { COLORES, suave, type Contexto, type FichaReto } from '../../taller/reto.ts';
import { barras, cargada, ganchos, libres, momento, MOVILES, peso, quieto, type Barra, type Cargas, type Movil } from './logica.ts';

const PASO = 1.05, CUERDA = 1.25;
const grueso = (w: number) => (w < 0 ? 0.5 : 0.34 + 0.085 * Math.min(w, 7)), signo = (w: number) => String(w).replace('-', '−');
interface Vara { b: Barra; g: THREE.Group; palo: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>; ang: number; centro: THREE.Vector3; cuerdas: THREE.Mesh[] }

class RetoMovil extends RetoFichas {
  caja: THREE.Box3; mirada = { yaw: 0.22, pitch: 0.08 };
  private m: Movil; private varas: Vara[] = []; private puntas: THREE.Vector3[] = []; private quietas: { en: number; g: THREE.Group }[] = []; private aros: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  constructor(ctx: Contexto, m: Movil) {
    super(ctx); this.m = m; this.alcance = 1.3;
    const cuerda = () => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1, 6), pinta('#1d2742')); this.grupo.add(c); return c; };
    for (const b of barras(m.arbol)) {
      const g = new THREE.Group(), izq = Math.min(0, ...b.ramas.map((r) => r.pos)), der = Math.max(0, ...b.ramas.map((r) => r.pos)), largo = (der - izq) * PASO + 0.3;
      const palo = new THREE.Mesh(new THREE.BoxGeometry(largo, 0.2, 0.26), pinta('#1d2742')); palo.position.x = ((der + izq) / 2) * PASO; palo.castShadow = true; g.add(palo);
      for (let i = izq; i <= der; i++) if (i) g.add(bloque(0.07, 0.24, 0.3, plano('#fff4dc'), i * PASO)); // cada marca es un paso de distancia
      const nudo = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), pinta('#f4b52e')); nudo.position.y = 0.05; g.add(nudo); this.grupo.add(g);
      this.varas.push({ b, g, palo, ang: 0, centro: new THREE.Vector3(), cuerdas: [cuerda(), ...b.ramas.map(cuerda)] });
    }
    for (const _ of ganchos(m.arbol)) { const a = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 10, 30), plano('#8a93a8')); this.aros.push(a); this.grupo.add(a); }
    for (const f of m.fijas ?? []) {
      const g = new THREE.Group(), r = grueso(f.pesa); g.add(bloque(r * 1.7, r * 1.5, r * 1.7, pinta('#5b6682'), 0, -r * 0.13)); g.children[0]!.castShadow = true; this.grupo.add(g); this.quietas.push({ en: f.en, g });
    }
    m.pesas.forEach((w, i) => {
      if (w < 0) {
        const g = new THREE.Group(), r = grueso(w), b = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), pinta('#f07ba6', { roughness: 0.35 })), nudo = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.18, 12), pinta('#f07ba6'));
        b.scale.y = 1.15; nudo.position.y = -r * 1.15 - 0.04; g.add(b, nudo, bloque(0.035, 0.5, 0.035, pinta('#1d2742'), 0, -r * 1.15 - 0.34)); this.nueva(g, r * 1.35); return;
      }
      const g = new THREE.Group(), r = grueso(w), c = pinta(COLORES[i % 8]!), cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.86, r, r * 1.5, 32), c), asa = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.05, 10, 24), pinta('#1d2742'));
      cuerpo.position.y = -r * 0.75; asa.position.y = 0.12; g.add(cuerpo, asa); g.children.forEach((o) => (o.position.y += r * 0.62)); this.nueva(g, r * 1.1);
    });
    this.coloca(1);
    const caja = new THREE.Box3().setFromPoints([...this.puntas, ...this.varas.flatMap((v) => v.b.ramas.map((r) => v.centro.clone().setX(v.centro.x + r.pos * PASO)))]);
    this.caja = new THREE.Box3(new THREE.Vector3(caja.min.x - 0.7, caja.min.y - 1.7, -0.6), new THREE.Vector3(caja.max.x + 0.7, m.pesas.some((w) => w < 0) ? 1.7 : 0.9, 0.6));
    this.grupo.add(bloque(2.2, 0.16, 0.8, pinta('#fbf3df'), 0, 0.95));
  }
  private fija(g: number) { return this.m.fijas?.find((f) => f.en === g); }
  protected override acepta(_i: number, r: number) { return !this.fija(r); }
  private cargas(): Cargas { return ganchos(this.m.arbol).map((_, g) => { const q = this.fija(g); if (q) return q.pesa; const i = this.enRanura(g); return i === null ? null : this.m.pesas[i]!; }); }
  /** Posición de cada barra y de cada gancho con la inclinación de este momento. */
  private coloca(k: number) {
    const c = this.cargas();
    const pinta1 = (b: Barra, desde: THREE.Vector3, cuerda: THREE.Mesh) => {
      const v = this.varas.find((x) => x.b === b)!, m = momento(b, c), meta = -Math.sign(m) * Math.min(0.42, 0.13 + 0.016 * Math.abs(m)) * (m ? 1 : 0);
      v.ang += (meta - v.ang) * k; v.centro.copy(desde).add(new THREE.Vector3(0, -CUERDA * (b.baja ?? 1), 0)); if (b === this.m.arbol) v.centro.set(0, 0, 0);
      this.tensa(cuerda, desde, v.centro); v.g.position.copy(v.centro); v.g.rotation.z = v.ang;
      const llena = cargada(b, c); v.palo.material.color.set(llena && !m ? '#1b8a5f' : '#1d2742');
      b.ramas.forEach((r, j) => {
        const p = v.centro.clone().add(new THREE.Vector3(r.pos * PASO, 0, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), v.ang)), hilo = v.cuerdas[j + 1]!;
        if (typeof r.de === 'number') { const i = this.enRanura(r.de); hilo.visible = i === null || this.m.pesas[i]! > 0; const q = p.clone().add(new THREE.Vector3(0, -0.75, 0)); this.puntas[r.de] = q; this.tensa(hilo, p, q); this.aros[r.de]!.position.copy(q).y -= 0.3; }
        else { hilo.visible = false; pinta1(r.de, p, this.varas.find((x) => x.b === r.de)!.cuerdas[0]!); }
      });
    };
    pinta1(this.m.arbol, new THREE.Vector3(0, 0.9, 0), this.varas[0]!.cuerdas[0]!);
  }
  private tensa(c: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) { c.position.copy(a).lerp(b, 0.5); c.scale.y = a.distanceTo(b); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(b).normalize()); }
  ranuras() { return this.puntas.map((p) => p.clone().add(new THREE.Vector3(0, -0.4, 0))); }
  sitio(i: number, r: number) { const w = this.m.pesas[i]!; if (w < 0) return { p: this.puntas[r]!.clone().add(new THREE.Vector3(0, 0.75 + 0.55 + grueso(w) * 1.15, 0.3)) }; return { p: this.puntas[r]!.clone().add(new THREE.Vector3(0, -grueso(this.m.pesas[i]!) * 0.62 - 0.12, 0)) }; }
  protected override rotulo(i: number) { return { texto: signo(this.m.pesas[i]!) }; }
  protected override masEtiquetas() { return (this.m.fijas ?? []).map((f) => ({ texto: this.fin >= 0 ? `${f.oculta} = ${f.pesa}` : f.oculta ?? String(f.pesa), en: this.puntas[f.en]!.clone().add(new THREE.Vector3(0, -0.85, 0.5)), clase: this.fin >= 0 ? 'bien' : 'meta' })); }
  protected override cuadro(dt: number) {
    this.coloca(suave(dt, 7)); if (this.fin >= 0) this.varas[0]!.g.position.y = 0;
    for (const q of this.quietas) q.g.position.copy(this.puntas[q.en]!).add(new THREE.Vector3(0, -0.75, 0));
    this.aros.forEach((a, r) => { const sobre = this.arrastre?.ranura === r; a.visible = this.enRanura(r) === null && !this.fija(r); a.material.color.set(sobre ? '#f4b52e' : this.elegida !== null ? '#2c4bd8' : '#8a93a8'); a.scale.setScalar(sobre ? 1.35 : 1); });
    if (this.fin >= 0) this.ctx.mesa.gira(Math.cos(this.fin * 1.3) * dt * 40, 0);
  }
  mensaje() {
    const c = this.cargas(), b = barras(this.m.arbol), vacios = c.filter((x) => x === null).length, bien = b.filter((x) => cargada(x, c) && !momento(x, c)).length;
    const todas = `las ${b.length === 2 ? 'dos' : 'tres'} barras queden derechas`, x = this.m.fijas?.length ?? 0;
    if (vacios === libres(this.m).length) return { texto: x === 1 ? `No se sabe cuánto pesa x. Llena los ganchos hasta que ${todas}.` : x ? `Las dos pesas x valen lo mismo. Llena los ganchos hasta que ${todas}.` : this.m.pesas.some((w) => w < 0) ? `El globo jala hacia arriba. Llena los ganchos hasta que ${todas}.` : `Cuelga una pesa en cada gancho hasta que ${todas}. Sobran pesas.` };
    if (!vacios) return { texto: bien ? `${bien} de ${b.length} barras quedaron derechas.` : 'Todavía no hay ninguna barra derecha.', alerta: true };
    return { texto: `${vacios === 1 ? 'Falta un gancho' : `Faltan ${vacios} ganchos`}. ${bien ? `Barras derechas: ${bien} de ${b.length}.` : 'La barra baja del lado que jala más.'}` };
  }
  completo() { return !this.arrastre && quieto(this.m, this.cargas()); }
  cierre() { const n = libres(this.m).length, m = this.movidas; return { estrellas: (m <= n + 1 ? 3 : m <= n * 3 ? 2 : 1) as 1 | 2 | 3, dato: `${m} pesas colgadas` }; }
  /** Para las pruebas: cuánto pesa cada rama. */
  pesos() { return this.m.arbol.ramas.map((r) => peso(r.de, this.cargas())); }
}
export const fichaMovil: FichaReto = {
  id: 'movil', nombre: 'El móvil gigante', que: 'Cuelga pesas hasta que todas las barras queden derechas.',
  tema: 'Ecuaciones', objetivo: 'Plantear una ecuación por barra: peso por distancia debe dar lo mismo a los dos lados.',
  error: 'Creer que se equilibra poniendo el mismo peso a cada lado, sin mirar la distancia.', companero: 'Por dónde empezar: la barra de más abajo tiene menos incógnitas, y después cuenta como una sola pesa.',
  idea: (v) => MOVILES[v]!.idea,
  controles: {
    dedo: ['Arrastra una pesa hasta un gancho, o toca la pesa y luego el gancho.', 'Si el gancho está ocupado, las dos pesas se cambian.', 'Cada marca de la barra es un paso de distancia.', 'Arrastra el fondo para girar la vista. Con dos dedos acercas.'],
    raton: ['Arrastra una pesa, o escógela con las teclas 1 a 8.', 'Las flechas pasan la pesa de un gancho a otro. Suprimir la devuelve.', 'Cada marca de la barra es un paso de distancia.', 'Arrastra el fondo o usa el botón derecho para girar la vista. La rueda acerca.'],
  },
  muestra: JSON.stringify({ l: [2, 0, null, null, null, 1], t: 0, x: 0 }),
  novedad: (v) => [, , , , , 'El globo jala hacia arriba. Un peso de −3 levanta su lado en vez de bajarlo.', 'Una pesa ya está colgada y no dice cuánto pesa. Averígualo con su propia barra.', 'Hay dos pesas x, y valen lo mismo. Una barra te dice cuánto, y la otra te obliga a usarlo.'][v],
  dificiles: 5,
  versiones: MOVILES.map((m) => m.nombre), crea: (c, v) => new RetoMovil(c, MOVILES[v]!),
};
