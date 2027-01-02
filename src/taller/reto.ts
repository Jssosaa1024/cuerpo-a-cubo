import type * as THREE from 'three';
import type { Mesa } from './mesa.ts';

/** Un toque del dedo o del ratón, ya convertido en un rayo dentro de la escena. */
export interface Punto { x: number; y: number; rayo: THREE.Ray; tactil: boolean; secundario: boolean }

export interface Rect { x: number; y: number; ancho: number; alto: number }

/** Lo que un reto puede pedirle a la consola de mandos. */
export type Mando =
  | { tipo: 'boton'; id: string; texto: string; principal?: boolean; apagado?: boolean; pulsa(): void }
  | { tipo: 'opciones'; id: string; valor: string; opciones: { id: string; texto: string }[]; cambia(id: string): void }
  | { tipo: 'contador'; id: string; texto: string; valor: number; min: number; max: number; paso: number; cambia(v: number): void; pide: { texto: string; pulsa(): void } }
  | { tipo: 'pasos'; id: string; texto: string; menos: string; mas: string; apagado?: boolean; mueve(d: 1 | -1): void }
  | { tipo: 'bola'; id: string; color: string | null };

export interface RetoVivo {
  grupo: THREE.Group;
  /** Lo que la cámara debe encuadrar, y desde dónde se mira al empezar. */
  caja: THREE.Box3;
  mirada: { yaw: number; pitch: number };
  /** Piezas que esperan en una bandeja fija de la pantalla. */
  enBandeja?: number;
  /** El arrastre pinta casillas: hay que pasar por todas, aunque el dedo vaya rápido. */
  trazoFino?: boolean;
  /** true si agarró algo; si no, el arrastre gira la vista. */
  abajo(p: Punto): boolean;
  mueve(p: Punto): void;
  suelta(p: Punto): void;
  /** Llegó otro dedo: deshace lo que el primero tenía a medias. */
  cancela(): void;
  toca(p: Punto): void;
  larga?(p: Punto): void;
  sobre?(p: Punto | null): void;
  bola?: { gira(dx: number, dy: number): void; suelta(): void; paso(que: Paso): void };
  mandos(): Mando[];
  tecla?(k: string, mayus: boolean): boolean;
  /** Rótulos de medidas, pegados a puntos de la escena. */
  etiquetas?(): { texto: string; en: THREE.Vector3; clase?: string }[];
  mensaje(): { texto: string; alerta?: boolean };
  completo(): boolean;
  /** Qué se cuenta al terminar. */
  cierre(): { estrellas: 1 | 2 | 3; dato: string };
  celebra(): void;
  foto(): string;
  pon(foto: string): void;
  actualiza(dt: number): void;
  quita(): void;
}
export type Paso = 'izquierda' | 'derecha' | 'arriba' | 'abajo' | 'ladeoIzq' | 'ladeoDer';

export interface Contexto {
  mesa: Mesa;
  /** Una jugada quedó hecha: se guarda para deshacer y se revisa si ya terminó. */
  jugada(): void;
  /** Cambió algo que se ve en la consola, sin ser una jugada. */
  refresca(): void;
}

export interface FichaReto {
  id: string;
  nombre: string;
  /** Qué se hace, en una frase. */
  que: string;
  tema: string;
  /** Lo que debería poder hacer el jugador al terminar. */
  objetivo: string;
  /** El error común que la construcción deja ver. */
  error: string;
  /** Lo que puede explicar quien ya lo resolvió. */
  companero: string;
  /** La matemática que acaba de usar; solo se ve al terminar. */
  idea(version: number): string;
  controles: { dedo: string[]; raton: string[] };
  versiones: string[];
  /** Desde cuál nivel empiezan los más difíciles. */
  dificiles?: number;
  /** Lo que cambia en este nivel: una regla o una idea nueva. Se cuenta al abrirlo por primera vez. */
  novedad?(version: number): string | undefined;
  /** Estado a medio armar para la foto del menú. */
  muestra?: string;
  crea(ctx: Contexto, version: number): RetoVivo;
}

/** Deshacer y rehacer con fotos del estado. */
export class Historia {
  private atras: string[] = []; private delante: string[] = [];
  private ahora: string;
  constructor(inicial: string) { this.ahora = inicial; }
  guarda(f: string) { if (f === this.ahora) return false; this.atras.push(this.ahora); this.ahora = f; this.delante = []; return true; }
  deshace() { const f = this.atras.pop(); if (f === undefined) return null; this.delante.push(this.ahora); return (this.ahora = f); }
  rehace() { const f = this.delante.pop(); if (f === undefined) return null; this.atras.push(this.ahora); return (this.ahora = f); }
  get puedeDeshacer() { return this.atras.length > 0; }
  get puedeRehacer() { return this.delante.length > 0; }
}
export const COLORES = ['#f2503b', '#2c4bd8', '#f4b52e', '#1b8a5f', '#7d3fa6', '#f07ba6', '#56bcd6', '#b9551f'];
export const suave = (dt: number, k: number) => 1 - Math.exp(-k * dt);
export const vibra = (ms = 8) => { try { navigator.vibrate?.(ms); } catch { /* sin vibración */ } };
