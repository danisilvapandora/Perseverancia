// =====================================================================
//  Control de misión dentro del juego (tecla T para ocultar/mostrar)
//  Dibuja cada objeto de telemetría: nombre, valor + unidad, proveedor,
//  gráfica de toda la misión y una frase simple.
// =====================================================================
import { objetos, proveedorDe, valorRango, valorDominio, solActual } from './telemetria.js';

const CSS = `
#control-mision {
  position: fixed; top: 14px; right: 14px; width: 340px; max-height: calc(100vh - 28px);
  overflow-y: auto; padding: 12px 14px 10px; box-sizing: border-box;
  font: 12px/1.4 ui-monospace, Consolas, monospace; color: #fbe6d0;
  background: linear-gradient(180deg, rgba(30,14,6,.82), rgba(18,8,4,.78));
  border: 1px solid rgba(255,170,100,.35); border-radius: 10px;
  box-shadow: 0 0 24px rgba(255,120,40,.15), inset 0 0 40px rgba(0,0,0,.35);
  backdrop-filter: blur(6px);
  transition: opacity .35s, transform .35s;
  scrollbar-width: thin; scrollbar-color: #8a4a2e transparent;
}
#control-mision.oculto { opacity: 0; transform: translateX(30px); pointer-events: none; visibility: hidden; transition: opacity .35s, transform .35s, visibility 0s .35s; }
#control-mision header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 8px; letter-spacing: .08em; }
#control-mision header b { color: #ffb36b; font-size: 13px; }
#control-mision .vivo { color: #8affc1; font-size: 11px; }
#control-mision .vivo::before { content: '●'; margin-right: 5px; animation: latido 1.2s infinite; }
@keyframes latido { 50% { opacity: .2; } }
#control-mision .dato { border-top: 1px dashed rgba(255,170,100,.25); padding: 6px 0 5px; }
#control-mision .cabeza { display: flex; justify-content: space-between; gap: 8px; text-transform: uppercase; font-size: 10.5px; letter-spacing: .06em; color: #e8b48a; }
#control-mision .prov { color: #9c7a62; text-transform: none; letter-spacing: 0; text-align: right; }
#control-mision .valor { font-size: 20px; font-weight: 700; color: #fff3e6; margin: 2px 0; font-variant-numeric: tabular-nums; }
#control-mision .valor small { font-size: 13px; color: #ffb36b; margin-left: 4px; font-weight: 400; }
#control-mision canvas { width: 100%; height: 44px; display: block; }
#control-mision .eje { display: flex; justify-content: space-between; font-size: 10px; color: #9c7a62; }
#control-mision .frase { color: #f3d5bb; font-family: system-ui, sans-serif; font-size: 11.5px; line-height: 1.3; margin-top: 3px; }
#control-mision .cargando .valor { color: #9c7a62; }
#control-mision .error .valor { color: #ff7a6b; font-size: 14px; }
#control-mision footer { margin-top: 6px; font-size: 10.5px; color: #9c7a62; text-align: right; }
`;

const fmtFecha = (ms) => new Date(ms).toLocaleDateString('es', { month: 'short', year: 'numeric' });

function dibujarGrafica(canvas, serie, obj) {
  const dom = valorDominio(obj).key;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = canvas.clientWidth || 310, H = canvas.clientHeight || 44;
  canvas.width = W * dpr; canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  const xs = serie.map((d) => d[dom]), ys = serie.map((d) => d.valor);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  let y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (y1 === y0) { y0 -= 1; y1 += 1; }
  const pad = 4;
  const px = (x) => pad + ((x - x0) / (x1 - x0 || 1)) * (W - pad * 2);
  const py = (y) => H - pad - ((y - y0) / (y1 - y0)) * (H - pad * 2);

  // Líneas guía
  ctx.strokeStyle = 'rgba(255,170,100,.12)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 2; i++) { const y = pad + (i * (H - pad * 2)) / 2; ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(W - pad, y); ctx.stroke(); }

  // Relleno + línea
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(255,160,80,.45)');
  grad.addColorStop(1, 'rgba(255,160,80,0)');
  ctx.beginPath();
  serie.forEach((d, i) => (i ? ctx.lineTo(px(d[dom]), py(d.valor)) : ctx.moveTo(px(d[dom]), py(d.valor))));
  ctx.lineTo(px(x1), H); ctx.lineTo(px(x0), H); ctx.closePath();
  ctx.fillStyle = grad; ctx.fill();
  ctx.beginPath();
  serie.forEach((d, i) => (i ? ctx.lineTo(px(d[dom]), py(d.valor)) : ctx.moveTo(px(d[dom]), py(d.valor))));
  ctx.strokeStyle = '#ffb36b'; ctx.lineWidth = 1.5; ctx.stroke();

  // Último valor (hoy)
  const u = serie[serie.length - 1];
  ctx.fillStyle = '#8affc1';
  ctx.beginPath(); ctx.arc(px(u[dom]), py(u.valor), 3, 0, Math.PI * 2); ctx.fill();

  // Mín / máx
  const r = valorRango(obj);
  ctx.fillStyle = '#9c7a62';
  ctx.font = '10px ui-monospace, Consolas, monospace';
  ctx.fillText(`máx ${y1.toFixed(r.decimales)} ${r.units}`, pad + 2, pad + 9);
  ctx.fillText(`mín ${y0.toFixed(r.decimales)}`, pad + 2, H - pad - 2);
}

export function iniciarControlMision() {
  const estilo = document.createElement('style');
  estilo.textContent = CSS;
  document.head.appendChild(estilo);

  const raiz = document.createElement('section');
  raiz.id = 'control-mision';
  raiz.innerHTML = `
    <header><b>◤ CONTROL DE MISIÓN</b><span class="vivo" id="cm-sol"></span></header>
    <div id="cm-datos"></div>
    <footer>Telemetría real de Perseverance · <b>T</b> ocultar</footer>`;
  document.body.appendChild(raiz);

  const estado = { listos: 0, total: objetos.length, visible: true, datos: {} };
  window.__mision = estado;

  // Sol marciano actual (en vivo)
  const solEl = raiz.querySelector('#cm-sol');
  const ponerSol = () => { solEl.textContent = `SOL ${Math.floor(solActual())} · EN VIVO`; };
  ponerSol();
  setInterval(ponerSol, 10000);

  const lista = raiz.querySelector('#cm-datos');
  for (const obj of objetos) {
    const prov = proveedorDe(obj);
    const rango = valorRango(obj);
    const tarjeta = document.createElement('div');
    tarjeta.className = 'dato cargando';
    tarjeta.dataset.id = obj.identifier;
    tarjeta.innerHTML = `
      <div class="cabeza"><span>${obj.name}</span><span class="prov">${prov.nombre}</span></div>
      <div class="valor">recibiendo…</div>
      <canvas></canvas>
      <div class="eje"><span class="desde"></span><span class="hasta"></span></div>
      <div class="frase"></div>`;
    lista.appendChild(tarjeta);
    const valorEl = tarjeta.querySelector('.valor');
    const fraseEl = tarjeta.querySelector('.frase');
    let serie = [];

    const mostrar = (dato) => {
      const v = dato.valor;
      valorEl.innerHTML = `${v.toLocaleString('es', { minimumFractionDigits: rango.decimales, maximumFractionDigits: rango.decimales })}<small>${rango.units}</small>`;
      fraseEl.textContent = obj.frase(v, serie);
      estado.datos[obj.identifier] = { nombre: obj.name, valor: v, unidad: rango.units, proveedor: prov.nombre, puntos: serie.length };
    };

    prov.request(obj)
      .then((s) => {
        if (!s.length || !Number.isFinite(s[s.length - 1].valor)) throw new Error('sin datos');
        serie = s;
        tarjeta.classList.remove('cargando');
        dibujarGrafica(tarjeta.querySelector('canvas'), serie, obj);
        const dom = valorDominio(obj).key;
        const [a, b] = [serie[0][dom], serie[serie.length - 1][dom]];
        tarjeta.querySelector('.desde').textContent = dom === 'sol' ? `Sol ${a}` : fmtFecha(a) + ' (aterrizaje)';
        tarjeta.querySelector('.hasta').textContent = dom === 'sol' ? `Sol ${b} (último dato)` : 'hoy';
        mostrar(serie[serie.length - 1]);
        estado.listos++;
        console.log(`[Control de misión] ${obj.name}: ${estado.datos[obj.identifier].valor.toFixed(rango.decimales)} ${rango.units} (${prov.nombre}, ${serie.length} puntos)`);
        if (prov.supportsSubscribe(obj)) prov.subscribe(obj, mostrar);
      })
      .catch((err) => {
        tarjeta.classList.replace('cargando', 'error');
        valorEl.textContent = 'sin señal de la NASA';
        console.error(`[Control de misión] No se pudo cargar "${obj.name}":`, err);
      });
  }

  // Tecla T: ocultar / mostrar
  window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== 't') return;
    estado.visible = !estado.visible;
    raiz.classList.toggle('oculto', !estado.visible);
  });
}
