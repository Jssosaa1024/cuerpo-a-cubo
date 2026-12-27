// Comprueba los retos con el criterio nuevo: que cada compañero de un equipo de cuatro
// reciba una versión distinta del mismo tema, que tenga solución, y cuántos intentos a ciegas haría falta.
//   node verificacion/companeros.ts
import assert from 'node:assert/strict';
import { convexo, dentro, GIROS, seCruzan, transforma, volumen6, aplica, cuartoDeVuelta, compone, claveGiro, IDENTIDAD, type V3, type Giro, type Poliedro } from '../src/geo/entero.ts';
import { azar } from '../src/juego/azar.ts';
const di = (n: string, t: string) => console.log(`${n.padEnd(24)} ${t}`);
const mcd = (a: number, b: number): number => (b ? mcd(b, a % b) : a);

// 1. Tres pirámides en cajas que no son cubos. Medidas pares para que el centro sea entero.
{
  const arma = (a: number, b: number, c: number) => {
    const caja = convexo([-a, a].flatMap((x) => [-b, b].flatMap((y) => [-c, c].map((z) => [x, y, z] as V3))));
    const punta: V3 = [a, b, c];
    const base = (eje: number) => convexo([...caja.vertices.filter((v) => v[eje] === -[a, b, c][eje]!), punta]);
    const recta = (eje: number) => { const t = [0, 0, 0]; t[eje] = [a, b, c][eje]!; return convexo([...caja.vertices.filter((v) => v[eje] === -[a, b, c][eje]!), t as unknown as V3]); };
    const piezas = [base(0), base(1), base(2), recta(0), recta(1), recta(2)], V = volumen6(caja);
    const poses: { t: number; c: Poliedro }[] = [];
    piezas.forEach((p, t) => { const v = new Set<string>(); for (const g of GIROS) { const q = transforma(p, g), k = q.vertices.map(String).sort().join(';'); if (!v.has(k) && dentro(q, caja)) { v.add(k); poses.push({ t, c: q }); } } });
    const sol = new Set<string>(); let n = 0;
    for (let i = 0; i < poses.length; i++) for (let j = i + 1; j < poses.length; j++) { if (seCruzan(poses[i]!.c, poses[j]!.c)) continue; for (let k = j + 1; k < poses.length; k++) { const P = [poses[i]!, poses[j]!, poses[k]!]; if (new Set(P.map((x) => x.t)).size < 3) continue; if (seCruzan(P[0]!.c, P[2]!.c) || seCruzan(P[1]!.c, P[2]!.c)) continue; if (P.reduce((s, x) => s + volumen6(x.c), 0) === V) { n++; sol.add(P.map((x) => x.t).sort().join('')); } } }
    assert.ok(piezas.every((p) => volumen6(p) * 3 === V));
    return `${2 * a}x${2 * b}x${2 * c}: ${n} armados, piezas ${[...sol]}`;
  };
  di('1 Pirámides en cajas', [[4, 5, 6], [3, 4, 6], [2, 4, 6], [3, 5, 6]].map(([a, b, c]) => arma(a!, b!, c!)).join(' | '));
}
// 2. Tres sombras: cuatro juegos de siluetas y el mínimo de cubitos que las logra
{
  const lee = (m: number) => { const f = [0, 0, 0]; for (let i = 0; i < 27; i++) if (m & (1 << i)) { const x = i % 3, y = Math.floor(i / 3) % 3, z = Math.floor(i / 9); f[0]! |= 1 << (x + 3 * y); f[1]! |= 1 << (x + 3 * z); f[2]! |= 1 << (y + 3 * z); } return f; };
  const cuenta = (f: number[]) => { // cubitos permitidos: los que proyectan dentro de las tres siluetas
    const libres: number[] = []; for (let i = 0; i < 27; i++) if (lee(1 << i).every((s, k) => (s & f[k]!) === s)) libres.push(1 << i);
    const lleno = libres.reduce((a, b) => a | b, 0); if (lee(lleno).join() !== f.join()) return null;
    for (let n = 1; n <= libres.length; n++) { let c = 0; const rec = (d: number, q: number, m: number) => { if (!q) { if (lee(m).join() === f.join()) c++; return; } for (let i = d; i <= libres.length - q; i++) rec(i + 1, q - 1, m | libres[i]!); }; rec(0, n, 0); if (c) return { min: n, formas: c, max: libres.length }; }
    return null; };
  const r = azar(5), hall: string[] = []; const vistos = new Set<string>();
  while (hall.length < 4) { let m = 0; for (let i = 0; i < 7; i++) m |= 1 << Math.floor(r() * 27); const f = lee(m), k = f.join(); if (vistos.has(k)) continue; vistos.add(k); const c = cuenta(f); if (c && c.formas <= 2 && c.max - c.min >= 3 && c.min >= 5) hall.push(`mín ${c.min} de ${c.max} posibles, ${c.formas} forma(s)`); }
  di('2 Tres sombras', hall.join(' | '));
}
// 3. La pasarela: cuatro mapas; cuántas salidas sirven y cuántas caminatas al azar terminan bien
{
  const prueba = (E: number[][]) => { const n = Math.max(...E.flat()) + 1, g = Array(n).fill(0); E.forEach(([a, b]) => { g[a!]++; g[b!]++; });
    const anda = (en: number, u: number): number => { const op = E.flatMap(([a, b], i) => (!(u & (1 << i)) && (a === en || b === en) ? [[i, a === en ? b! : a!]] : [])); if (!op.length) return u === 2 ** E.length - 1 ? 1 : 0; return op.reduce((s, [i, d]) => s + anda(d!, u | (1 << i!)), 0) / op.length; };
    const p = g.map((_, i) => anda(i, 0)); return `${n} plataformas y ${E.length} puentes: sirven ${p.filter(Boolean).length} salidas; al azar desde una buena ${Math.round(100 * Math.max(...p))} %`; };
  di('3 La pasarela', [[[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [1, 4], [2, 4], [3, 4], [2, 5], [3, 5]], [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3], [2, 4], [3, 4]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 2], [2, 4], [0, 3]], [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 2], [4, 5], [5, 0], [0, 4]]].map(prueba).join(' | '));
}
// 7. El dado rodante: metas a pocos pasos, para que se pueda planear
{
  const mov: [number, number, V3][] = [[1, 0, [0, 0, -1]], [-1, 0, [0, 0, 1]], [0, 1, [1, 0, 0]], [0, -1, [-1, 0, 0]]];
  const c: { x: number; y: number; g: Giro; n: number }[] = [{ x: 0, y: 0, g: IDENTIDAD, n: 0 }], v = new Set([`0,0,${claveGiro(IDENTIDAD)}`]), min = new Map<string, number>();
  while (c.length) { const s = c.shift()!; const k = `${s.x},${s.y}`; if (aplica(s.g, [0, 1, 0])[1] === 1 && !min.has(k)) min.set(k, s.n); for (const [dx, dy, e] of mov) { const x = s.x + dx, y = s.y + dy; if (x < 0 || y < 0 || x > 3 || y > 3) continue; const g = compone(cuartoDeVuelta(e), s.g), q = `${x},${y},${claveGiro(g)}`; if (!v.has(q)) { v.add(q); c.push({ x, y, g, n: s.n + 1 }); } } }
  di('7 El dado rodante', `tablero libre 4x4, pasos mínimos con la cara arriba: ${[...min].map(([k, n]) => `${k}:${n}`).join(' ')}`);
}
// 8. El envoltorio: desarrollos de una caja con tres medidas distintas
{
  const caras = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]], ar: [number, number][] = []; caras.forEach((a, i) => caras.forEach((b, j) => { if (i < j && a[0] !== b[0]) ar.push([i, j]); }));
  const arboles: number[] = []; const rec = (d: number, q: number, m: number, p: number[]) => { if (!q) { arboles.push(m); return; } for (let i = d; i < ar.length; i++) { const [a, b] = ar[i]!; if (p[a] === p[b]) continue; const de = p[b], a2 = p[a]; rec(i + 1, q - 1, m | (1 << i), p.map((x) => (x === de ? a2! : x))); } }; rec(0, 5, 0, [0, 1, 2, 3, 4, 5]);
  const clases = new Set(arboles.map((m) => { let mejor = Infinity; for (let s = 0; s < 8; s++) { const f = (c: number) => (s & (1 << (c >> 1)) ? c ^ 1 : c); let r = 0; ar.forEach(([a, b], i) => { if (m & (1 << i)) { const [x, y] = [f(a), f(b)].sort() as [number, number]; r |= 1 << ar.findIndex((e) => e[0] === x && e[1] === y); } }); mejor = Math.min(mejor, r); } return mejor; }));
  // panel: se escogen 6 de 9
  const area = (a: number, b: number, c: number) => 2 * (a * b + b * c + a * c);
  di('8 El envoltorio', `${arboles.length} maneras de cortar la caja, ${clases.size} desarrollos distintos si las tres medidas son distintas; áreas ${[[2, 3, 4], [2, 3, 5], [2, 4, 5], [3, 4, 5]].map((x) => `${x}=${area(x[0]!, x[1]!, x[2]!)}`).join(' ')}`);
}
// 9. El corte perfecto: puntos en las cinco marcas de cada arista; cuántas ternas dan cada figura
{
  const P: number[][] = []; for (let e = 0; e < 3; e++) for (const a of [0, 4]) for (const b of [0, 4]) for (let t = 0; t <= 4; t++) { const p = [0, 0, 0]; p[e] = t; p[(e + 1) % 3] = a; p[(e + 2) % 3] = b; if (!P.some((q) => q.join() === p.join())) P.push(p); }
  const cuenta: Record<string, number> = {}; let total = 0;
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) for (let k = j + 1; k < P.length; k++) {
    const u = P[j]!.map((x, m) => x - P[i]![m]!), w = P[k]!.map((x, m) => x - P[i]![m]!); const n = [u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!]; if (!n.some(Boolean)) continue; total++;
    const d = n.reduce((s, x, m) => s + x * P[i]![m]!, 0), V: number[][] = [];
    for (let e = 0; e < 3; e++) for (const a of [0, 4]) for (const b of [0, 4]) { if (!n[e]) { const p = [0, 0, 0]; p[(e + 1) % 3] = a; p[(e + 2) % 3] = b; if (Math.abs(n.reduce((s, x, m) => s + x * p[m]!, 0) - d) < 1e-9) for (const t of [0, 4]) { const q = [...p]; q[e] = t; V.push(q); } continue; } const p = [0, 0, 0]; p[(e + 1) % 3] = a; p[(e + 2) % 3] = b; const t = (d - n.reduce((s, x, m) => s + x * p[m]!, 0)) / n[e]!; if (t >= -1e-9 && t <= 4 + 1e-9) { p[e] = Math.abs(t) < 1e-9 ? 0 : Math.abs(t - 4) < 1e-9 ? 4 : t; V.push(p); } }
    const U = V.filter((a, m) => !V.slice(0, m).some((b) => Math.hypot(...a.map((x, q) => x - b[q]!)) < 1e-6)); const L: number[] = []; U.forEach((a, m) => U.slice(m + 1).forEach((b) => { if ([0, 1, 2].some((q) => Math.abs(a[q]! - b[q]!) < 1e-6 && (a[q] === 0 || a[q] === 4))) L.push(+Math.hypot(...a.map((x, q) => x - b[q]!)).toFixed(3)); }));
    L.sort(); const reg = L.length === U.length && L[0] === L[L.length - 1];
    const dd = U.flatMap((a, m) => U.slice(m + 1).map((b) => Math.hypot(...a.map((x, q) => x - b[q]!)))).sort((a, b) => a - b), diag = dd.slice(-2);
    let f = 'otra'; if (U.length === 3 && reg) f = `triángulo equilátero ${L[0]}`; if (U.length === 6 && reg) f = 'hexágono regular'; if (U.length === 4 && reg && Math.abs(diag[0]! - diag[1]!) < 1e-6) f = 'cuadrado'; if (U.length === 4 && reg && diag[1]! - diag[0]! > 1e-6) f = 'rombo no cuadrado'; if (U.length === 4 && !reg && L.join() === '4,4,5.657,5.657') f = 'rectángulo 4 x 5.657';
    cuenta[f] = (cuenta[f] ?? 0) + 1; }
  di('9 El corte perfecto', `${total} ternas; ${Object.entries(cuenta).map(([k, n]) => `${k}: ${n}`).join('; ')}`);
}
// 10. Vasijas: cuatro vertidas con seis vasijas (r y h distintos), en tercios de 2π
{
  const v: Record<string, number> = { cono: 1, esfera: 2, cilindro: 3, 'cono ancho': 4, 'esfera grande': 16, 'cilindro ancho': 12 };
  const N = Object.keys(v), m = new Map<number, string[]>(); let total = 0;
  const rec = (d: number, q: number, s: number, p: string[]) => { if (!q) { total++; m.set(s, [...(m.get(s) ?? []), p.join('+')]); return; } for (let i = d; i < N.length; i++) rec(i, q - 1, s + v[N[i]!]!, [...p, N[i]!]); }; rec(0, 4, 0, []);
  const u = [...m].filter(([s, x]) => x.length === 1 && s >= 18 && s <= 40 && new Set(x[0]!.split('+')).size >= 3).sort((a, b) => a[0] - b[0]);
  di('10 Las vasijas', `${total} mezclas de cuatro vertidas; marcas con mezcla única: ${u.map(([s, x]) => `${s} (${x})`).slice(0, 8).join(' ; ')}`); assert.ok(u.length >= 4);
}
// 11. Engranajes con cuatro ejes: radios que suman 6 en cada pareja, dos ruedas de cada radio
{
  const R = [1, 2, 3, 4, 5], m = new Map<string, string[]>(); let total = 0;
  for (const a of R) for (const b of R) for (const c of R) { const w = [a, 6 - a, b, 6 - b, c, 6 - c]; if (R.some((r) => w.filter((x) => x === r).length > 2)) continue; total++; const n = a * b * c, d = (6 - a) * (6 - b) * (6 - c), g = mcd(n, d); const k = `${n / g}/${d / g}`; m.set(k, [...(m.get(k) ?? []), [a, b, c].sort().join()]); }
  const u = [...m].filter(([, x]) => new Set(x).size === 1).map(([k, x]) => `${k} (${x.length} de ${total}, motrices ${x[0]})`);
  di('11 Engranajes', `${total} montajes; razones con un solo juego de ruedas: ${u.join(' ; ')}`); assert.ok(u.length >= 4);
}
// 12. Voladizo: con 5 tablas; los corrimientos iguales fallan
{
  const ve = (d: number[]) => { for (let k = 1; k <= d.length; k++) { let x = 0, s = 0; for (let i = k - 1; i >= 0; i--) { x += d[i]!; s += x - 6; } if (s > 1e-9) return false; } return true; };
  const cuenta = (n: number, meta: number) => { let b = 0, t = 0; const rec = (d: number[]) => { if (d.length === n) { t++; if (d.reduce((x, y) => x + y, 0) >= meta && ve(d)) b++; return; } for (let i = 0; i <= 6; i++) rec([...d, i]); }; rec([]); return `${n} tablas, sobresalir ${meta}/12: ${b} de ${t}`; };
  di('12 El voladizo', [cuenta(5, 12), cuenta(5, 13), cuenta(4, 11), cuenta(4, 12), cuenta(3, 10), cuenta(6, 14)].join(' | ') + `; iguales a 1/5: ${ve([2.4, 2.4, 2.4, 2.4, 2.4])}`);
}
// 13. La sombra gigante: lámpara en 0, pared en D, tres figuras y tres siluetas; posiciones enteras
{
  const casos: string[] = [];
  for (const D of [12, 18, 20, 24, 30]) { let hecho = false; for (let a = 1; a < 6 && !hecho; a++) for (let b = a + 1; b < 7 && !hecho; b++) for (let c = b + 1; c < 8 && !hecho; c++) for (let A = 5; A < 12 && !hecho; A++) for (let B = A + 1; B < 13 && !hecho; B++) for (let C = B + 1; C < 14 && !hecho; C++) {
    const S: string[] = []; for (const p of [[A, B, C], [A, C, B], [B, A, C], [B, C, A], [C, A, B], [C, B, A]]) { const d = [a, b, c].map((h, i) => (D * h) / p[i]!); if (d.every((x) => Number.isInteger(x) && x < D) && new Set(d).size === 3) S.push(d.join()); }
    if (S.length === 1 && S[0] !== [...S[0]!.split(',')].sort((x, y) => +x - +y).join()) { hecho = true; casos.push(`pared a ${D}, figuras ${[a, b, c]}, siluetas ${[A, B, C]} → a ${S[0]}`); } } }
  di('13 La sombra gigante', casos.join(' | ')); assert.ok(casos.length >= 4);
}
// 14. Escultura al doble: 8 veces los cubitos, 4 veces la superficie; se arma con barras de dos
{
  const f: Record<string, V3[]> = { ele: [[0, 0, 0], [1, 0, 0], [0, 1, 0]], 'ele larga': [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 1, 0]], esquina: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]], escalera: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [1, 1, 1]] };
  const sup = (c: V3[]) => c.reduce((s, p) => s + [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].filter((d) => !c.some((q) => q.every((x, i) => x === p[i]! + d[i]!))).length, 0);
  di('14 La escultura al doble', Object.entries(f).map(([n, c]) => { const g = c.flatMap((p) => [0, 1].flatMap((x) => [0, 1].flatMap((y) => [0, 1].map((z) => [2 * p[0] + x, 2 * p[1] + y, 2 * p[2] + z] as V3)))); assert.equal(sup(g), 4 * sup(c)); return `${n}: ${c.length}→${g.length} cubitos, superficie ${sup(c)}→${sup(g)}`; }).join(' | '));
}
// 15. La caja que más guarda: corte entero óptimo, único, en cartones cuadrados y rectangulares
{
  const mejor = (a: number, b: number) => { const v: number[] = []; for (let x = 1; 2 * x < Math.min(a, b); x++) v.push(x * (a - 2 * x) * (b - 2 * x)); const M = Math.max(...v); // óptimo real
    const x = (a + b - Math.sqrt(a * a + b * b - a * b)) / 6; return { v, M, x: v.indexOf(M) + 1, solo: v.filter((y) => y === M).length === 1, exacto: Number.isInteger(x) }; };
  di('15 La caja', [[12, 12], [18, 18], [10, 16], [15, 24], [16, 30], [21, 45 - 5]].map(([a, b]) => { const r = mejor(a!, b!); return `${a}x${b}: corte ${r.x} → ${r.M} (${r.v.join(',')})${r.exacto ? '' : ' óptimo real no entero'}`; }).join(' | '));
}
// 16. La viga diagonal: cuartos con diagonal entera; largos equivocados típicos; con qué tramos se arma
{
  const q: string[] = []; for (let a = 1; a <= 6; a++) for (let b = a; b <= 14; b++) for (let c = b; c <= 14; c++) { const d = Math.sqrt(a * a + b * b + c * c); if (Number.isInteger(d) && d <= 15 && mcd(mcd(a, b), c) === 1) q.push(`${a}x${b}x${c}=${d} (suma ${a + b + c})`); }
  const T = [1, 2, 3, 5, 8]; const largos = new Set<number>(); for (let m = 1; m < 32; m++) largos.add(T.reduce((s, t, i) => s + (m & (1 << i) ? t : 0), 0));
  di('16 La viga diagonal', `${q.join(' ')}; con tramos ${T} salen ${largos.size} largos distintos`); assert.ok(q.length >= 4);
}
// 17. El piso sin huecos: combinaciones de polígonos regulares que cierran 360°
{
  const N = [3, 4, 5, 6, 8, 10, 12], S: number[][] = []; const rec = (d: number, s: number, p: number[]) => { if (Math.abs(s - 360) < 1e-9) { S.push(p); return; } for (let i = d; i < N.length; i++) { const a = 180 - 360 / N[i]!; if (s + a <= 360 + 1e-9) rec(i, s + a, [...p, N[i]!]); } }; rec(0, 0, []);
  let intentos = 0; const cu = (d: number, q: number) => { if (!q) { intentos++; return; } for (let i = d; i < N.length; i++) cu(i, q - 1); }; for (const q of [3, 4, 5, 6]) cu(0, q);
  const con = (t: (p: number[]) => boolean) => S.filter(t).map((p) => p.join('.')).join(' ');
  di('17 El piso sin huecos', `${S.length} de ${intentos} combinaciones cierran: ${S.map((p) => p.join('.')).join(' ')}; con 12 y 4: ${con((p) => p.includes(12) && p.includes(4))}; con 10: ${con((p) => p.includes(10))}; con 8: ${con((p) => p.includes(8))}; con 5: ${con((p) => p.includes(5))}`);
}
