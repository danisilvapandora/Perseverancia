# Plan: Paisaje de Marte en 3D (Vite + Three.js)

## Objetivo
Paisaje de Marte "de película": dunas, rocas, cielo color caramelo con polvo, sol de tarde con luz cálida y sombras suaves, y las lunas Fobos y Deimos. Visible en vivo en el navegador de Cursor.

## Pasos
1. **Preparar entorno**
   - Instalar Node.js LTS con winget.
   - Crear la carpeta `marte-3d/` dentro de `Perseverancia`.
2. **Primera versión rápida (< 2 min)**
   - Proyecto Vite + Three.js.
   - Prender `npm run dev` → http://localhost:5173.
   - Escena base: terreno con dunas, cielo caramelo, sol de tarde, sombras suaves y niebla de polvo.
3. **Revisión automática: `npm run check`**
   - Playwright (`playwright-core`) con el Chrome instalado (`channel: 'chrome'`), en modo invisible, sin descargar navegadores.
   - Guarda captura en `marte-3d/capturas/` (`ultima.png` + una con fecha).
   - Lista errores de consola y respuestas HTTP fallidas.
4. **Mejoras (máximo 3 rondas)**
   - Rocas, Fobos y Deimos, partículas de polvo, más relieve en las dunas y cámara cinematográfica.
   - Correr `check` tras cada mejora grande, mirar la captura y corregir.
5. **Criterio de listo**
   - `check` sin errores de consola.
   - La captura muestra: dunas, rocas, cielo caramelo con polvo, sol cálido con sombras suaves, Fobos y Deimos.

## Resultado
| Ronda | Cambios | Errores |
|-------|---------|---------|
| 0 | Escena base (dunas, cielo, sol, niebla) | 1 (favicon 404 → corregido) |
| 1 | Cielo con shader y halo, dunas con crestas y color, 320 rocas, lunas, polvo, cámara | 0 |
| 2 | Cielo más caramelo, rocas iluminadas, lunas pálidas, polvo suave | 0 |
| 3 | Sol más marcado, Fobos más grande, polvo más visible | 0 |
| 4 | Disco del sol redondo y nítido (normalizar dirección por píxel) | 0 |

## Comandos
```
cd marte-3d
npm install
npm run dev     # servidor en http://localhost:5173
npm run check   # captura + errores de consola
```
