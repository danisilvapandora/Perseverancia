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
if (estado) {
  console.log(`Rover recorrió ${estado.distancia.toFixed(1)} m, huellas: ${estado.huellas}, FPS (Chrome invisible): ${estado.fps.toFixed(1)}`);
  // Chrome invisible renderiza por CPU (~2 FPS), así que basta con comprobar que se movió
  if (estado.distancia < 0.5) errores.push('El rover no se movió con W');
  if (estado.huellas < 4) errores.push('El rover no dejó huellas');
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
