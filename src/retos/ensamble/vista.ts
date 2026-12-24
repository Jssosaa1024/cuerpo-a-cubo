import * as THREE from 'three';
import { GIROS, type Giro, type V3 } from '../../geo/entero.ts';
import { COLORES_PIEZAS, LADO, PALETA, type Estudio } from '../../escena/estudio.ts';
import type { EnsambleEstado } from './logica.ts';
import { centroide, malla } from './malla.ts';
import { PIEZAS } from './piezas.ts';

const matrizDe = (g: Giro) => new THREE.Matrix4().set(...g[0], 0, ...g[1], 0, ...g[2], 0, 0, 0, 0, 1);
const cuaternio = (g: Giro) => new THREE.Quaternion().setFromRotationMatrix(matrizDe(g));
const suave = (dt: number, k: number) => 1 - Math.exp(-k * dt);

interface PiezaVista {
  malla: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  borde: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  giro: THREE.Quaternion; pos: THREE.Vector3; escala: number; dentro: number; centro: THREE.Vector3;
}

export class VistaEnsamble {
  grupo = new THREE.Group();
  marco = new THREE.Group();
  piezas: PiezaVista[];
  elegida: number | null = null;
  /** Pieza en el dedo y punto de la escena donde está. */
  arrastre: { id: number; punto: THREE.Vector3 } | null = null;
  retiradas = new Set<number>();
  yaw = -0.52; pitch = 0.42;
  private miraActual = new THREE.Quaternion();
  private matMarco = new THREE.MeshStandardMaterial({ color: PALETA.tinta, roughness: 0.4 });
  private reloj = 0; private triunfo = -1;
  private estudio: Estudio; private estado: EnsambleEstado;
  private choca = new Set<number>();

  constructor(estudio: Estudio, estado: EnsambleEstado) {
    this.estudio = estudio; this.estado = estado;
    this.piezas = estado.piezas.map((p, i) => {
      const geo = malla(PIEZAS[p.tipo]);
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: COLORES_PIEZAS[i % COLORES_PIEZAS.length]!, roughness: 0.55, flatShading: true }));
      m.castShadow = m.receiveShadow = true;
      const borde = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: PALETA.tinta, side: THREE.BackSide }));
      const c = centroide(PIEZAS[p.tipo]);
      borde.scale.setScalar(1.055); borde.position.copy(c).multiplyScalar(-0.055); borde.visible = false;
      m.add(borde);
      this.grupo.add(m);
      return { malla: m, borde, giro: cuaternio(p.giro), pos: new THREE.Vector3(0, -8, 0), escala: 0.2, dentro: 0, centro: c };
    });
    this.haceMarco();
    this.grupo.add(this.marco);
    estudio.escena.add(this.grupo);
  }
  private haceMarco() {
    const h = LADO / 2 + 0.035, r = 0.026;
    const barra = new THREE.CylinderGeometry(r, r, h * 2, 10), bola = new THREE.SphereGeometry(0.06, 16, 12);
    for (const eje of [0, 1, 2]) for (const a of [-h, h]) for (const b of [-h, h]) {
      const m = new THREE.Mesh(barra, this.matMarco), p = [a, a, b]; p[eje] = 0;
      if (eje === 0) { p[1] = a; p[2] = b; m.rotation.z = Math.PI / 2; } else if (eje === 1) { p[0] = a; p[2] = b; } else { p[0] = a; p[1] = b; m.rotation.x = Math.PI / 2; }
      m.position.set(p[0]!, p[1]!, p[2]!); this.marco.add(m);
    }
    for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(bola, this.matMarco); m.position.set(i & 1 ? h : -h, i & 2 ? h : -h, i & 4 ? h : -h); this.marco.add(m); }
    const fondo = new THREE.Mesh(new THREE.BoxGeometry(LADO, LADO, LADO), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.3, side: THREE.BackSide, depthWrite: false }));
    fondo.renderOrder = -1;
    this.marco.add(fondo);
  }
  private mira() {
    return new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), this.pitch)
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw));
  }
  /** Ejes del cubo que en este momento apuntan a la derecha, arriba y hacia el jugador. */
  ejesDePantalla(): { derecha: V3; arriba: V3; frente: V3 } {
    const R = new THREE.Matrix4().makeRotationFromQuaternion(this.mira()).elements;
    let mejor = GIROS[0]!, max = -Infinity;
    for (const p of GIROS) { // traza de R·P
      let t = 0;
      for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) t += R[k * 4 + i]! * p[k]![i]!;
      if (t > max) { max = t; mejor = p; }
    }
    const col = (j: number): V3 => [mejor[0][j]!, mejor[1][j]!, mejor[2][j]!];
    return { derecha: col(0), arriba: col(1), frente: col(2) };
  }
  gira(dx: number, dy: number) {
    this.yaw += dx; this.pitch = Math.max(-1.3, Math.min(1.3, this.pitch + dy));
  }
  /** Pieza puesta en el cubo que hay bajo un píxel. */
  tocaPuesta(x: number, y: number): number | null {
    const d = this.estudio.disp, r = new THREE.Raycaster();
    r.setFromCamera(new THREE.Vector2((x / d.ancho) * 2 - 1, 1 - (y / d.alto) * 2), this.estudio.camara);
    const puestas = this.estado.piezas.filter((p) => p.puesta).map((p) => this.piezas[p.id]!.malla);
    const hit = r.intersectObjects(puestas, false)[0];
    return hit ? this.piezas.findIndex((p) => p.malla === hit.object) : null;
  }
  tocaBandeja(x: number, y: number): number | null {
    const d = this.estudio.disp;
    const i = d.celdas.findIndex((c) => Math.abs(c.x - x) < d.celda / 2 && Math.abs(c.y - y) < d.celda / 2);
    return i < 0 || !this.estado.piezas[i] || this.estado.piezas[i]!.puesta || this.retiradas.has(i) ? null : i;
  }
  marcaChoques(choca: Set<number>) { this.choca = choca; }
  celebra() { this.triunfo = 0; this.elegida = null; }

  actualiza(dt: number) {
    this.reloj += dt;
    if (this.triunfo >= 0) {
      this.triunfo += dt;
      this.yaw += dt * (0.35 + 7 * Math.exp(-this.triunfo * 2.2));
      this.pitch += (0.42 - this.pitch) * suave(dt, 4);
    }
    this.miraActual.slerp(this.mira(), suave(dt, 26));
    this.marco.quaternion.copy(this.miraActual);
    const salto = this.triunfo >= 0 ? 1 + 0.12 * Math.sin(Math.min(this.triunfo * 9, Math.PI)) : 1;
    this.marco.scale.setScalar(salto);
    this.matMarco.color.set(this.triunfo >= 0 ? PALETA.mostaza : PALETA.tinta);

    const e = this.estudio, u = e.unidadesPorPixel(e.zBandeja), enBandeja = (e.disp.celda * u) / (LADO * 1.72);
    const meta = new THREE.Vector3(), q = new THREE.Quaternion(), c = new THREE.Vector3();
    this.estado.piezas.forEach((p, i) => {
      const v = this.piezas[i]!, elegida = this.elegida === i, enDedo = this.arrastre?.id === i;
      const fuera = this.retiradas.has(i);
      let escala = enBandeja * (elegida ? 1.12 : 1);
      if (p.puesta) { meta.set(0, 0, 0); escala = salto; }
      else if (enDedo) { meta.copy(this.arrastre!.punto); escala = 0.75; }
      else { const k = e.disp.celdas[i]!; meta.copy(e.enPantalla(k.x, k.y - (elegida ? 5 : 0), e.zBandeja)); if (fuera) escala = 0.0001; }
      const s = suave(dt, enDedo && !p.puesta ? 40 : 15);
      v.pos.lerp(meta, s);
      v.escala += (escala - v.escala) * s;
      v.dentro += ((p.puesta ? 1 : 0) - v.dentro) * s;
      v.giro.slerp(cuaternio(p.giro), suave(dt, 16));
      q.copy(this.miraActual).multiply(v.giro);
      v.malla.quaternion.copy(q);
      v.malla.scale.setScalar(v.escala);
      // Fuera del cubo la pieza se centra por su propio peso; dentro, por el centro del cubo.
      v.malla.position.copy(v.pos).sub(c.copy(v.centro).applyQuaternion(q).multiplyScalar(v.escala * (1 - v.dentro)));
      v.malla.visible = !fuera || v.escala > 0.01;
      const mal = p.puesta && this.choca.has(i), mat = v.malla.material;
      if (mat.transparent !== mal) { mat.transparent = mal; mat.depthWrite = !mal; mat.needsUpdate = true; }
      mat.opacity = mal ? 0.62 : 1;
      mat.emissive.set(mal ? '#ff1f1f' : '#000000');
      mat.emissiveIntensity = mal ? 0.35 + 0.2 * Math.sin(this.reloj * 7) : 0;
      v.borde.visible = elegida || enDedo;
      v.borde.material.color.set(mal ? '#c81414' : PALETA.tinta);
    });
  }
  /** Lleva las animaciones a su final de una vez (pruebas y movimiento reducido). */
  asienta() { for (let i = 0; i < 60; i++) this.actualiza(0.05); }
  quita() {
    this.estudio.escena.remove(this.grupo);
    this.grupo.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
  }
}
