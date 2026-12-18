# CLAUDE.md

Este archivo da contexto a Claude Code sobre el proyecto **Perseverancia**.

## Descripción del proyecto
Claude me ayuda a crear una simulación en 3D del rover Perseverance de la NASA, que explora Marte. La idea es construirla paso a paso en una clase de 60 minutos, de forma simple y visual, para que se pueda ver y manejar en el navegador.

- Repositorio: https://github.com/danisilvapandora/Perseverancia (rama `main`)
- Juego en vivo (desarrollo): http://localhost:5173

## Estructura
```
Perseverancia/
├── CLAUDE.md                 ← este archivo (contexto + registro del proceso)
├── plan.md                   ← plan aprobado del paisaje de Marte
└── marte-3d/                 ← el juego (Vite + Three.js)
    ├── index.html            ← página + panel de ayuda
    ├── vite.config.js        ← puerto 5173, no vigilar modelos (OneDrive), proxy /nasa
    ├── package.json          ← scripts dev / build / check
    ├── src/
    │   ├── main.js           ← escena: terreno, cielo, sol, rocas, lunas, polvo, rover, huellas, cámara
    │   ├── mision/
    │   │   ├── luz.js        ← tiempo de luz Tierra→Marte (órbitas JPL)
    │   │   ├── telemetria.js ← patrón Open MCT: objetos + proveedores
    │   │   └── panel.js      ← control de misión en pantalla (tecla T)
    │   └── camaras/
    │       ├── fotos.js      ← fotos reales escogidas a mano por cámara
    │       └── camaras.js    ← puntos sobre las cámaras, obturador, flash y visor de fotos
    ├── scripts/check.mjs     ← revisión automática con Chrome invisible
    ├── public/models/perseverance.glb  ← modelo oficial NASA (5 MB, Draco)
    ├── public/draco/         ← decodificador Draco de Three.js
    └── capturas/             ← capturas de check (ignorada en git)
```

## Comandos útiles
```
cd marte-3d
npm install       # dependencias (three, vite, playwright-core)
npm run dev       # servidor en http://localhost:5173
npm run check     # capturas + errores de consola + pruebas del rover y del control de misión
```
En esta máquina Node, Git y GitHub CLI se instalaron hoy: si la terminal no los encuentra, reiniciarla o usar
`C:\Program Files\nodejs`, `C:\Program Files\Git\cmd` y `C:\Program Files\GitHub CLI`.

## Controles del juego
| Tecla | Acción |
|-------|--------|
| W / S | avanzar / retroceder el rover |
| A / D | girar (también sin moverse) |
| Arrastrar · rueda · clic derecho | mirar alrededor · zoom · desplazar |
| C | modo película (cámara automática) |
| T | mostrar / ocultar el control de misión |
| Clic en un punto que brilla | la cámara toma una foto real de Marte |
| Clic en la foto · ← → · Esc | ampliar · más fotos de esa cámara · volver al juego |

## Convenciones
- Idioma de comunicación: español.
- Código simple y comentado para que se entienda en clase.
- Tras cada mejora grande: `npm run check`, mirar la captura y corregir.
- Commits con autor `danisilvapandora` y correo noreply de GitHub.

## Registro del proceso (2026-12-17)

### 1. Preparación
- Se creó `CLAUDE.md` y se definió el objetivo: simulación 3D de Perseverance en una clase de 60 min.
- Se instalaron GitHub CLI (sesión `danisilvapandora`), Git y Node.js LTS (v26) con winget.
- Se creó el repo local y se conectó a GitHub.
- Se configuró la barra de estado de Claude Code (`~/.claude/statusline.ps1`): carpeta, rama, modelo y % de contexto.

### 2. Paisaje de Marte (plan en `plan.md`)
- Proyecto `marte-3d/` con Vite + Three.js; servidor prendido en menos de 2 min.
- `npm run check`: Playwright (`playwright-core`) con el Chrome ya instalado, sin descargar navegadores.
- Rondas: escena base → cielo con shader, dunas con crestas y color, 320 rocas, Fobos y Deimos, polvo, cámara de cine → colores corregidos (cielo caramelo, rocas iluminadas, lunas pálidas) → sol más marcado → disco solar redondo (dirección normalizada por píxel). Todas sin errores.

### 3. Modelo interactivo
- OrbitControls (girar, zoom, desplazar), modo película con C y panel de ayuda.

### 4. Rover real de la NASA
- Modelo oficial descargado de NASA-3D-Resources a `public/models/perseverance.glb` (comprimido con Draco).
- Tamaño real: escala uniforme ajustada a 3 × 2.7 × 2.2 m sin contar el brazo → queda 3.26 × 2.85 × 1.94 m (las proporciones del modelo no calzan exacto).
- Manejo con WASD, se apoya e inclina con el terreno (altura exacta de la malla), choca con rocas grandes, deja huellas con surcos (InstancedMesh) y la cámara lo sigue. El sol y sus sombras acompañan al rover.
- Cámaras del rover (para usar al final): `lens` (SuperCam), `Mastcam_Z_cams`, `NavCams`, `hazcams_front`, `hazcams_rear`, `WATSON`, `Up_Look_Camera`, `Down_Look_Camera`.

### 5. Control de misión (datos reales de Percy)
- Patrón Open MCT: cada dato es un objeto con nombre, unidad y `hints` (dominio / rango); los proveedores entregan historial (`request`) y valores en vivo (`subscribe`).
- 4 datos con valor, gráfica de toda la misión y frase simple:
  - Distancia recorrida: 45.28 km (NASA, historial de manejos M20)
  - Altura del terreno: −1938 m, subió 632 m desde Jezero (NASA)
  - Inclinación: 7.6°, récord 20.7° (NASA)
  - Tiempo de luz Tierra → Marte: ~8.6 min, calculado en vivo con órbitas JPL
- Encabezado con el Sol marciano actual en vivo. Tecla T lo oculta. Sin fotos (son del acto 3).

### 6. Acto 3: las cámaras de Percy toman fotos reales (2026-12-18)
- 4 puntos que brillan sobre `Mastcam_Z_cams`, `NavCams`, `hazcams_front` y `WATSON`; al pasar el mouse dicen nombre, qué hace y a cuántos metros del suelo está.
- Clic: sonido de obturador (hecho con Web Audio, sin archivos), obturador, flash y la foto llega línea por línea ("Recibiendo desde Marte…"). Clic amplía a pantalla completa, ← → recorre las fotos de esa cámara, Esc vuelve. Mientras se mira, el rover se detiene y las flechas no lo manejan.
- Fotos de la API de imágenes crudas (`feed=raw_images`, por cámara con `search=|MCZ_LEFT|`, `|NAVCAM_LEFT|`, `|FRONT_HAZCAM_LEFT_A|`, `|SHERLOC_WATSON|`). Se revisaron ~500 en hojas de contacto y se escogieron 21 (soles 2065–2072): horizontes, el brazo sobre el suelo y rocas de cerca. Cada foto dice cámara, sol y hace cuántos días.
- Filtros aprendidos: en Mastcam-Z `L0_RGB`/`R0_RGB` = color y `RGB_ND6` = fotos del Sol; NavCam tiene muchas de cielo vacío; WATSON trae versiones grises y azules (luz UV) que se descartan.
- La lista es fija (escogida a mano): para fotos más nuevas hay que repetir la selección. Las fotos pasan por el proxy `/nasa`.

### Problemas encontrados y soluciones
- **Vite se caía (EBUSY)** al descargar el `.glb`: OneDrive bloquea el archivo → `vite.config.js` no vigila `public/models`, `public/draco` ni `capturas`.
- **Chrome invisible va a ~2 FPS** (dibuja con la CPU) → `check` usa `window.__simularManejo` para probar el manejo con pasos fijos.
- **La NASA bloquea CORS y a HeadlessChrome** → proxy de Vite `/nasa` que se identifica como `marte-3d-clase`. Solo funciona con `npm run dev`; para publicar como sitio estático habría que resolverlo de otra forma.
- **Distancia en 0 a mitad de manejo**: los puntos `final: "m"` no traen distancia total → se usan solo los de fin de manejo (`final: "y"`, 556 puntos).
- Verificación del tiempo de luz: 11.3 min al aterrizar (NASA: ~11 min 22 s) y 21 min en la conjunción solar de 2023.
- **Puntos de Mastcam y WATSON fuera de lugar** tras manejar: se medían con posiciones viejas del modelo → `modelo.updateWorldMatrix(true, true)` antes de medir.
- **El mástil del modelo oficial viene plegado** sobre la cubierta (como en el viaje): Mastcam-Z y NavCam quedan a ~1.4 m y juntas; los puntos se separan solos si se tapan.

### Qué revisa `npm run check`
1. Que el rover cargue (tamaño y cámaras en la consola).
2. Que los 4 datos del control de misión carguen con número, unidad y proveedor.
3. Que la tecla T oculte y vuelva a mostrar el panel.
4. Que el rover se mueva con W y deje huellas (también en el recorrido simulado).
5. Que se vean los 4 puntos de las cámaras y que cada una abra y revele una foto real (con sol y hace cuántos días); que → muestre otra, el clic amplíe y Esc cierre.
6. Que no haya errores de consola ni respuestas HTTP fallidas.
Capturas: `ultima.png`, `mision.png`, `mision-oculta.png`, `rover.png`, `huellas.png`, `camaras.png`, `foto.png` (foto abierta), `foto-revelando.png`, `foto-ampliada.png`, `foto-<cámara>.png`.

### Commits en GitHub
1. `CLAUDE.md` inicial
2. Paisaje de Marte 3D + `npm run check` + `plan.md`
3. Modelo interactivo
4. Rover oficial de la NASA (con el modelo de 5 MB)
5. Control de misión con telemetría real

## Próximos pasos
- Opcional: elegir fotos nuevas automáticamente de la API (hoy la lista es fija).
- Para publicar como sitio estático: resolver el proxy `/nasa` (datos y fotos).
