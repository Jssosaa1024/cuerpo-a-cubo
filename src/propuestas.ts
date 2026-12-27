/** Ideas para la próxima tanda. `verificacion/propuestas.ts` comprueba que el ejemplo de cada una tenga solución. */
export interface Propuesta { nombre: string; que: string; tema: string; error: string }
export const PROPUESTAS: Propuesta[] = [
  { nombre: 'El cubo de a + b', que: 'Pides bloques a la bodega y armas un cubo de lado a + b.', tema: 'Binomio al cubo', error: 'Creer que (a + b)³ es a³ + b³: con dos cubos quedan seis huecos.' },
  { nombre: 'La rampa exacta', que: 'Unes tramos de rampa hasta llegar justo a una plataforma.', tema: 'Pendiente y sistemas de ecuaciones', error: 'Promediar las pendientes sin mirar cuánto avanza cada tramo.' },
  { nombre: 'La banda de máquinas', que: 'Ordenas máquinas que suman o multiplican para que salga el bloque pedido.', tema: 'Composición de funciones', error: 'Creer que el orden de las operaciones no importa.' },
  { nombre: 'Las dos urnas', que: 'Pasas bolas de una urna a otra hasta que en las dos sea igual de probable sacar roja.', tema: 'Probabilidad y fracciones equivalentes', error: 'Creer que donde hay más rojas es más probable sacar roja.' },
  { nombre: 'El empaque mínimo', que: 'Acomodas cubitos en una caja que gaste el menor papel posible.', tema: 'Volumen y superficie', error: 'Creer que dos cajas con el mismo volumen gastan el mismo papel.' },
  { nombre: 'La grúa', que: 'Escoges el largo y el ángulo del brazo para dejar la carga en su marca.', tema: 'Seno y coseno', error: 'Creer que al doblar el ángulo la carga sube el doble.' },
  { nombre: 'El sello', que: 'Encadenas giros, reflejos y corrimientos hasta que el sello calce en su huella.', tema: 'Transformaciones del plano', error: 'Creer que girar y reflejar da lo mismo que reflejar y girar.' },
  { nombre: 'Las dos escaleras', que: 'Prevés los cubitos de una escalera larga y la completas con otra igual.', tema: 'Suma de 1 a n', error: 'Creer que una escalera del doble de alto gasta el doble de cubitos.' },
];
