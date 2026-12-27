import * as THREE from 'three';
import { suave, type Rect } from './reto.ts';

/** Escena sencilla y cámara. La cámara gira alrededor del reto y siempre lo deja en la zona libre de la pantalla. */
export class Mesa {
  escena = new THREE.Scene();
  camara = new THREE.PerspectiveCamera(30, 1, 0.1, 400);
  renderer: THREE.WebGLRenderer;
  ancho = 1; alto = 1;
  libre: Rect = { x: 0, y: 0, ancho: 1, alto: 1 };
  /** Casillas de la bandeja, en píxeles. */
  celdas: { x: number; y: number }[] = []; celda = 90;
  private sol = new THREE.DirectionalLight('#fff6e6', 2.3);
  private caja = new THREE.Box3(new THREE.Vector3(-1, -1, -1), new THREE.Vector3(1, 1, 1));
  private inicial = { yaw: -0.5, pitch: 0.45 };
  private base = 10;
  private meta = { yaw: -0.5, pitch: 0.45, zoom: 1 };
  private hoy = { yaw: -0.5, pitch: 0.45, zoom: 1, cx: 0, cy: 0, base: 10 };

  constructor(renderer: THREE.WebGLRenderer) {
    this.renderer = renderer;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.NeutralToneMapping;
    this.escena.add(new THREE.HemisphereLight('#ffffff', '#d9c7a6', 1.9), this.sol, this.sol.target);
    const relleno = new THREE.DirectionalLight('#cfe0ff', 0.6);
    relleno.position.set(6, 2, 5);
    this.escena.add(relleno);
    this.sol.shadow.mapSize.set(1024, 1024);
    this.sol.shadow.normalBias = 0.03; this.sol.shadow.bias = -0.0005; this.sol.shadow.radius = 4;
  }
  sombras(si: boolean) { this.sol.castShadow = si; }

  mide(ancho: number, alto: number, libre: Rect) {
    this.ancho = ancho; this.alto = alto; this.libre = libre;
    this.renderer.setSize(ancho, alto, false);
    this.camara.aspect = ancho / alto;
    this.ajustaBase();
  }
  /** Encuadra un reto nuevo. */
  encuadra(caja: THREE.Box3, mirada: { yaw: number; pitch: number }) {
    this.caja = caja.clone(); this.inicial = { ...mirada };
    const c = caja.getCenter(new THREE.Vector3()), r = caja.getSize(new THREE.Vector3()).length() / 2;
    this.sol.position.copy(c).add(new THREE.Vector3(-0.55, 1.5, 0.9).multiplyScalar(r * 1.6));
    this.sol.target.position.copy(c);
    const s = this.sol.shadow.camera;
    s.left = s.bottom = -r * 1.15; s.right = s.top = r * 1.15; s.near = 0.1; s.far = r * 6; s.updateProjectionMatrix();
    this.centra(); this.ajustaBase();
    Object.assign(this.hoy, this.meta, { base: this.base }); this.coloca();
  }
  centra() { this.meta = { ...this.inicial, zoom: 1 }; }
  gira(dx: number, dy: number) {
    this.meta.yaw -= dx * 0.0085;
    this.meta.pitch = Math.max(-0.35, Math.min(1.5, this.meta.pitch + dy * 0.0085));
  }
  acerca(f: number) { this.meta.zoom = Math.max(0.55, Math.min(3, this.meta.zoom * f)); }
  mirandoDesde() { return { yaw: this.hoy.yaw, pitch: this.hoy.pitch }; }

  /** Distancia a la que toda la caja cabe en la zona libre, mirando desde la posición inicial. */
  private ajustaBase() {
    const esquinas = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new THREE.Vector3(i & 1 ? this.caja.max.x : this.caja.min.x, i & 2 ? this.caja.max.y : this.caja.min.y, i & 4 ? this.caja.max.z : this.caja.min.z));
    const tan = Math.tan((this.camara.fov * Math.PI) / 360), m = Math.min(26, Math.min(this.libre.ancho, this.libre.alto) * 0.04);
    let lo = 0.1, hi = 2000;
    for (let i = 0; i < 40; i++) {
      const d = (lo + hi) / 2;
      this.pon(this.inicial.yaw, this.inicial.pitch, d);
      const cabe = esquinas.every((e) => {
        const v = e.clone().applyMatrix4(this.camara.matrixWorldInverse);
        if (v.z > -0.2) return false;
        const k = this.alto / 2 / tan / -v.z;
        return Math.abs(v.x * k) < this.libre.ancho / 2 - m && Math.abs(v.y * k) < this.libre.alto / 2 - m;
      });
      if (cabe) hi = d; else lo = d;
    }
    this.base = hi;
  }
  private pon(yaw: number, pitch: number, d: number) {
    const c = this.caja.getCenter(new THREE.Vector3()), k = this.camara;
    k.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(d).add(c);
    k.lookAt(c); k.updateMatrixWorld();
  }
  private coloca() {
    const h = this.hoy, d = h.base / h.zoom, c = this.camara;
    c.near = Math.max(0.05, d / 60); c.far = d * 6;
    c.setViewOffset(this.ancho, this.alto, this.ancho / 2 - h.cx, this.alto / 2 - h.cy, this.ancho, this.alto);
    this.pon(h.yaw, h.pitch, d);
  }
  actualiza(dt: number, quieto = false) {
    const k = quieto ? 1 : suave(dt, 20), h = this.hoy, l = this.libre;
    h.yaw += (this.meta.yaw - h.yaw) * k; h.pitch += (this.meta.pitch - h.pitch) * k; h.zoom += (this.meta.zoom - h.zoom) * k;
    h.base += (this.base - h.base) * k;
    h.cx = l.x + l.ancho / 2; h.cy = l.y + l.alto / 2;
    this.coloca();
  }
  rayo(x: number, y: number) {
    const r = new THREE.Raycaster();
    r.setFromCamera(new THREE.Vector2((x / this.ancho) * 2 - 1, 1 - (y / this.alto) * 2), this.camara);
    return r.ray;
  }
  /** Punto de la escena bajo un píxel, a `d` unidades de la cámara. */
  aDistancia(x: number, y: number, d: number) {
    const r = this.rayo(x, y), f = this.camara.getWorldDirection(new THREE.Vector3());
    return r.at(d / r.direction.dot(f), new THREE.Vector3());
  }
  /** Cuántas unidades mide un píxel a `d` de la cámara. */
  unidad(d: number) { return (2 * d * Math.tan((this.camara.fov * Math.PI) / 360)) / this.alto; }
  distancia() { return this.hoy.base / this.hoy.zoom; }
  enPixeles(p: THREE.Vector3) {
    const v = p.clone().project(this.camara);
    return { x: ((v.x + 1) / 2) * this.ancho, y: ((1 - v.y) / 2) * this.alto, atras: v.z > 1 };
  }
  dibuja() { this.renderer.render(this.escena, this.camara); }
}
