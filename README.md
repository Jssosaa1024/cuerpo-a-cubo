# Cuerpo a Cubo (nombre provisional)

Puzzles matemáticos en 3D. Cada uno termina cuando queda armado, sin botón de «listo» y sin contestar preguntas.

La portada (`app/index.html`) es el **taller**: un entorno sencillo para probar puzzles. El concurso de tres pruebas contra el reloj está en `app/programa.html`.

    npm install
    npm run dev      # para jugar en local
    npm test         # reglas, soluciones, carrera y pistas
    npm run build    # deja el sitio en docs/, de donde publica GitHub Pages

## El taller

- `src/taller/reto.ts`: lo que un puzzle debe saber hacer (`RetoVivo`) y su ficha para el menú (`FichaReto`).
- `src/taller/mesa.ts`, `gestos.ts`, `consola.ts`: cámara, dedos y ratón, y mandos. Son iguales para todos los puzzles.
- `src/taller/fichas.ts`: base de los puzzles de bandeja y ranuras. Trae arrastrar, tocar y tocar, teclado, cambiar dos fichas y deshacer; cada puzzle solo dice dónde están las ranuras y qué pasa al llenarlas.
- `src/retos/`: los catorce puzzles. En cada carpeta, `logica.ts` o `rompecabezas.ts` guarda los niveles y decide cuándo está completo; `reto.ts` es lo que se ve.
  - Primera tanda: `ensamble/`, `sombra/` y `cubitos/` (La escultura al doble y Tres sombras).
  - Segunda tanda: `rectangulo/` (factorización), `movil/` (ecuaciones), `florero/` (razón de cambio), `datos/` (media y mediana), `dados/` (probabilidad), `engranajes/` (razones) y `viga/` (Pitágoras).
  - Tercera tanda: `binomio/` (binomio al cubo), `rampa/` (pendiente y sistemas de ecuaciones) y `banda/` (composición de funciones).
- Niveles: los primeros de cada puzzle cambian las medidas; desde `dificiles` cada uno pide una idea más. `novedad(nivel)` es la regla nueva, y se cuenta sola la primera vez que se abre ese nivel.
- `pruebas/versiones.test.ts` y `tanda2.test.ts`: cada nivel tiene solución, y al azar casi nunca se acierta.
- `pruebas/imagen/taller.mjs`: juega todos los niveles hasta el final con toques simulados. Con `TODAS=1` guarda fotos de cada uno, y con `DESDE=5` empieza en el sexto.

Para sumar un nivel, agrega un elemento a la lista del final de su `logica.ts` (`MOVILES`, `RUTAS`, `BANDAS`…) o a `ROMPECABEZAS`. `npm test` avisa si no tiene solución. Para sumar un puzzle, escribe su `FichaReto` y agrégala a `FICHAS` en `src/main.ts`. La ficha pide el objetivo, el error común que corrige y qué puede explicar un compañero que ya lo resolvió.

## El concurso

- `src/geo/entero.ts`: geometría exacta con enteros. Decide si dos piezas se atraviesan.
- `src/retos/ensamble/`: el reto del cubo. `niveles.ts` tiene las tres pruebas; `logica.ts` decide cuándo está completo; `solucionador.ts` encuentra todas las soluciones.
- `src/escena/`: el estudio de televisión y dónde va cada cosa según la pantalla.
- `src/red/`: la carrera. `Sesion` no sabe qué red usa; hoy `TransporteLocal` une pestañas del mismo navegador (`?sala=prueba&yo=Ana`). Para jugar por internet falta escribir otra clase `Transporte`.
- `blender/utileria.py`: crea el foco y la cámara de TV en Blender y los exporta a `public/modelos/`.
- `verificacion/repertorio.ts` y `propuestas.ts`: comprueban por fuerza bruta que los retos propuestos tienen solución. Las ideas de la próxima tanda están en `src/propuestas.ts` y salen al final del menú.

### Sumar una prueba de ensamble

Agrega un elemento a `NIVELES`. `npm test` falla si no tiene solución.

## Licencias

Three.js: MIT. Fuentes Bowlby One e Instrument Sans: SIL OFL 1.1. Modelos y efectos de sonido: hechos para este juego.
