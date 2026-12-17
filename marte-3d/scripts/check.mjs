// npm run check: abre la página en Chrome invisible, guarda captura y lista errores de consola.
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
page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
page.on('pageerror', (e) => errores.push(String(e)));
page.on('response', (r) => { if (r.status() >= 400) errores.push(`HTTP ${r.status()} ${r.url()}`); });

await page.goto(URL, { waitUntil: 'networkidle' });
await page.waitForTimeout(3000);

const archivo = `${CARPETA}/marte-${new Date().toISOString().replace(/[:.]/g, '-')}.png`;
await page.screenshot({ path: archivo });
await page.screenshot({ path: `${CARPETA}/ultima.png` });
await browser.close();

console.log(`Captura: ${archivo}`);
if (errores.length) {
  console.log(`Errores de consola (${errores.length}):`);
  errores.forEach((e, i) => console.log(`  ${i + 1}. ${e}`));
  process.exit(1);
} else {
  console.log('Sin errores de consola.');
}
