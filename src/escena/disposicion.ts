/** Ancho de la tarjeta de portada y resultado en pantalla horizontal; igual que en programa.css. */
export const anchoHoja = (ancho: number) => Math.min(400, ancho * 0.44);
/** Dónde va cada cosa en la pantalla, en píxeles CSS. Sirve igual para celular vertical, acostado y computador. */
export interface Disposicion {
  ancho: number; alto: number; vertical: boolean;
  cubo: { x: number; y: number; lado: number };
  celdas: { x: number; y: number }[];
  celda: number;
  repisas: { x: number; y: number; ancho: number }[];
}
export function dispone(ancho: number, alto: number, piezas: number, altoHoja = 0): Disposicion {
  const vertical = alto > ancho * 1.05;
  const celdas: { x: number; y: number }[] = [], repisas: Disposicion['repisas'] = [];
  if (vertical) {
    const arriba = 104, tablero = 184; // cabecera y mandos
    const porFila = Math.ceil(piezas / 2);
    const util = Math.min(ancho - 16, 560);
    const celda = Math.min(util / porFila, (alto - arriba - tablero) * 0.2);
    const yBase = alto - tablero - celda * 2 - 4;
    for (let i = 0; i < piezas; i++) {
      const f = Math.floor(i / porFila), c = i % porFila;
      celdas.push({ x: ancho / 2 + (c - (porFila - 1) / 2) * celda, y: yBase + (f + 0.5) * celda });
    }
    for (let f = 0; f < 2; f++) repisas.push({ x: ancho / 2, y: yBase + (f + 1) * celda - 5, ancho: celda * porFila });
    const zona = yBase - arriba;
    if (altoHoja) { // la tarjeta sube desde abajo: el cubo se queda con lo que sobra arriba
      const libre = Math.max(120, Math.min(alto - altoHoja, yBase) - 84);
      return { ancho, alto, vertical, celda, celdas, repisas, cubo: { x: ancho / 2, y: 84 + libre / 2, lado: Math.min(ancho * 0.42, libre * 0.53) } };
    }
    return { ancho, alto, vertical, celda, celdas, repisas, cubo: { x: ancho / 2, y: arriba + zona * 0.49, lado: Math.min(ancho * 0.42, zona * 0.53) } };
  }
  const cab = Math.min(76, alto * 0.16);
  const filas = Math.ceil(piezas / 2);
  const celda = Math.min((alto - cab - 14) / filas, 150, ancho * 0.13);
  const x0 = Math.max(14, ancho * 0.03), y0 = cab + (alto - cab - 10 - celda * filas) / 2;
  for (let i = 0; i < piezas; i++) celdas.push({ x: x0 + ((i % 2) + 0.5) * celda, y: y0 + (Math.floor(i / 2) + 0.5) * celda });
  for (let f = 0; f < filas; f++) repisas.push({ x: x0 + celda, y: y0 + (f + 1) * celda - 4, ancho: celda * 2 });
  let cubo = { x: ancho * 0.52, y: cab + (alto - cab) * 0.47, lado: Math.min((alto - cab) * 0.46, ancho * 0.24) };
  if (altoHoja) { // el cubo se corre para que la tarjeta no lo tape
    const izq = x0 + celda * 2, der = ancho * 0.96 - anchoHoja(ancho);
    cubo = { x: (izq + der) / 2, y: alto * 0.5, lado: Math.min(cubo.lado, (der - izq) * 0.53) };
  }
  return { ancho, alto, vertical, celda, celdas, repisas, cubo };
}
