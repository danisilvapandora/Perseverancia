// npm run check: abre la página en Chrome invisible, guarda capturas y lista errores de consola.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const URL = process.env.URL || 'http://localhost:5173';
const CARPETA = 'capturas';
mkdirSync(CARPETA, { recursive: true });

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

const errores = [];
const mensajes = [];
page.on('console', (m) => {
  if (m.type() === 'error') errores.push(m.text());
  else if (m.type() === 'log') mensajes.push(m.text());
});
page.on('pageerror', (e) => errores.push(String(e)));
page.on('response', (r) => { if (r.status() >= 400) errores.push(`HTTP ${r.status()} ${r.url()}`); });

await page.goto(URL, { waitUntil: 'networkidle' });

// 1) Esperar al rover
try {
  await page.waitForFunction(() => window.__rover?.listo, null, { timeout: 60000 });
} catch {
  errores.push('El rover no terminó de cargar en 60 s');
}
await page.waitForTimeout(1500);
const sello = new Date().toISOString().replace(/[:.]/g, '-');
await page.screenshot({ path: `${CARPETA}/marte-${sello}.png` });
await page.screenshot({ path: `${CARPETA}/ultima.png` });

// 1b) Control de misión: los 4 datos reales deben cargar con número, nombre, unidad y proveedor
let mision = null;
try {
  await page.waitForFunction(() => window.__mision && window.__mision.listos === window.__mision.total, null, { timeout: 60000 });
} catch {
  errores.push('El control de misión no cargó sus 4 datos en 60 s');
}
mision = await page.evaluate(() => window.__mision && { listos: window.__mision.listos, total: window.__mision.total, datos: window.__mision.datos });
await page.waitForTimeout(500);
await page.screenshot({ path: `${CARPETA}/mision.png` });
const ESPERADOS = ['percy.distancia', 'percy.altura', 'percy.inclinacion', 'tierra.luz'];
for (const id of ESPERADOS) {
  const d = mision?.datos?.[id];
  if (!d) { errores.push(`Control de misión: falta el dato ${id}`); continue; }
  if (!Number.isFinite(d.valor) || !d.unidad || !d.proveedor || d.puntos < 2) {
    errores.push(`Control de misión: dato ${id} incompleto (${JSON.stringify(d)})`);
  }
}
// Tecla T: oculta y vuelve a mostrar
// (Chrome invisible va a ~2 FPS: se espera a que el panel cambie, con tope de 10 s)
const esperarVisibilidad = (quiero) => page.waitForFunction(
  (v) => (getComputedStyle(document.getElementById('control-mision')).visibility === 'visible') === v,
  quiero, { timeout: 10000 }
).then(() => true, () => false);
await page.keyboard.press('t');
const ocultoConT = await esperarVisibilidad(false);
await page.screenshot({ path: `${CARPETA}/mision-oculta.png` });
await page.keyboard.press('t');
const vuelveConT = await esperarVisibilidad(true);
if (!ocultoConT) errores.push('La tecla T no ocultó el control de misión');
if (!vuelveConT) errores.push('La tecla T no volvió a mostrar el control de misión');

// 2) Manejar: avanzar con W y girar con A
await page.keyboard.down('w');
await page.waitForTimeout(2500);
await page.keyboard.down('a');
await page.waitForTimeout(1500);
await page.keyboard.up('a');
await page.keyboard.up('w');
await page.waitForTimeout(1200);
await page.screenshot({ path: `${CARPETA}/rover.png` });
const estado = await page.evaluate(() => window.__estadoRover?.());

// 3) Recorrido simulado (pasos fijos): avanzar, curva y avanzar; luego mirar las huellas desde atrás
await page.evaluate(() => {
  window.__simularManejo(4, ['w']);
  window.__simularManejo(3, ['w', 'a']);
  window.__simularManejo(3, ['w']);
});
await page.waitForTimeout(2500);
await page.screenshot({ path: `${CARPETA}/huellas.png` });
const estadoSim = await page.evaluate(() => window.__estadoRover?.());
const modo = await page.textContent('#modo');
await browser.close();

// ---------- Reporte ----------
console.log(`Capturas: ${CARPETA}/ultima.png, ${CARPETA}/rover.png`);
console.log(`Modo: ${modo}`);
mensajes.filter((m) => /rover|cámaras/i.test(m)).forEach((m) => console.log(`[consola] ${m}`));
console.log(`Control de misión: ${mision?.listos ?? 0}/${mision?.total ?? 4} datos cargados (captura: ${CARPETA}/mision.png)`);
for (const [id, d] of Object.entries(mision?.datos ?? {})) {
  console.log(`  · ${d.nombre}: ${d.valor.toFixed(2)} ${d.unidad} — ${d.proveedor} (${d.puntos} puntos)`);
}
console.log(`Tecla T: oculta=${ocultoConT ? 'sí' : 'NO'}, vuelve a mostrar=${vuelveConT ? 'sí' : 'NO'}`);
if (estado) {
  console.log(`Rover recorrió ${estado.distancia.toFixed(1)} m, huellas: ${estado.huellas}, FPS (Chrome invisible): ${estado.fps.toFixed(1)}`);
  // Chrome invisible renderiza por CPU (~2 FPS), así que basta con comprobar que se movió
  if (estado.distancia < 0.5) errores.push('El rover no se movió con W');
  // con 1–2 FPS avanza poco: basta 1 huella aquí (el recorrido simulado revisa la cantidad)
  if (estado.huellas < 1) errores.push('El rover no dejó huellas');
} else {
  errores.push('No se pudo leer el estado del rover');
}
if (estadoSim) {
  console.log(`Recorrido simulado: ${estadoSim.distancia.toFixed(1)} m del inicio, huellas: ${estadoSim.huellas} (captura: ${CARPETA}/huellas.png)`);
  if (estadoSim.huellas < 40) errores.push('El recorrido simulado no dejó suficientes huellas');
}

if (errores.length) {
  console.log(`Errores (${errores.length}):`);
  errores.forEach((e, i) => console.log(`  ${i + 1}. ${e}`));
  process.exit(1);
} else {
  console.log('Sin errores de consola.');
}
