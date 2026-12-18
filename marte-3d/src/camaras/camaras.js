// =====================================================================
//  Las cámaras de Percy toman fotos reales de Marte
//  - Un punto que brilla sobre cada cámara del modelo (nombre al pasar el mouse)
//  - Clic: obturador + flash, y la foto llega línea por línea, como desde Marte
//  - Clic en la foto = ampliar · ← → = más fotos de esa cámara · Esc = volver
// =====================================================================
import * as THREE from 'three';
import { CAMARAS } from './fotos.js';

const REVELADO_MS = 2600; // lo que tarda la foto en aparecer completa

const CSS = `
/* --- Puntos que brillan sobre las cámaras --- */
#camaras-percy { position: fixed; inset: 0; pointer-events: none; z-index: 5; }
#camaras-percy.ocultos { display: none; }
.camara-punto {
  position: absolute; left: 0; top: 0; width: 20px; height: 20px; margin: -10px 0 0 -10px;
  padding: 0; border: 2px solid #fff; border-radius: 50%; cursor: pointer; pointer-events: auto;
  background: radial-gradient(circle, #fff 0 25%, #7ff0ff 45%, rgba(80, 220, 255, .25) 72%);
  box-shadow: 0 0 10px 3px rgba(120, 230, 255, .85);
  animation: brillo-camara 1.6s ease-in-out infinite;
}
.camara-punto::after { /* onda que se expande */
  content: ''; position: absolute; inset: -2px; border-radius: 50%;
  border: 2px solid rgba(140, 235, 255, .9); animation: onda-camara 1.6s ease-out infinite;
}
.camara-punto:hover { animation: none; transform: scale(1.35); box-shadow: 0 0 16px 6px rgba(160, 240, 255, 1); }
@keyframes brillo-camara { 50% { box-shadow: 0 0 4px 1px rgba(120, 230, 255, .5); } }
@keyframes onda-camara { from { transform: scale(1); opacity: .9; } to { transform: scale(2.6); opacity: 0; } }
.camara-punto .etiqueta {
  position: absolute; left: 22px; top: 50%; transform: translateY(-50%);
  width: max-content; max-width: 230px; padding: 6px 9px; border-radius: 6px; text-align: left;
  font: 12px/1.3 system-ui, sans-serif; color: #fbe6d0; background: rgba(20, 10, 4, .88);
  border: 1px solid rgba(140, 235, 255, .6); opacity: 0; pointer-events: none; transition: opacity .15s;
}
.camara-punto .etiqueta b { display: block; color: #9ff3ff; font-size: 13px; }
.camara-punto .etiqueta i { display: block; margin-top: 3px; color: #ffc690; font-style: normal; }
.camara-punto:hover .etiqueta, .camara-punto:focus-visible .etiqueta { opacity: 1; }

/* --- La foto --- */
#foto-percy {
  position: fixed; inset: 0; z-index: 20; display: flex; align-items: center; justify-content: center;
  background: rgba(10, 4, 2, .72); backdrop-filter: blur(3px);
  font: 13px/1.4 system-ui, sans-serif; color: #fbe6d0;
}
#foto-percy.oculto { display: none; }
#foto-percy .marco {
  margin: 0; padding: 10px; border-radius: 10px; max-width: 80vw;
  background: linear-gradient(180deg, rgba(30, 14, 6, .95), rgba(18, 8, 4, .95));
  border: 1px solid rgba(255, 170, 100, .4); box-shadow: 0 0 40px rgba(255, 120, 40, .25);
}
#foto-percy .visor { position: relative; overflow: hidden; border-radius: 4px; background: #000; cursor: zoom-in; line-height: 0; }
#foto-percy img { display: block; max-width: 78vw; max-height: 72vh; min-width: 320px; min-height: 240px; object-fit: contain; clip-path: inset(0 0 100% 0); }
#foto-percy img.revelar { animation: revelar-foto ${REVELADO_MS}ms ease-out both; }
@keyframes revelar-foto {
  0%   { clip-path: inset(0 0 100% 0); filter: blur(14px) brightness(2.2) saturate(0); }
  55%  { clip-path: inset(0 0 0 0);    filter: blur(5px) brightness(1.4) saturate(.4); }
  100% { clip-path: inset(0 0 0 0);    filter: none; }
}
#foto-percy .barrido { /* la línea que va "escribiendo" la foto */
  position: absolute; left: 0; right: 0; top: 0; height: 3px; opacity: 0;
  background: #9ff3ff; box-shadow: 0 0 12px 4px rgba(140, 235, 255, .8);
}
#foto-percy img.revelar + .barrido { animation: barrer-foto ${REVELADO_MS * 0.55}ms ease-out both; }
@keyframes barrer-foto { 0% { top: 0; opacity: 1; } 95% { opacity: 1; } 100% { top: 100%; opacity: 0; } }
#foto-percy .recibiendo {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  font: 13px ui-monospace, Consolas, monospace; color: #9ff3ff; letter-spacing: .08em; line-height: 1.4; text-align: center; white-space: pre-line;
}
#foto-percy .recibiendo:empty { display: none; }
#foto-percy figcaption { padding: 8px 4px 0; }
#foto-percy .linea1 { font: 13px ui-monospace, Consolas, monospace; letter-spacing: .04em; }
#foto-percy .linea1 b { color: #9ff3ff; }
#foto-percy .linea1 span { color: #ffc690; }
#foto-percy .texto { font-size: 16px; color: #fff3e6; margin: 2px 0; }
#foto-percy .ayuda { font-size: 11.5px; color: #9c7a62; }
#foto-percy .ayuda b { color: #e8b48a; }

/* Ampliada: la foto llena la pantalla */
#foto-percy.ampliada { background: #000; }
#foto-percy.ampliada .marco { max-width: none; padding: 0; border: 0; border-radius: 0; background: none; box-shadow: none; }
#foto-percy.ampliada .visor { cursor: zoom-out; border-radius: 0; }
#foto-percy.ampliada img { max-width: 100vw; max-height: 100vh; }
#foto-percy.ampliada figcaption {
  position: fixed; left: 0; right: 0; bottom: 0; padding: 10px 16px;
  background: linear-gradient(transparent, rgba(0, 0, 0, .8));
}

/* Obturador (se cierra y se abre) y flash */
#foto-percy .obturador { position: fixed; left: 0; right: 0; height: 50vh; background: #050200; transform: scaleY(0); pointer-events: none; z-index: 2; }
#foto-percy .obturador.arriba { top: 0; transform-origin: top; }
#foto-percy .obturador.abajo { bottom: 0; transform-origin: bottom; }
#foto-percy .flash { position: fixed; inset: 0; background: #fff; opacity: 0; pointer-events: none; z-index: 3; }
#foto-percy.disparo .obturador { animation: obturador 380ms ease-in-out both; }
#foto-percy.disparo .flash { animation: flash 650ms ease-out 170ms both; }
#foto-percy.cambio .flash { animation: flash-suave 400ms ease-out both; }
@keyframes obturador { 0% { transform: scaleY(0); } 45%, 55% { transform: scaleY(1); } 100% { transform: scaleY(0); } }
@keyframes flash { 0% { opacity: .95; } 100% { opacity: 0; } }
@keyframes flash-suave { 0% { opacity: .35; } 100% { opacity: 0; } }
`;

// "hace cuántos días" se tomó la foto
function haceCuanto(fecha) {
  const dias = Math.floor((Date.now() - Date.parse(fecha)) / 86400000);
  if (dias <= 0) return 'hoy';
  return dias === 1 ? 'hace 1 día' : `hace ${dias} días`;
}

// Sonido del obturador, hecho con el navegador (sin archivos de audio)
let audio = null;
function sonidoObturador() {
  try {
    audio = audio || new AudioContext();
    const t0 = audio.currentTime;
    for (const [retraso, volumen] of [[0, 0.5], [0.09, 0.35]]) { // dos "clics": cierra y abre
      const ruido = audio.createBuffer(1, audio.sampleRate * 0.05, audio.sampleRate);
      const datos = ruido.getChannelData(0);
      for (let i = 0; i < datos.length; i++) datos[i] = (Math.random() * 2 - 1) * (1 - i / datos.length) ** 3;
      const fuente = audio.createBufferSource();
      fuente.buffer = ruido;
      const filtro = audio.createBiquadFilter();
      filtro.type = 'bandpass'; filtro.frequency.value = 2500;
      const vol = audio.createGain();
      vol.gain.value = volumen;
      fuente.connect(filtro).connect(vol).connect(audio.destination);
      fuente.start(t0 + retraso);
    }
  } catch { /* sin sonido no pasa nada */ }
}

/**
 * Crea los puntos de las cámaras sobre el modelo del rover.
 * @param modelo  el rover cargado (GLB)
 * @param camara  la cámara de Three.js (para ubicar los puntos en pantalla)
 * @param alAbrir se llama al abrir una foto (para frenar el rover)
 * @returns { actualizar } — llamar en cada cuadro, después de dibujar
 */
export function iniciarCamarasPercy({ modelo, camara, alAbrir }) {
  const estilo = document.createElement('style');
  estilo.textContent = CSS;
  document.head.appendChild(estilo);

  // ---------- Puntos sobre las piezas del modelo ----------
  const capa = document.createElement('div');
  capa.id = 'camaras-percy';
  document.body.appendChild(capa);

  const puntos = [];
  modelo.updateWorldMatrix(true, true); // posiciones al día de todas las piezas (y del rover)
  const suelo = new THREE.Box3().setFromObject(modelo).min.y; // donde apoyan las ruedas
  for (const cam of CAMARAS) {
    const pieza = modelo.getObjectByName(cam.pieza);
    if (!pieza) { console.warn(`No encontré la pieza ${cam.pieza} en el modelo`); continue; }
    // Centro de la pieza, guardado en sus propias coordenadas: así acompaña al rover
    const centro = new THREE.Box3().setFromObject(pieza).getCenter(new THREE.Vector3());
    const altura = centro.y - suelo; // metros sobre el suelo
    const local = pieza.worldToLocal(centro.clone());

    const boton = document.createElement('button');
    boton.className = 'camara-punto';
    boton.dataset.camara = cam.id;
    boton.setAttribute('aria-label', `Cámara ${cam.nombre}`);
    boton.innerHTML = `<span class="etiqueta"><b>${cam.nombre}</b>${cam.queEs}<i>A ${altura.toFixed(1).replace(".", ",")} m del suelo · clic para tomar una foto</i></span>`;
    boton.addEventListener('click', () => abrir(cam, 0, true));
    capa.appendChild(boton);
    puntos.push({ pieza, local, boton, altura, x: 0, y: 0 });
  }

  const p = new THREE.Vector3();
  function actualizar() {
    const w = window.innerWidth, h = window.innerHeight;
    // 1) Proyectar cada pieza a la pantalla
    for (const pt of puntos) {
      p.copy(pt.local);
      pt.pieza.localToWorld(p);
      p.project(camara);
      pt.z = +p.z.toFixed(4);
      pt.visible = p.z < 1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05;
      pt.x = (p.x + 1) / 2 * w;
      pt.y = (1 - p.y) / 2 * h;
    }
    // 2) Si dos puntos quedan encima uno del otro (Mastcam y NavCam están juntas), separarlos un poco
    const MIN = 26;
    for (let i = 0; i < puntos.length; i++) {
      for (let j = i + 1; j < puntos.length; j++) {
        const a = puntos[i], b = puntos[j];
        let dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d < MIN) {
          if (d < 0.01) { dx = 1; dy = 0; } else { dx /= d; dy /= d; }
          const empuje = (MIN - d) / 2;
          a.x -= dx * empuje; a.y -= dy * empuje;
          b.x += dx * empuje; b.y += dy * empuje;
        }
      }
    }
    for (const pt of puntos) {
      pt.boton.hidden = !pt.visible;
      pt.boton.style.transform = `translate(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px)`;
    }
  }

  // ---------- Ventana de la foto ----------
  const caja = document.createElement('div');
  caja.id = 'foto-percy';
  caja.className = 'oculto';
  caja.innerHTML = `
    <div class="obturador arriba"></div><div class="obturador abajo"></div><div class="flash"></div>
    <figure class="marco">
      <div class="visor"><img alt=""><div class="barrido"></div><div class="recibiendo"></div></div>
      <figcaption>
        <div class="linea1"><b class="cam"></b> · <span class="sol"></span> · <span class="hace"></span></div>
        <div class="texto"></div>
        <div class="ayuda"><b>Clic</b> ampliar · <b>← →</b> más fotos <span class="cuenta"></span> · <b>Esc</b> volver al juego</div>
      </figcaption>
    </figure>`;
  document.body.appendChild(caja);
  const $ = (s) => caja.querySelector(s);
  const img = $('img');

  const estado = { abierta: false, camara: null, indice: 0, cargada: false, lista: false, ampliada: false };
  let pedido = 0; // para ignorar fotos que llegan tarde si ya se pidió otra

  // Reinicia una animación CSS quitando y poniendo la clase
  function reanimar(el, clase) {
    el.classList.remove(clase);
    void el.offsetWidth;
    el.classList.add(clase);
  }

  function abrir(cam, indice, conObturador) {
    const total = cam.fotos.length;
    indice = (indice + total) % total;
    const foto = cam.fotos[indice];
    if (!estado.abierta) alAbrir?.(); // recién se abre: frenar el rover
    Object.assign(estado, { abierta: true, camara: cam, indice, cargada: false, lista: false });

    caja.classList.remove('oculto');
    capa.classList.add('ocultos');
    caja.classList.remove('disparo', 'cambio');
    if (conObturador) { reanimar(caja, 'disparo'); sonidoObturador(); } else reanimar(caja, 'cambio');

    // Texto: cámara, sol y hace cuántos días
    $('.cam').textContent = cam.nombre;
    $('.sol').textContent = `Sol ${foto.sol}`;
    $('.hace').textContent = haceCuanto(foto.fecha);
    $('.texto').textContent = foto.texto;
    $('.cuenta').textContent = `(${indice + 1}/${total})`;

    // La foto llega desde Marte (proxy /nasa) y se revela poco a poco
    img.classList.remove('revelar');
    $('.recibiendo').textContent = 'RECIBIENDO DESDE MARTE…';
    const yo = ++pedido;
    const nueva = new Image();
    nueva.onload = () => {
      if (yo !== pedido) return;
      img.src = nueva.src;
      img.alt = `${cam.nombre}, Sol ${foto.sol}: ${foto.texto}`;
      $('.recibiendo').textContent = '';
      reanimar(img, 'revelar');
      estado.cargada = true;
      setTimeout(() => { if (yo === pedido) estado.lista = true; }, REVELADO_MS);
    };
    nueva.onerror = () => {
      if (yo !== pedido) return;
      console.warn(`No llegó la foto de ${cam.nombre}: ${foto.url}`);
      $('.recibiendo').textContent = 'LA FOTO NO LLEGÓ\n(¿está prendido npm run dev?)';
    };
    nueva.src = foto.url;
  }

  function cerrar() {
    Object.assign(estado, { abierta: false, ampliada: false });
    pedido++;
    caja.classList.add('oculto');
    caja.classList.remove('ampliada', 'disparo', 'cambio');
    capa.classList.remove('ocultos');
  }

  // Clic en la foto: ampliar / volver al tamaño normal
  $('.visor').addEventListener('click', () => {
    estado.ampliada = caja.classList.toggle('ampliada');
  });

  // Teclado mientras la foto está abierta (se captura antes que el juego)
  window.addEventListener('keydown', (e) => {
    if (!estado.abierta) return;
    if (e.key === 'Escape') cerrar();
    else if (e.key === 'ArrowRight') abrir(estado.camara, estado.indice + 1, false);
    else if (e.key === 'ArrowLeft') abrir(estado.camara, estado.indice - 1, false);
    else return;
    e.preventDefault();
    e.stopImmediatePropagation(); // las flechas no manejan el rover mientras ves fotos
  }, true);

  // Para la revisión automática (npm run check)
  window.__fotos = () => ({
    puntos: puntos.map((pt) => ({ camara: pt.boton.dataset.camara, visible: !pt.boton.hidden, altura: +pt.altura.toFixed(2), x: Math.round(pt.x), y: Math.round(pt.y), z: pt.z })),
    abierta: estado.abierta,
    camara: estado.camara?.id ?? null,
    nombre: estado.camara?.nombre ?? null,
    indice: estado.indice,
    total: estado.camara?.fotos.length ?? 0,
    sol: estado.camara?.fotos[estado.indice].sol ?? null,
    cargada: estado.cargada,
    lista: estado.lista,
    ampliada: estado.ampliada,
    ancho: img.naturalWidth,
    alto: img.naturalHeight,
    texto: caja.querySelector('figcaption').innerText,
  });

  return { actualizar, abierta: () => estado.abierta };
}
