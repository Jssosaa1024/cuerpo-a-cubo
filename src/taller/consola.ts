import type { Mando, RetoVivo } from './reto.ts';

const el = <K extends keyof HTMLElementTagNameMap>(t: K, clase = '', texto = '') => { const e = document.createElement(t); if (clase) e.className = clase; if (texto) e.textContent = texto; return e; };
const icono = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const MENOS = icono('M5 12h14'), MAS = icono('M5 12h14M12 5v14');

/** Se repite mientras se mantiene oprimido, cada vez más rápido. También responde al teclado. */
export function repite(b: HTMLElement, hace: () => void) {
  let reloj = 0;
  const para = () => { clearTimeout(reloj); reloj = 0; };
  b.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; hace(); let t = 380; const otra = () => { hace(); t = Math.max(45, t * 0.72); reloj = window.setTimeout(otra, t); }; reloj = window.setTimeout(otra, 420); });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) b.addEventListener(n, para);
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  b.addEventListener('click', (e) => { if (e.detail === 0) hace(); }); // Enter o Espacio
}
type Pinta = (m: Mando) => void;

export class Consola {
  private raiz: HTMLElement; private reto: () => RetoVivo | null; private partes = new Map<string, Pinta>(); private clave = '';
  constructor(raiz: HTMLElement, reto: () => RetoVivo | null) { this.raiz = raiz; this.reto = reto; }
  limpia() { this.clave = ''; this.partes.clear(); this.raiz.replaceChildren(); }
  pinta() {
    const m = this.reto()?.mandos() ?? [], clave = m.map((x) => x.tipo + x.id).join();
    if (clave !== this.clave) { this.limpia(); this.clave = clave; for (const x of m) this.partes.set(x.id, this.arma(x)); }
    for (const x of m) this.partes.get(x.id)!(x);
  }
  private arma(m0: Mando): Pinta {
    let m = m0; const pon = (e: HTMLElement) => { this.raiz.append(e); return e; };
    if (m0.tipo === 'boton') {
      const b = el('button'); pon(b); b.addEventListener('click', () => { if (m.tipo === 'boton') m.pulsa(); });
      return (n) => { m = n; if (n.tipo !== 'boton') return; b.textContent = n.texto; b.className = n.principal ? 'grande' : 'suave'; b.disabled = !!n.apagado; };
    }
    if (m0.tipo === 'opciones') {
      const g = pon(el('div', 'opciones')); g.setAttribute('role', 'group');
      const bs = m0.opciones.map((o) => { const b = el('button', '', o.texto); b.addEventListener('click', () => { if (m.tipo === 'opciones') m.cambia(o.id); }); g.append(b); return b; });
      return (n) => { m = n; if (n.tipo === 'opciones') bs.forEach((b, i) => b.setAttribute('aria-pressed', String(n.opciones[i]!.id === n.valor))); };
    }
    if (m0.tipo === 'contador') {
      const g = pon(el('div', 'contador')), menos = el('button', 'icono claro'), num = el('output'), mas = el('button', 'icono claro'), pide = el('button', 'grande'), texto = el('p');
      menos.innerHTML = MENOS; mas.innerHTML = MAS; menos.setAttribute('aria-label', 'Uno menos'); mas.setAttribute('aria-label', 'Uno más');
      const corre = (d: number) => () => { if (m.tipo === 'contador') m.cambia(Math.max(m.min, Math.min(m.max, m.valor + d * m.paso))); };
      repite(menos, corre(-1)); repite(mas, corre(1)); pide.addEventListener('click', () => { if (m.tipo === 'contador') m.pide.pulsa(); });
      g.append(texto, menos, num, mas, pide);
      return (n) => { m = n; if (n.tipo !== 'contador') return; texto.textContent = n.texto; num.textContent = String(n.valor); pide.textContent = n.pide.texto; };
    }
    if (m0.tipo === 'pasos') {
      const g = pon(el('div', 'pasos')), menos = el('button', 'icono claro'), texto = el('p'), mas = el('button', 'icono claro');
      menos.innerHTML = MENOS; mas.innerHTML = MAS;
      const corre = (d: 1 | -1) => () => { if (m.tipo === 'pasos' && !m.apagado) m.mueve(d); };
      repite(menos, corre(-1)); repite(mas, corre(1)); g.append(menos, texto, mas);
      return (n) => { m = n; if (n.tipo !== 'pasos') return; texto.textContent = n.texto; menos.disabled = mas.disabled = !!n.apagado; menos.setAttribute('aria-label', n.menos); mas.setAttribute('aria-label', n.mas); };
    }
    return this.bola();
  }
  /** Deslizar gira la pieza libremente; un toque en una flecha la gira un cuarto de vuelta. */
  private bola(): Pinta {
    const g = el('div', 'bola'), centro = el('i');
    g.append(centro); this.raiz.append(g);
    const flechas = [['arriba', 'M12 19V6M6 11.5 12 5.5l6 6', 'Girar hacia arriba'], ['izquierda', 'M19 12H6M11.5 6l-6 6 6 6', 'Girar a la izquierda'], ['derecha', 'M5 12h13M12.5 6l6 6-6 6', 'Girar a la derecha'], ['abajo', 'M12 5v13M6 12.5l6 6 6-6', 'Girar hacia abajo'], ['ladeoIzq', 'M5 5v5h5M5.6 9.6A8 8 0 1 1 4.5 15', 'Ladear a la izquierda'], ['ladeoDer', 'M19 5v5h-5M18.4 9.6A8 8 0 1 0 19.5 15', 'Ladear a la derecha']] as const;
    const botones = flechas.map(([paso, d, nombre]) => {
      const b = el('button', paso); b.innerHTML = icono(d); b.setAttribute('aria-label', nombre); b.dataset.paso = paso;
      b.addEventListener('click', (e) => { if (e.detail === 0) this.reto()?.bola?.paso(paso); }); g.append(b); return b;
    });
    let dedo = -1, x = 0, y = 0, corrido = 0, sobre: string | undefined;
    g.addEventListener('pointerdown', (e) => { if (dedo >= 0 || g.classList.contains('apagada')) return; dedo = e.pointerId; x = e.clientX; y = e.clientY; corrido = 0; sobre = (e.target as HTMLElement).closest('button')?.dataset.paso; try { g.setPointerCapture(dedo); } catch { /* ya se fue */ } });
    g.addEventListener('pointermove', (e) => {
      if (e.pointerId !== dedo) return; const dx = e.clientX - x, dy = e.clientY - y, antes = corrido; corrido += Math.hypot(dx, dy); x = e.clientX; y = e.clientY;
      if (corrido > 7) { if (antes <= 7) g.classList.add('girando'); this.reto()?.bola?.gira(dx, dy); }
    });
    const fin = (e: PointerEvent) => { if (e.pointerId !== dedo) return; dedo = -1; g.classList.remove('girando'); const b = this.reto()?.bola; if (corrido > 7) b?.suelta(); else if (sobre && e.type === 'pointerup') b?.paso(sobre as 'arriba'); };
    g.addEventListener('pointerup', fin); g.addEventListener('pointercancel', fin); g.addEventListener('contextmenu', (e) => e.preventDefault());
    return (n) => { if (n.tipo !== 'bola') return; g.classList.toggle('apagada', !n.color); botones.forEach((b) => (b.disabled = !n.color)); centro.style.background = n.color ?? 'transparent'; };
  }
}
