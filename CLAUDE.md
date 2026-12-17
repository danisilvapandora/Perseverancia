# CLAUDE.md

Este archivo da contexto a Claude Code sobre el proyecto **Perseverancia**.

## Descripción del proyecto
Claude me ayuda a crear una simulación en 3D del rover Perseverance de la NASA, que explora Marte. La idea es construirla paso a paso en una clase de 60 minutos, de forma simple y visual, para que se pueda ver y manejar en el navegador.

## Objetivo de hoy
- Tener una simulación 3D funcional del rover Perseverance sobre un terreno marciano.
- Mantenerla simple, visual y que se pueda mostrar en el navegador.
- Entender qué se hace en cada paso (fines educativos).

## Plan sugerido (60 min)
| Tiempo | Etapa |
|--------|-------|
| 0-10 min | Definir alcance y tecnología (p. ej. HTML + Three.js) |
| 10-25 min | Escena base: cielo, terreno marciano, luces, cámara |
| 25-40 min | Modelo del rover: chasis, 6 ruedas, mástil, cámara, brazo |
| 40-50 min | Movimiento y controles (teclado), cámara que sigue al rover |
| 50-60 min | Detalles, pruebas y cierre |

## Estructura
<!-- Se completará a medida que se creen archivos. -->

## Comandos útiles
<!-- Se completará según la tecnología elegida. -->

## Convenciones
- Idioma de comunicación: español.
- Código simple y comentado para que se entienda en clase.

## Registro del proceso (2026-12-17)
Aquí se anota todo lo que hacemos hoy, en orden.

- [x] Se creó `CLAUDE.md` con la plantilla inicial.
- [x] Se definió el objetivo: simulación 3D de Perseverance en 60 minutos.
- [x] Se instaló Git y GitHub CLI; repo en https://github.com/danisilvapandora/Perseverancia
- [x] Se instaló Node.js LTS. Proyecto `marte-3d/` con Vite + Three.js (`npm run dev` → http://localhost:5173).
- [x] `npm run check`: Playwright con el Chrome instalado (headless), guarda captura en `marte-3d/capturas/` y lista errores de consola.
- [x] Paisaje de Marte en 3 rondas sin errores: dunas, rocas, cielo caramelo con polvo, sol de tarde con sombras suaves, Fobos y Deimos.
- [x] Ronda 4: disco del sol redondo y nítido con halo cálido (sin errores).
- [x] Modelo interactivo: OrbitControls (arrastrar, zoom, desplazar), WASD/flechas para caminar, C = modo película, panel de ayuda. `check` prueba la interacción (`capturas/interactivo.png`).
- [x] Rover real: modelo oficial NASA en `marte-3d/public/models/perseverance.glb` (Draco, decodificador en `public/draco/`). Escalado a tamaño real (ajuste a 3 × 2.7 × 2.2 m sin brazo → 3.26 × 2.85 × 1.94 m por proporciones del modelo). WASD para manejar, se inclina con el terreno, choca con rocas grandes, deja huellas y la cámara lo sigue. C = modo película.
- [x] Cámaras del rover (para usar al final): `lens` (SuperCam), `Mastcam_Z_cams`, `NavCams`, `hazcams_front`, `hazcams_rear`, `WATSON`, `Up_Look_Camera`, `Down_Look_Camera`.
- [x] Control de misión (tecla T), patrón Open MCT (objetos con nombre/unidad/hints + proveedores con request/subscribe) en `marte-3d/src/mision/`. 4 datos reales: distancia (45.28 km), altura (−1938 m) e inclinación (7.6°) del historial de manejos NASA M20 (solo puntos `final: "y"`), y tiempo de luz Tierra→Marte calculado en vivo con órbitas JPL. Cada uno con valor, gráfica de toda la misión y frase. La NASA bloquea CORS y a HeadlessChrome: se usa el proxy de Vite `/nasa` que se identifica como `marte-3d-clase`.
- Nota: Chrome invisible renderiza por CPU (~2 FPS); `check` usa `window.__simularManejo` para probar el manejo con pasos fijos.
- [ ] Escena base (terreno, cielo, luces).
- [ ] Modelo 3D del rover.
- [ ] Movimiento y controles.
- [ ] Pruebas y cierre.

## Notas importantes
<!-- Decisiones, restricciones o cosas a tener en cuenta. -->
