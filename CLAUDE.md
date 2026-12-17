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
- [ ] Escena base (terreno, cielo, luces).
- [ ] Modelo 3D del rover.
- [ ] Movimiento y controles.
- [ ] Pruebas y cierre.

## Notas importantes
<!-- Decisiones, restricciones o cosas a tener en cuenta. -->
