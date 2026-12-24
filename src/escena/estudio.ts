import * as THREE from 'three';
import type { Disposicion } from './disposicion.ts';

export const LADO = 2; // lado del cubo en unidades de la escena
const PISO = -3.5, PARED = -6.5;
export const PALETA = {
  pared: '#cfe9e3', disco: '#e4f4ee', piso: '#efdcb4', crema: '#fff4dc', tinta: '#1d2742',
  coral: '#f2503b', mostaza: '#f4b52e', verde: '#1b7f63', cobalto: '#2c4bd8',
};
export const COLORES_PIEZAS = ['#f2503b', '#2c4bd8', '#f4b52e', '#1b8a5f', '#7d3fa6', '#f07ba6', '#56bcd6', '#b9551f'];

const plano = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });

export class Estudio {
  escena = new THREE.Scene();
  camara = new THREE.PerspectiveCamera(28, 1, 1, 80);
  renderer: THREE.WebGLRenderer;
  disp!: Disposicion;
  private repisas = new THREE.Group();
  private confeti: THREE.InstancedMesh;
  private papeles: { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; w: THREE.Vector3 }[] = [];
  private matCrema = plano(PALETA.crema, { roughness: 0.6 });
  private matCanto = plano(PALETA.coral, { roughness: 0.6 });
  private matFondo = plano('#fbecc9', { roughness: 0.9 });
  private focos: THREE.Object3D[] = [];
  private tele: THREE.Object3D | null = null;
  /** Profundidad a la que cuelga la bandeja: delante del decorado. */
  zBandeja = 0;

  constructor(renderer: THREE.WebGLRenderer) {
    this.renderer = renderer;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.NeutralToneMapping;
    const e = this.escena;
    e.background = new THREE.Color(PALETA.pared);

    e.add(new THREE.HemisphereLight('#ffffff', '#e8c99a', 1.75));
    const sol = new THREE.DirectionalLight('#fff3dc', 2.6);
    sol.position.set(-5, 9, 9);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    const s = sol.shadow.camera;
    s.left = -9; s.right = 9; s.top = 9; s.bottom = -9; s.near = 1; s.far = 32;
    sol.shadow.radius = 4; sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.02;
    e.add(sol);
    const relleno = new THREE.DirectionalLight('#bcd8ff', 0.7);
    relleno.position.set(8, 1, 6);
    e.add(relleno);

    this.decorado();
    e.add(this.repisas);

    const papel = new THREE.PlaneGeometry(0.16, 0.1);
    this.confeti = new THREE.InstancedMesh(papel, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 160);
    for (let i = 0; i < 160; i++) this.confeti.setColorAt(i, new THREE.Color(COLORES_PIEZAS[i % COLORES_PIEZAS.length]!));
    this.confeti.visible = false; this.confeti.frustumCulled = false;
    e.add(this.confeti);
  }

  private pone(g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, sombra = true) {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z); o.castShadow = sombra; o.receiveShadow = true;
    this.escena.add(o);
    return o;
  }

  /** Arcos de los setenta que bajan de la pared y corren por el piso hasta el público. */
  private decorado() {
    const piso = this.pone(new THREE.PlaneGeometry(80, 60), plano(PALETA.piso), 0, PISO, 20, false);
    piso.rotation.x = -Math.PI / 2;
    this.pone(new THREE.PlaneGeometry(80, 40), plano(PALETA.pared), 0, PISO + 20, PARED, false);
    const centro = 0.6;
    this.pone(new THREE.CircleGeometry(2.72, 64), plano(PALETA.disco), 0, centro, PARED + 0.01, false);
    const w = 0.62;
    [PALETA.coral, PALETA.mostaza, PALETA.crema, PALETA.verde].forEach((color, i) => {
      const r = 2.7 + i * w, m = plano(color), z = PARED + 0.02;
      this.pone(new THREE.RingGeometry(r, r + w, 96, 1, 0, Math.PI), m, 0, centro, z, false);
      for (const s of [-1, 1]) {
        this.pone(new THREE.PlaneGeometry(w, centro - PISO), m, s * (r + w / 2), (centro + PISO) / 2, z, false);
        const f = this.pone(new THREE.PlaneGeometry(w, 40), m, s * (r + w / 2), PISO + 0.01, PARED + 20, false);
        f.rotation.x = -Math.PI / 2;
      }
    });
    // Tarima
    this.pone(new THREE.CylinderGeometry(2.3, 2.45, 0.4, 72), this.matCrema, 0, PISO + 0.2, 0);
    this.pone(new THREE.CylinderGeometry(2.33, 2.33, 0.08, 72), this.matCanto, 0, PISO + 0.3, 0);
    this.pone(new THREE.CylinderGeometry(1.7, 1.8, 0.4, 72), this.matCrema, 0, PISO + 0.6, 0);
    this.pone(new THREE.CylinderGeometry(1.72, 1.72, 0.08, 72), plano(PALETA.cobalto), 0, PISO + 0.7, 0);
  }

  /** Modelos hechos en Blender. El juego funciona igual si no cargan. */
  utileria(foco: THREE.Object3D, camara: THREE.Object3D) {
    camara.traverse((o) => { if (o instanceof THREE.Mesh) o.castShadow = true; });
    for (const ry of [0.4, -0.4]) {
      const f = foco.clone(); f.rotation.set(0.45, ry, 0, 'YXZ'); f.scale.setScalar(1.35);
      this.focos.push(f); this.escena.add(f);
    }
    this.tele = camara; camara.rotation.y = -2.25; camara.scale.setScalar(1.1);
    this.escena.add(camara);
    if (this.disp) this.acomodaUtileria();
  }
  private acomodaUtileria() {
    const d = this.disp, borde = d.vertical ? 0.13 : 0.32;
    this.focos.forEach((f, i) => f.position.copy(this.enPantalla(d.ancho * (i ? 1 - borde + (d.vertical ? 0 : 0.04) : borde + (d.vertical ? 0 : 0.04)), 0, -2.5)));
    this.focos.forEach((f) => f.scale.setScalar(d.vertical ? 1.35 : 0.95));
    if (this.tele) {
      this.tele.visible = !d.vertical;
      this.tele.position.set(this.enPantalla(d.ancho * 0.75, 0, -1.5).x, PISO, -1.5);
    }
  }

  encuadra(d: Disposicion) {
    this.disp = d;
    const c = this.camara;
    // La cámara se aleja hasta que el cubo mida lo pedido y se corre para dejarlo en su sitio.
    const tan = Math.tan((c.fov * Math.PI) / 360);
    const dist = (LADO * d.alto) / (2 * tan * d.cubo.lado);
    c.aspect = d.ancho / d.alto;
    c.position.set(0, 1.1, dist);
    this.escena.fog = new THREE.Fog(PALETA.pared, dist + 10, dist + 45);
    c.lookAt(0, 0, 0);
    c.setViewOffset(d.ancho, d.alto, d.ancho / 2 - d.cubo.x, d.alto / 2 - d.cubo.y, d.ancho, d.alto);
    c.updateMatrixWorld();
    this.zBandeja = d.vertical ? dist * 0.45 : 0;
    this.repisas.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    this.repisas.clear();
    const u = this.unidadesPorPixel(this.zBandeja), hondo = d.celda * u * 0.9;
    const caja = (w: number, h: number, l: number, m: THREE.Material, x: number, y: number, z: number) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w * u, h * u, l), m);
      o.position.copy(this.enPantalla(x, y, this.zBandeja)); o.position.z += z; o.receiveShadow = true;
      this.repisas.add(o);
    };
    const r0 = d.repisas[0]!, alto = d.celda * d.repisas.length;
    caja(r0.ancho + 14, alto + 10, 0.05, this.matFondo, r0.x, r0.y + 4 - d.celda + alto / 2, -hondo * 0.62);
    for (const r of d.repisas) {
      caja(r.ancho + 8, 5, hondo, this.matCrema, r.x, r.y, 0);
      caja(r.ancho + 9, 4, 0.03, this.matCanto, r.x, r.y, hondo / 2);
    }
    this.acomodaUtileria();
  }
  /** Tamaño de un píxel en el plano z. */
  unidadesPorPixel(z = 0) { const D = this.camara.position.z; return (LADO / this.disp.cubo.lado) * ((D - z) / D); }

  /** Punto de la escena bajo un píxel, en el plano z = `z`. */
  enPantalla(x: number, y: number, z = 0) {
    const v = new THREE.Vector3((x / this.disp.ancho) * 2 - 1, 1 - (y / this.disp.alto) * 2, 0.5).unproject(this.camara);
    const o = this.camara.position, d = v.sub(o);
    return d.multiplyScalar((z - o.z) / d.z).add(o);
  }

  fiesta() {
    this.confeti.visible = true;
    this.papeles = Array.from({ length: this.confeti.count }, () => ({
      p: new THREE.Vector3((Math.random() - 0.5) * 3, -1 + Math.random(), Math.random() * 2 - 0.5),
      v: new THREE.Vector3((Math.random() - 0.5) * 5, 4 + Math.random() * 5, Math.random() * 2.5),
      r: new THREE.Euler(Math.random() * 6, Math.random() * 6, 0),
      w: new THREE.Vector3(Math.random() * 8, Math.random() * 8, 0),
    }));
  }
  actualiza(dt: number) {
    if (!this.confeti.visible) return;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), uno = new THREE.Vector3(1, 1, 1);
    let vivos = 0;
    this.papeles.forEach((c, i) => {
      c.v.y -= 6 * dt; c.v.multiplyScalar(1 - 0.9 * dt); c.v.y = Math.max(c.v.y, -1.8);
      c.p.addScaledVector(c.v, dt);
      c.r.x += c.w.x * dt; c.r.y += c.w.y * dt;
      if (c.p.y > PISO - 3) vivos++;
      this.confeti.setMatrixAt(i, m.compose(c.p, q.setFromEuler(c.r), uno));
    });
    this.confeti.instanceMatrix.needsUpdate = true;
    if (!vivos) this.confeti.visible = false;
  }
  dibuja() { this.renderer.render(this.escena, this.camara); }
}
