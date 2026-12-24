// Comprueba por fuerza bruta que cada reto propuesto en el documento tenga solución.
//   node verificacion/repertorio.ts
import assert from 'node:assert/strict';
import { aplica, GIROS, cuartoDeVuelta, compone, IDENTIDAD, claveGiro, type V3, type Giro } from '../src/geo/entero.ts';
const di = (n: string, t: string) => console.log(`${n.padEnd(26)} ${t}`);

// --- Los nueve bloques: 3 cubitos de 1x1x1 y 6 losas de 1x2x2 llenan un 3x3x3
{
  const bit = (x: number, y: number, z: number) => 1 << (x + 3 * y + 9 * z);
  const losas: number[] = [];
  for (const [a, b, c] of [[1, 2, 2], [2, 1, 2], [2, 2, 1]] as const)
    for (let x = 0; x + a <= 3; x++) for (let y = 0; y + b <= 3; y++) for (let z = 0; z + c <= 3; z++) {
      let m = 0;
      for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) for (let k = 0; k < c; k++) m |= bit(x + i, y + j, z + k);
      losas.push(m);
    }
  const soluciones: number[][] = [];
  const LLENO = 2 ** 27 - 1;
  const busca = (ocupado: number, sueltos: number, usadas: number[]) => {
    if (ocupado === LLENO) { if (usadas.length === 6 && sueltos === 0) soluciones.push([...usadas].sort((a, b) => a - b)); return; }
    let p = 0; while (ocupado & (1 << p)) p++;
    if (sueltos) busca(ocupado | (1 << p), sueltos - 1, usadas);
    if (usadas.length < 6) for (const l of losas) if (l & (1 << p) && !(l & ocupado) && (l & -l) === 1 << p) busca(ocupado | l, sueltos, [...usadas, l]);
  };
  busca(0, 3, []);
  const gira = (m: number, g: Giro, s: number) => {
    let r = 0;
    for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) if (m & bit(x, y, z)) {
      const [a, b, c] = aplica(g, [x - 1, y - 1, z - 1]); r |= bit(s * a + 1, s * b + 1, s * c + 1);
    }
    return r;
  };
  const clases = new Set(soluciones.map((s) => GIROS.flatMap((g) => [1, -1].map((q) => s.map((m) => gira(m, g, q)).sort((a, b) => a - b).join())).sort()[0]));
  di('Los nueve bloques', `${soluciones.length} colocaciones, ${clases.size} salvo giros y espejo`);
  assert.equal(clases.size, 1);
}
// --- Tres sombras: con 9 cubitos, las tres sombras son cuadrados llenos de 3x3
{
  let n = 0;
  for (let m = 0; m < 3 ** 9; m++) {
    // cada columna vertical lleva un solo cubito, a la altura h
    const h = Array.from({ length: 9 }, (_, i) => Math.floor(m / 3 ** i) % 3);
    const f = new Set(h.map((z, i) => (i % 3) + 3 * z)), l = new Set(h.map((z, i) => Math.floor(i / 3) + 3 * z));
    if (f.size === 9 && l.size === 9) n++;
  }
  di('Tres sombras', `${n} soluciones con 9 cubitos; con menos es imposible (cada sombra tiene 9 cuadros)`);
  assert.equal(n, 12);
}
// --- La mitad que falta: reflejo en el plano x = y sobre una rejilla
{
  const mitad: V3[] = [[1, 0, 0], [2, 0, 0], [2, 1, 0], [2, 0, 1], [3, 1, 0], [2, 0, 2]];
  const ref = mitad.map(([x, y, z]) => [y, x, z]);
  assert.ok(ref.every(([x, y]) => x! < y!) && new Set(ref.map(String)).size === mitad.length);
  di('La mitad que falta', `el reflejo en x = y cae en la rejilla; una sola respuesta de ${ref.length} cubitos`);
}
// --- El móvil gigante: brazo de arriba 2 | 3; brazo izquierdo 1 | 2; brazo derecho 3 | 1
{
  const mejores: string[] = [];
  for (const [p, q] of [[2, 3], [1, 2], [3, 2], [1, 1]] as const) for (const [a, b] of [[1, 2], [2, 3], [1, 3]] as const) for (const [c, d] of [[1, 2], [3, 1], [3, 2], [1, 4]] as const) {
    const s: number[][] = [];
    const P = [1, 2, 3, 4, 5, 6];
    for (const w of P) for (const x of P) for (const y of P) for (const z of P)
      if (new Set([w, x, y, z]).size === 4 && w * a === x * b && y * c === z * d && (w + x) * p === (y + z) * q) s.push([w, x, y, z]);
    if (s.length === 1) mejores.push(`arriba ${p}|${q}, izq ${a}|${b}, der ${c}|${d} → pesas ${s[0]}`);
  }
  di('El móvil gigante', `${mejores.length} montajes con solución única usando 4 de las pesas 1 a 6; ej. ${mejores[0]}`);
  assert.ok(mejores.length);
}
// --- El voladizo: la pieza de arriba queda entera fuera de la mesa
{
  const alcance = (n: number) => Array.from({ length: n }, (_, i) => 1 / (2 * (i + 1))).reduce((a, b) => a + b);
  di('El voladizo', `alcance máximo con 3, 4 y 5 tablas: ${[3, 4, 5].map((n) => alcance(n).toFixed(3)).join(', ')} tablas`);
  assert.ok(alcance(3) < 1 && alcance(4) > 1);
  // con 5 tablas y pasos de 1/12 hay solución estable
  let n = 0;
  const paso = 12;
  const ve = (d: number[]) => { // d[i]: desplazamiento de la tabla i respecto a la de abajo, desde arriba
    for (let k = 1; k <= d.length; k++) { // centro de masa de las k de arriba, medido desde el borde que las sostiene
      let x = 0, suma = 0;
      for (let i = k - 1; i >= 0; i--) { x += d[i]!; suma += x - paso / 2; }
      if (suma > 0) return false;
    }
    return true;
  };
  const rec = (d: number[]) => { if (d.length === 5) { if (d.reduce((a, b) => a + b) >= paso && ve(d)) n++; return; } for (let i = 0; i <= 6; i++) rec([...d, i]); };
  rec([]);
  di('', `con 5 tablas que se mueven de doceavo en doceavo: ${n} soluciones estables`);
  assert.ok(n > 0);
}
// --- La pasarela que se cae: pasar por todos los puentes una sola vez
{
  const puentes = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [1, 4], [2, 4], [3, 4], [2, 5], [3, 5]] as const;
  const grado = Array(6).fill(0); puentes.forEach(([a, b]) => { grado[a]++; grado[b]++; });
  const impares = grado.flatMap((g, i) => (g % 2 ? [i] : []));
  const llegadas = new Map<string, number>();
  const anda = (en: number, usado: number, ini: number) => {
    if (usado === 2 ** puentes.length - 1) { const k = `${ini}→${en}`; llegadas.set(k, (llegadas.get(k) ?? 0) + 1); return; }
    puentes.forEach(([a, b], i) => { if (!(usado & (1 << i)) && (a === en || b === en)) anda(a === en ? b : a, usado | (1 << i), ini); });
  };
  for (let i = 0; i < 6; i++) anda(i, 0, i);
  di('La pasarela que se cae', `6 plataformas, ${puentes.length} puentes, grados ${grado}; impares ${impares}; recorridos ${JSON.stringify([...llegadas])}`);
  assert.ok(impares.length === 2 && llegadas.size === 2);
}
// --- El dado rodante: llegar a la meta con la cara pintada arriba
{
  const mov: [number, number, V3][] = [[1, 0, [0, 0, -1]], [-1, 0, [0, 0, 1]], [0, 1, [1, 0, 0]], [0, -1, [-1, 0, 0]]];
  const recorre = (huecos: number[], meta: number) => { // casillas 0 a 15; sale de la 0
    const cola: { c: number; g: Giro; n: number }[] = [{ c: 0, g: IDENTIDAD, n: 0 }];
    const vistos = new Set([`0,${claveGiro(IDENTIDAD)}`]);
    let corto = 0;
    while (cola.length) {
      const { c, g, n } = cola.shift()!;
      if (c === meta) { corto ||= n; if (aplica(g, [0, 1, 0])[1] === 1) return [corto, n]; }
      for (const [dx, dy, eje] of mov) {
        const x = (c % 4) + dx, y = (c >> 2) + dy, d = x + 4 * y;
        if (x < 0 || y < 0 || x > 3 || y > 3 || huecos.includes(d)) continue;
        const h = compone(cuartoDeVuelta(eje), g), k = `${d},${claveGiro(h)}`;
        if (!vistos.has(k)) { vistos.add(k); cola.push({ c: d, g: h, n: n + 1 }); }
      }
    }
    return null;
  };
  let corto = 0, ok = 0, mapa = '';
  for (let a = 1; a < 16; a++) for (let b = a + 1; b < 16; b++) for (let c = b + 1; c < 16; c++) for (let m = 1; m < 16; m++) {
    if ([a, b, c].includes(m)) continue;
    const r = recorre([a, b, c], m);
    if (r && r[1]! > ok) { [corto, ok] = r as [number, number]; mapa = `huecos ${a},${b},${c}, meta ${m}`; }
  }
  di('El dado rodante', `tablero 4x4 (${mapa}): la meta queda a ${corto} pasos, pero con la cara pintada arriba son ${ok}`);
  assert.ok(ok > corto);
}
// --- El envoltorio: cuántos desarrollos distintos tiene el cubo
{
  type P = [number, number];
  const norma = (c: P[]) => { const mx = Math.min(...c.map((p) => p[0])), my = Math.min(...c.map((p) => p[1])); return c.map(([x, y]) => [x - mx, y - my] as P).sort((a, b) => a[0] - b[0] || a[1] - b[1]).join(';'); };
  const canon = (c: P[]) => { const o: string[] = []; let r = c; for (let i = 0; i < 4; i++) { r = r.map(([x, y]) => [y, -x]); o.push(norma(r), norma(r.map(([x, y]) => [-x, y]))); } return o.sort()[0]!; };
  let nivel = new Map<string, P[]>([['0,0', [[0, 0]]]]);
  for (let n = 1; n < 6; n++) { const s = new Map<string, P[]>(); for (const c of nivel.values()) for (const [x, y] of c) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as P[]) if (!c.some((p) => p[0] === x + a && p[1] === y + b)) { const d: P[] = [...c, [x + a, y + b]]; s.set(canon(d), d); } nivel = s; }
  const cierra = (c: P[]) => { // rueda un cubo sobre el dibujo y mira qué cara toca cada cuadro
    const toca = new Map<string, string>(); const caras = new Set<string>();
    const v = ([x, y]: P, g: Giro) => { const k = `${x},${y}`; if (toca.has(k) || !c.some((p) => p[0] === x && p[1] === y)) return; const col = [0, 1, 2].map((j) => -g[1][j]!).join(); toca.set(k, col); caras.add(col); v([x + 1, y], compone(cuartoDeVuelta([0, 0, -1]), g)); v([x - 1, y], compone(cuartoDeVuelta([0, 0, 1]), g)); v([x, y + 1], compone(cuartoDeVuelta([1, 0, 0]), g)); v([x, y - 1], compone(cuartoDeVuelta([-1, 0, 0]), g)); };
    v(c[0]!, IDENTIDAD); return caras.size === 6;
  };
  const buenos = [...nivel.values()].filter(cierra).length;
  di('El envoltorio', `${nivel.size} figuras de seis cuadros, ${buenos} cierran un cubo`);
  assert.equal(buenos, 11);
}
// --- El corte perfecto: plano por puntos sobre las aristas del cubo
{
  const corta = (n: V3, d: number) => { // cubo 0..4, plano n·p = d
    const r: number[][] = [];
    for (let eje = 0; eje < 3; eje++) for (const a of [0, 4]) for (const b of [0, 4]) {
      const p = [0, 0, 0]; const [u, w] = [0, 1, 2].filter((i) => i !== eje) as [number, number]; p[u] = a; p[w] = b;
      if (!n[eje]) continue; const t = (d - n[u]! * a - n[w]! * b) / n[eje]!;
      if (t >= 0 && t <= 4) { p[eje] = t; if (!r.some((q) => q.every((x, i) => Math.abs(x - p[i]!) < 1e-9))) r.push([...p]); }
    } return r; };
  const lados = (p: number[][]) => { // lados = pares de vértices en una misma cara
    const o: number[] = []; p.forEach((a, i) => p.slice(i + 1).forEach((b) => { if ([0, 1, 2].some((k) => a[k] === b[k] && (a[k] === 0 || a[k] === 4))) o.push(Math.hypot(...a.map((x, k) => x - b[k]!))); })); return o.map((x) => +x.toFixed(3)).sort(); };
  const hex = corta([1, 1, 1], 6), tri = corta([1, 1, 1], 3), pent = corta([1, 1, 2], 5), cua = corta([0, 0, 1], 2);
  di('El corte perfecto', `triángulo ${lados(tri)} · cuadrado ${lados(cua)} · hexágono ${lados(hex)} · pentágono ${lados(pent)}`);
  assert.ok(hex.length === 6 && new Set(lados(hex)).size === 1 && hex.every((p) => p.every((x) => x % 2 === 0)));
  assert.ok(tri.length === 3 && new Set(lados(tri)).size === 1 && cua.length === 4 && pent.length === 5 && new Set(lados(pent)).size > 1);
}
// --- Las vasijas: cono, esfera y cilindro de radio 1 y altura 2 valen 2/3, 4/3 y 6/3 de π
{
  const v = { cono: 1, esfera: 2, cilindro: 3 }; // en tercios de 2π
  const r: string[] = []; const k = Object.keys(v) as (keyof typeof v)[];
  k.forEach((a, i) => k.slice(i).forEach((b, j) => k.slice(i + j).forEach((c) => { if (v[a] + v[b] + v[c] === 8) r.push([a, b, c].join('+')); })));
  assert.equal(v.cono + v.esfera, v.cilindro);
  di('Las vasijas', `cono + esfera = cilindro; llegar a la marca 8 en tres vertidas exactas: ${r}`);
  assert.equal(r.length, 1);
}
// --- El tren de engranajes: tres ejes a 4 unidades; ruedas de radio 1, 2 y 3 (dos de cada una)
{
  const s: string[] = [];
  for (const a of [1, 2, 3]) for (const b of [1, 2, 3]) for (const c of [1, 2, 3]) for (const d of [1, 2, 3]) {
    if (a + b !== 4 || c + d !== 4) continue;
    if ([1, 2, 3].some((r) => [a, b, c, d].filter((x) => x === r).length > 2)) continue;
    if (a * c * 9 === b * d) s.push([a, b, c, d].join(' '));
  }
  di('El tren de engranajes', `que la última gire 9 veces más lento que el motor: ${s.length} montaje (radios ${s})`);
  assert.equal(s.length, 1);
}
