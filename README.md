# Cuerpo a Cubo (nombre provisional)

Retos matemáticos en 3D contra el reloj. Cada prueba termina cuando la construcción queda bien hecha, sin botón de «listo».

    npm install
    npm run dev      # para jugar en local
    npm test         # reglas, soluciones, carrera y pistas
    npm run build    # deja el sitio en docs/, de donde publica GitHub Pages

## Dónde está cada cosa

- `src/geo/entero.ts`: geometría exacta con enteros. Decide si dos piezas se atraviesan.
- `src/retos/ensamble/`: el reto del cubo. `niveles.ts` tiene las tres pruebas; `logica.ts` decide cuándo está completo; `solucionador.ts` encuentra todas las soluciones.
- `src/escena/`: el estudio de televisión y dónde va cada cosa según la pantalla.
- `src/red/`: la carrera. `Sesion` no sabe qué red usa; hoy `TransporteLocal` une pestañas del mismo navegador (`?sala=prueba&yo=Ana`). Para jugar por internet falta escribir otra clase `Transporte`.
- `blender/utileria.py`: crea el foco y la cámara de TV en Blender y los exporta a `public/modelos/`.
- `verificacion/repertorio.ts`: comprueba por fuerza bruta que los retos propuestos tienen solución.

## Sumar una prueba de ensamble

Agrega un elemento a `NIVELES`. `npm test` falla si no tiene solución.
Un reto de otro tipo va en su propia carpeta de `src/retos/`, con su lógica, su vista y su manera de decir «completo».

## Licencias

Three.js: MIT. Fuentes Bowlby One e Instrument Sans: SIL OFL 1.1. Modelos y efectos de sonido: hechos para este juego.
