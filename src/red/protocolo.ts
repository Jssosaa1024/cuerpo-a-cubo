import type { Colocacion } from '../retos/ensamble/logica.ts';
/** Todo lo que viaja entre jugadores. No depende de quién lo transporta. */
export type Mensaje =
  | { t: 'hola'; id: string; nombre: string; respuesta?: boolean }
  | { t: 'inicio'; id: string; nivel: number; semilla: number }
  | { t: 'avance'; id: string; nivel: number; fraccion: number; ms: number }
  | { t: 'fin'; id: string; nivel: number; ms: number; colocacion: Colocacion }
  | { t: 'adios'; id: string };

export interface Transporte {
  envia(m: Mensaje): void;
  recibe(f: (m: Mensaje) => void): void;
  cierra(): void;
}

/** Une pestañas del mismo navegador. Sirve para probar la carrera sin servidor. */
export class TransporteLocal implements Transporte {
  private canal: BroadcastChannel;
  constructor(sala: string) { this.canal = new BroadcastChannel(`cuerpo-a-cubo:${sala}`); }
  envia(m: Mensaje) { this.canal.postMessage(m); }
  recibe(f: (m: Mensaje) => void) { this.canal.onmessage = (e: MessageEvent) => f(e.data as Mensaje); }
  cierra() { this.canal.close(); }
}
// Para jugar por internet falta una clase igual a TransporteLocal que use un canal
// de Supabase Realtime (channel.send / channel.on('broadcast')). El resto no cambia.
