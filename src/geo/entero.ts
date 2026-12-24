// Geometría exacta con enteros. El cubo de una prueba mide 12 unidades de lado
// y va de -6 a 6, así que girar 90° nunca produce decimales.

export type V3 = readonly [number, number, number];
/** Rotación de 90° en 90°: matriz 3x3 por filas, solo con 0, 1 y -1. */
export type Giro = readonly [V3, V3, V3];

export interface Poliedro {
  vertices: V3[];
  /** Caras como listas de índices, en sentido antihorario vistas desde fuera. */
  caras: number[][];
}

export const resta = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const suma = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const punto = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cruz = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const aplica = (g: Giro, v: V3): V3 => [punto(g[0], v), punto(g[1], v), punto(g[2], v)];
export const compone = (a: Giro, b: Giro): Giro => {
  const col = (j: number): V3 => [b[0][j]!, b[1][j]!, b[2][j]!];
  return [0, 1, 2].map((i) => [0, 1, 2].map((j) => punto(a[i]!, col(j)))) as unknown as Giro;
};
export const claveGiro = (g: Giro) => g.flat().join(',');

/** Las 24 rotaciones del cubo. */
export const GIROS: Giro[] = (() => {
  const salida: Giro[] = [];
  const perms = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0], [1, 0, 2]];
  for (const p of perms)
    for (let s = 0; s < 8; s++) {
      const m = [0, 1, 2].map((i) => {
        const f = [0, 0, 0];
        f[p[i]!] = s & (1 << i) ? -1 : 1;
        return f;
      }) as unknown as Giro;
      if (punto(m[0], cruz(m[1], m[2])) === 1) salida.push(m);
    }
  return salida;
})();
export const IDENTIDAD: Giro = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

/** Giro de +90° alrededor de un eje con signo (0=x, 1=y, 2=z). */
export function cuartoDeVuelta(eje: V3): Giro {
  // Rodrigues con ángulo recto: v·a a + a×v
  const e: V3[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const cols = e.map((v) => {
    const k = punto(v, eje);
    return suma([eje[0] * k, eje[1] * k, eje[2] * k], cruz(eje, v));
  });
  return [0, 1, 2].map((i) => cols.map((c) => c[i]! + 0)) as unknown as Giro;
}

/** Envolvente convexa por fuerza bruta: sirve para las piezas, que tienen pocos vértices. */
export function convexo(vertices: V3[]): Poliedro {
  const caras: number[][] = [];
  const vistas = new Set<string>();
  const n = vertices.length;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      for (let k = j + 1; k < n; k++) {
        let nor = cruz(resta(vertices[j]!, vertices[i]!), resta(vertices[k]!, vertices[i]!));
        if (punto(nor, nor) === 0) continue;
        const d = vertices.map((v) => punto(nor, resta(v, vertices[i]!)));
        const mas = d.some((x) => x > 0);
        const menos = d.some((x) => x < 0);
        if (mas && menos) continue;
        if (mas) nor = [-nor[0], -nor[1], -nor[2]];
        const enCara = d.flatMap((x, m) => (x === 0 ? [m] : []));
        const clave = enCara.join(',');
        if (vistas.has(clave)) continue;
        vistas.add(clave);
        caras.push(ordena(vertices, enCara, nor));
      }
  return { vertices, caras };
}
function ordena(vs: V3[], idx: number[], nor: V3): number[] {
  const m = idx.length;
  const c = idx.reduce<V3>((a, i) => suma(a, vs[i]!), [0, 0, 0]);
  const radio = (i: number): V3 => resta([vs[i]![0] * m, vs[i]![1] * m, vs[i]![2] * m], c);
  const u = radio(idx[0]!);
  const w = cruz(nor, u);
  const esc = Math.sqrt(punto(nor, nor));
  return [...idx].sort((a, b) => {
    const ang = (i: number) => {
      const r = radio(i);
      return (Math.atan2(punto(r, w) / esc, punto(r, u)) + 2 * Math.PI + 1e-9) % (2 * Math.PI);
    };
    return ang(a) - ang(b);
  });
}

/** Seis veces el volumen: siempre es entero. */
export function volumen6(p: Poliedro): number {
  let t = 0;
  for (const c of p.caras)
    for (let i = 1; i + 1 < c.length; i++)
      t += punto(p.vertices[c[0]!]!, cruz(p.vertices[c[i]!]!, p.vertices[c[i + 1]!]!));
  return t;
}

export function transforma(p: Poliedro, g: Giro, pos: V3 = [0, 0, 0]): Poliedro {
  return { vertices: p.vertices.map((v) => suma(aplica(g, v), pos)), caras: p.caras };
}

interface Ejes { normales: V3[]; aristas: V3[] }
const cacheEjes = new WeakMap<Poliedro, Ejes>();
function ejes(p: Poliedro): Ejes {
  let e = cacheEjes.get(p);
  if (!e) {
    const v = p.vertices;
    e = {
      normales: p.caras.map((c) => cruz(resta(v[c[1]!]!, v[c[0]!]!), resta(v[c[2]!]!, v[c[0]!]!))),
      aristas: p.caras.flatMap((c) =>
        c.flatMap((a, i) => {
          const b = c[(i + 1) % c.length]!;
          return a < b ? [resta(v[b]!, v[a]!)] : [];
        }),
      ),
    };
    cacheEjes.set(p, e);
  }
  return e;
}

/**
 * ¿Se meten una dentro de la otra? Tocarse por una cara, arista o punta no cuenta.
 * Teorema del eje separador, exacto porque todo son enteros.
 */
export function seCruzan(a: Poliedro, b: Poliedro): boolean {
  const ea = ejes(a), eb = ejes(b);
  const separa = (n: V3) => {
    let aMin = Infinity, aMax = -Infinity, bMin = Infinity, bMax = -Infinity;
    for (const v of a.vertices) { const d = punto(n, v); if (d < aMin) aMin = d; if (d > aMax) aMax = d; }
    for (const v of b.vertices) { const d = punto(n, v); if (d < bMin) bMin = d; if (d > bMax) bMax = d; }
    return aMax <= bMin || bMax <= aMin;
  };
  for (const n of ea.normales) if (separa(n)) return false;
  for (const n of eb.normales) if (separa(n)) return false;
  for (const u of ea.aristas)
    for (const w of eb.aristas) {
      const n = cruz(u, w);
      if (punto(n, n) !== 0 && separa(n)) return false;
    }
  return true;
}

/** ¿Está `p` completa dentro del convexo `caja`? */
export function dentro(p: Poliedro, caja: Poliedro): boolean {
  const { normales } = ejes(caja);
  return caja.caras.every((c, i) =>
    p.vertices.every((v) => punto(normales[i]!, resta(v, caja.vertices[c[0]!]!)) <= 0),
  );
}
