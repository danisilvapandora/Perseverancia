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

// 4) Acto 3: clic en cada cámara de Percy → debe abrir una foto real de Marte
const CAMARAS_PERCY = ['mastcam', 'navcam', 'hazcam', 'watson'];
const fotos = [];
let puntos = [], fotoFlecha = null, fotoAmpliada = false;
try {
  await page.waitForFunction(() => window.__fotos?.().puntos.length === 4, null, { timeout: 10000 });
} catch {
  errores.push('No aparecieron los 4 puntos de las cámaras');
}
puntos = (await page.evaluate(() => window.__fotos?.().puntos)) ?? [];
await page.screenshot({ path: `${CARPETA}/camaras.png` });
// Espera a que la foto haya llegado y terminado de revelarse (tope 30 s)
const esperarFoto = (indice) => page.waitForFunction(
  (i) => { const f = window.__fotos(); return f.abierta && f.lista && f.ancho > 0 && f.indice === i; },
  indice, { timeout: 30000 }
).then(() => true, () => false);
const leerFoto = () => page.evaluate(() => window.__fotos());

for (const id of CAMARAS_PERCY) {
  const punto = page.locator(`.camara-punto[data-camara="${id}"]`);
  if (!(await punto.isVisible())) { errores.push(`El punto de la cámara ${id} no se ve`); continue; }
  await punto.click({ force: true }); // force: el punto se mueve con el rover
  if (id === CAMARAS_PERCY[0]) {
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${CARPETA}/foto-revelando.png` }); // obturador / flash / revelado
  }
  const ok = await esperarFoto(0);
  const f = await leerFoto();
  fotos.push({ id, ok, ...f });
  await page.screenshot({ path: `${CARPETA}/foto-${id}.png` });
  if (id === CAMARAS_PERCY[0]) {
    await page.screenshot({ path: `${CARPETA}/foto.png` });
    // Flecha derecha: otra foto de la misma cámara
    await page.keyboard.press('ArrowRight');
    fotoFlecha = { ok: await esperarFoto(1), ...(await leerFoto()) };
    // Clic en la foto: ampliar
    await page.click('#foto-percy .visor');
    await page.waitForTimeout(600);
    fotoAmpliada = (await leerFoto()).ampliada;
    await page.screenshot({ path: `${CARPETA}/foto-ampliada.png` });
  }
  // Esc: volver al juego
  await page.keyboard.press('Escape');
  const cerro = await page.waitForFunction(() => !window.__fotos().abierta, null, { timeout: 5000 }).then(() => true, () => false);
  if (!cerro) errores.push(`Esc no cerró la foto de ${id}`);
}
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
console.log(`Cámaras de Percy: ${puntos.filter((p) => p.visible).length}/4 puntos visibles (captura: ${CARPETA}/camaras.png)`);
for (const f of fotos) {
  console.log(`  · ${f.nombre}: foto ${f.indice + 1}/${f.total}, Sol ${f.sol}, ${f.ancho}×${f.alto} px — ${f.ok ? 'revelada' : 'NO LLEGÓ'} (${CARPETA}/foto-${f.id}.png)`);
  if (!f.ok || f.ancho < 300) errores.push(`La cámara ${f.id} no abrió una foto real`);
  if (!/Sol \d+/.test(f.texto) || !/(hace \d+ días?|hoy)/.test(f.texto)) errores.push(`La foto de ${f.id} no dice sol y hace cuántos días: ${f.texto}`);
}
if (fotos.length < 4) errores.push(`Solo ${fotos.length}/4 cámaras abrieron foto`);
if (fotoFlecha) {
  console.log(`  · Flecha →: foto ${fotoFlecha.indice + 1}/${fotoFlecha.total} ${fotoFlecha.ok ? 'revelada' : 'NO LLEGÓ'} · clic amplía: ${fotoAmpliada ? 'sí' : 'NO'} · Esc cierra: sí`);
  if (!fotoFlecha.ok) errores.push('La flecha → no mostró otra foto');
  if (!fotoAmpliada) errores.push('El clic no amplió la foto');
}
console.log(`  Capturas: ${CARPETA}/foto.png (foto abierta), foto-revelando.png, foto-ampliada.png`);

if (errores.length) {
  console.log(`Errores (${errores.length}):`);
  errores.forEach((e, i) => console.log(`  ${i + 1}. ${e}`));
  process.exit(1);
} else {
  console.log('Sin errores de consola.');
}
