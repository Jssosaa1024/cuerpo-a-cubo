/** Efectos hechos por código (Web Audio). No se descarga ningún archivo. */
let ctx: AudioContext | null = null;
export const sonido = {
  activo: true,
  despierta() { try { ctx ??= new AudioContext(); void ctx.resume(); } catch { this.activo = false; } },
  nota(hz: number, dur: number, tipo: OscillatorType = 'triangle', vol = 0.12, espera = 0, hasta = hz) {
    if (!ctx || !this.activo) return;
    const t = ctx.currentTime + espera, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(hasta, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
  },
  toma() { this.nota(420, 0.07, 'triangle', 0.1, 0, 560); },
  giro() { this.nota(240, 0.06, 'square', 0.035, 0, 180); },
  encaja() { this.nota(190, 0.13, 'triangle', 0.22, 0, 90); this.nota(760, 0.05, 'sine', 0.05); },
  choca() { this.nota(130, 0.2, 'sawtooth', 0.06, 0, 95); },
  conteo(ultimo: boolean) { this.nota(ultimo ? 880 : 440, ultimo ? 0.4 : 0.14, 'triangle', 0.14); },
  triunfo() { [523, 659, 784, 1047, 1319].forEach((h, i) => this.nota(h, 0.32, 'triangle', 0.13, i * 0.09)); },
};
