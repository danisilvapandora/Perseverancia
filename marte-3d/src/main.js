import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { iniciarControlMision } from './mision/panel.js';
import { iniciarCamarasPercy } from './camaras/camaras.js';

iniciarControlMision(); // datos reales de Percy (tecla T)

// Punto de partida del rover (las rocas no aparecen encima)
const INICIO = new THREE.Vector3(0, 0, 40);

// =====================================================================
//  Paisaje de Marte: dunas, rocas, cielo caramelo con polvo,
//  sol de tarde y las lunas Fobos y Deimos.
// =====================================================================

// ---------- Ruido simple (para dunas y rocas) ----------
function hash(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function ruido(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz), b = hash(ix + 1, iz);
  const c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}
function fbm(x, z, octavas = 4) {
  let v = 0, amp = 0.5, f = 1;
  for (let i = 0; i < octavas; i++) {
    v += ruido(x * f, z * f) * amp;
    f *= 2; amp *= 0.5;
  }
  return v;
}

// Altura del terreno: dunas con crestas + colinas suaves
function altura(x, z) {
  const wx = x + ruido(x * 0.01, z * 0.01) * 40;
  const wz = z + ruido(x * 0.01 + 5.3, z * 0.01) * 40;
  const cresta = Math.pow(1 - Math.abs(Math.sin(wx * 0.03 + wz * 0.012)), 1.6);
  return cresta * 6 + fbm(x * 0.008, z * 0.008) * 16 - 9 + fbm(x * 0.09, z * 0.09, 2) * 0.5;
}

// ---------- Renderizador ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const COLOR_HORIZONTE = new THREE.Color(0xc98652);
scene.fog = new THREE.FogExp2(COLOR_HORIZONTE, 0.0042);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 3000);

// Dirección del sol: bajo, de frente a la izquierda (contraluz de película)
const dirSol = new THREE.Vector3(-0.45, 0.16, -1).normalize();

// ---------- Cielo caramelo con resplandor del sol ----------
const cielo = new THREE.Mesh(
  new THREE.SphereGeometry(1500, 48, 24),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      dirSol: { value: dirSol },
      cenit: { value: new THREE.Color(0x6e4128) },
      horizonte: { value: COLOR_HORIZONTE },
      brillo: { value: new THREE.Color(0xffd9a8) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position.z = gl_Position.w; // siempre al fondo
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 dirSol, cenit, horizonte, brillo;
      varying vec3 vDir;
      void main() {
        vec3 dir = normalize(vDir); // dirección exacta por píxel: disco redondo
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(horizonte, cenit, pow(h, 0.55));
        float s = max(dot(dir, dirSol), 0.0);
        col += brillo * (pow(s, 10.0) * 0.18 + pow(s, 200.0) * 0.45); // halo de polvo
        col += brillo * pow(s, 2000.0) * 0.6;                            // brillo junto al sol
        col = mix(col, vec3(3.0, 2.6, 2.0), smoothstep(0.99955, 0.99968, s)); // disco solar
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
);
scene.add(cielo);

// ---------- Luces ----------
scene.add(new THREE.HemisphereLight(0xf0b888, 0x7a3a1c, 1.1));
const sol = new THREE.DirectionalLight(0xffa868, 3.0);
sol.position.copy(dirSol).multiplyScalar(250);
sol.castShadow = true;
// La sombra sigue al rover: zona de ±90 m con buen detalle
sol.shadow.mapSize.set(4096, 4096);
Object.assign(sol.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 1, far: 600 });
sol.shadow.bias = -0.0003;
sol.shadow.normalBias = 0.3;
scene.add(sol);
scene.add(sol.target);

// ---------- Terreno con dunas y colores ----------
const geo = new THREE.PlaneGeometry(900, 900, 280, 280);
geo.rotateX(-Math.PI / 2);
const pos = geo.attributes.position;
const colores = new Float32Array(pos.count * 3);
const cOscuro = new THREE.Color(0x6e2e14);
const cBase = new THREE.Color(0xb0532a);
const cClaro = new THREE.Color(0xd98d55);
const tmp = new THREE.Color();
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i), z = pos.getZ(i);
  const y = altura(x, z);
  pos.setY(i, y);
  const t = THREE.MathUtils.clamp((y + 8) / 16, 0, 1);
  const manchas = fbm(x * 0.04, z * 0.04, 3);
  tmp.copy(cOscuro).lerp(cBase, Math.min(1, t * 1.6)).lerp(cClaro, Math.max(0, t - 0.55) * 1.4);
  tmp.multiplyScalar(0.85 + manchas * 0.3);
  colores.set([tmp.r, tmp.g, tmp.b], i * 3);
}
geo.setAttribute('color', new THREE.BufferAttribute(colores, 3));
geo.computeVertexNormals();
const suelo = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97 }));
suelo.receiveShadow = true;
scene.add(suelo);

// Altura exacta de la malla (misma triangulación que PlaneGeometry),
// para que el rover y las huellas queden pegados al suelo visible.
const MITAD = 450, N_SEG = 280, CELDA = 900 / N_SEG;
function alturaSuelo(x, z) {
  const u = THREE.MathUtils.clamp((x + MITAD) / CELDA, 0, N_SEG - 1e-6);
  const v = THREE.MathUtils.clamp((z + MITAD) / CELDA, 0, N_SEG - 1e-6);
  const ix = Math.floor(u), iz = Math.floor(v);
  const fu = u - ix, fv = v - iz;
  const fila = N_SEG + 1;
  const ha = pos.getY(iz * fila + ix);           // (ix, iz)
  const hb = pos.getY((iz + 1) * fila + ix);     // (ix, iz+1)
  const hc = pos.getY((iz + 1) * fila + ix + 1); // (ix+1, iz+1)
  const hd = pos.getY(iz * fila + ix + 1);       // (ix+1, iz)
  if (fu + fv <= 1) return ha + (hd - ha) * fu + (hb - ha) * fv;
  return hc + (hb - hc) * (1 - fu) + (hd - hc) * (1 - fv);
}
function normalSuelo(x, z, destino) {
  const e = 0.5;
  return destino.set(
    alturaSuelo(x - e, z) - alturaSuelo(x + e, z), 2 * e,
    alturaSuelo(x, z - e) - alturaSuelo(x, z + e)
  ).normalize();
}

// ---------- Rocas ----------
function crearGeometriaRoca(semilla) {
  const g = new THREE.IcosahedronGeometry(1, 3);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = fbm(v.x * 1.3 + semilla, v.y * 1.3 + v.z * 1.1 + semilla, 3);
    v.multiplyScalar(0.7 + n * 0.6);
    v.y *= 0.65; // más aplanadas
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
const geosRoca = Array.from({ length: 6 }, (_, i) => crearGeometriaRoca(i * 17.3));
const matRoca = new THREE.MeshStandardMaterial({ color: 0x8a4a2e, roughness: 1, flatShading: true });
let semillaRoca = 1;
const azar = () => { semillaRoca = (semillaRoca * 16807) % 2147483647; return semillaRoca / 2147483647; };
const rocas = []; // para que el rover choque con las rocas grandes
for (let i = 0; i < 320; i++) {
  const x = (azar() - 0.5) * 360;
  const z = (azar() - 0.5) * 360 - 40;
  const escala = 0.3 + Math.pow(azar(), 4) * 5;
  if (Math.hypot(x - INICIO.x, z - INICIO.z) < escala + 8) continue;
  if (escala > 0.7) rocas.push({ x, z, r: escala * 0.85 });
  const roca = new THREE.Mesh(geosRoca[i % geosRoca.length], matRoca);
  roca.scale.set(escala * (0.8 + azar() * 0.6), escala, escala * (0.8 + azar() * 0.6));
  roca.rotation.set(azar() * 0.4, azar() * Math.PI * 2, azar() * 0.4);
  roca.position.set(x, altura(x, z) + escala * 0.15, z);
  roca.castShadow = roca.receiveShadow = true;
  scene.add(roca);
}

// ---------- Lunas: Fobos y Deimos ----------
function crearLuna(radio, color, semilla) {
  const g = new THREE.IcosahedronGeometry(radio, 4);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const n = fbm(v.x * 2 + semilla, v.y * 2 + v.z * 2, 4);
    v.multiplyScalar(radio * (0.8 + n * 0.35));
    v.x *= 1.25; // forma de papa
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  // Lunas pálidas: luz propia suave + borde iluminado por el sol (fase)
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({
    color, fog: false, emissive: 0xd8c0a8, emissiveIntensity: 0.45,
    transparent: true, opacity: 0.88, // se ven a través de la bruma
  }));
  return m;
}
const fobos = crearLuna(19, 0xf0e0cc, 3.1);
fobos.position.set(0.40, 0.30, -1).normalize().multiplyScalar(1100);
scene.add(fobos);
const deimos = crearLuna(5, 0xf4e8d8, 8.7);
deimos.position.set(0.18, 0.42, -1).normalize().multiplyScalar(1150);
scene.add(deimos);

// ---------- Polvo en el aire ----------
const N_POLVO = 2500;
const polvoPos = new Float32Array(N_POLVO * 3);
for (let i = 0; i < N_POLVO; i++) {
  polvoPos.set([(azar() - 0.5) * 120, azar() * 25, (azar() - 0.5) * 120], i * 3);
}
const polvoGeo = new THREE.BufferGeometry();
polvoGeo.setAttribute('position', new THREE.BufferAttribute(polvoPos, 3));
// Textura redonda y difusa para cada partícula
const lienzo = document.createElement('canvas');
lienzo.width = lienzo.height = 64;
const ctx = lienzo.getContext('2d');
const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
grad.addColorStop(0, 'rgba(255,255,255,1)');
grad.addColorStop(1, 'rgba(255,255,255,0)');
ctx.fillStyle = grad;
ctx.fillRect(0, 0, 64, 64);
const polvo = new THREE.Points(polvoGeo, new THREE.PointsMaterial({
  color: 0xf0b880, size: 0.35, map: new THREE.CanvasTexture(lienzo),
  transparent: true, opacity: 0.6, depthWrite: false,
}));
scene.add(polvo);

// =====================================================================
//  Rover Perseverance: modelo 3D oficial de la NASA, a tamaño real
// =====================================================================
const LARGO_REAL = 3.0, ANCHO_REAL = 2.7, ALTO_REAL = 2.2; // metros, datos de la NASA
const rover = new THREE.Group(); // pivote: centro del rover a nivel del suelo
rover.position.copy(INICIO);
rover.rotation.order = 'YXZ';    // primero rumbo, luego inclinación del terreno
scene.add(rover);
let rumbo = Math.PI;             // mirando hacia -Z (hacia el sol)
let velocidad = 0;
let camarasPercy = null; // se crea cuando carga el modelo
let anchoHuella = 2.2;           // distancia entre ruedas izquierda y derecha (se mide al cargar)
const avisoCarga = document.getElementById('carga');

const draco = new DRACOLoader().setDecoderPath('/draco/');
new GLTFLoader().setDRACOLoader(draco).load(
  '/models/perseverance.glb',
  (gltf) => {
    const modelo = gltf.scene;
    modelo.updateMatrixWorld(true);

    // Medidas del cuerpo SIN el brazo robótico (la NASA mide así: 3 m × 2.7 m × 2.2 m)
    const esBrazo = (o) => {
      for (let p = o; p; p = p.parent) if (/^arm|turret/i.test(p.name)) return true;
      return false;
    };
    const medirCuerpo = () => {
      const c = new THREE.Box3();
      modelo.traverse((o) => { if (o.isMesh && !esBrazo(o)) c.expandByObject(o); });
      return c;
    };
    const tamOriginal = medirCuerpo().getSize(new THREE.Vector3());
    // Escala uniforme que mejor ajusta largo, ancho y alto reales
    const escala = (LARGO_REAL / tamOriginal.z + ANCHO_REAL / tamOriginal.x + ALTO_REAL / tamOriginal.y) / 3;
    modelo.scale.multiplyScalar(escala);
    modelo.updateMatrixWorld(true);
    const caja = new THREE.Box3().setFromObject(modelo);
    const centro = caja.getCenter(new THREE.Vector3());
    modelo.position.x -= centro.x;
    modelo.position.z -= centro.z;
    modelo.position.y -= caja.min.y; // ruedas sobre el suelo
    modelo.updateMatrixWorld(true);
    const tam = medirCuerpo().getSize(new THREE.Vector3());

    // Separación real entre las ruedas (para las huellas)
    const ruedas = modelo.getObjectByName('Wheels_objs');
    if (ruedas) {
      const s = new THREE.Box3().setFromObject(ruedas).getSize(new THREE.Vector3());
      anchoHuella = s.x - 0.4;
    }

    modelo.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    rover.add(modelo);

    // Piezas que son cámaras (las usaremos al final). Se excluyen tapas, soportes y cables.
    const nombres = new Set();
    modelo.traverse((o) => {
      const n = o.name;
      if (/cam|camera|watson|lens|supercam|sherloc/i.test(n) &&
          !/cover|bracket|wiring|mount/i.test(n) && !/^\d/.test(n)) nombres.add(n);
    });
    const camaras = [...nombres];
    console.log(`Rover cargado. Tamaño: ${tam.z.toFixed(2)} m largo × ${tam.x.toFixed(2)} m ancho × ${tam.y.toFixed(2)} m alto`);
    console.log(`Cámaras del rover (${camaras.length}): ${camaras.join(', ')}`);
    // Acto 3: puntos que brillan sobre 4 cámaras; al hacer clic, una foto real de Marte
    camarasPercy = iniciarCamarasPercy({
      modelo, camara: camera,
      alAbrir: () => { teclas.clear(); velocidad = 0; }, // el rover se detiene mientras miras
    });
    window.__rover = { listo: true, camaras, tamaño: { largo: tam.z, ancho: tam.x, alto: tam.y } };
    if (avisoCarga) avisoCarga.remove();
  },
  undefined,
  (err) => console.error('No se pudo cargar el rover:', err)
);

// ---------- Huellas de las ruedas ----------
const MAX_HUELLAS = 6000;
const lienzoHuella = document.createElement('canvas');
lienzoHuella.width = 64; lienzoHuella.height = 64;
{
  const c = lienzoHuella.getContext('2d');
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, 64, 64);
  c.fillStyle = '#9a9a9a'; // surcos de la banda de rodadura
  for (let y = 4; y < 64; y += 16) c.fillRect(6, y, 52, 7);
}
const texHuella = new THREE.CanvasTexture(lienzoHuella);
const huellas = new THREE.InstancedMesh(
  new THREE.PlaneGeometry(0.42, 0.42).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({
    color: 0x3e1608, map: texHuella, roughness: 1, transparent: true, opacity: 0.8,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }),
  MAX_HUELLAS
);
huellas.count = 0;
huellas.receiveShadow = true;
huellas.frustumCulled = false;
scene.add(huellas);
let siguienteHuella = 0;
let recorrido = 0;
const mHuella = new THREE.Matrix4();
const qHuella = new THREE.Quaternion();
const qRumbo = new THREE.Quaternion();
const nHuella = new THREE.Vector3();
const pHuella = new THREE.Vector3();
const ARRIBA = new THREE.Vector3(0, 1, 0);
const UNO = new THREE.Vector3(1, 1, 1);
function dejarHuellas() {
  const rx = Math.cos(rumbo), rz = -Math.sin(rumbo); // eje derecho del rover
  for (const lado of [-1, 1]) {
    const x = rover.position.x + rx * lado * anchoHuella / 2;
    const z = rover.position.z + rz * lado * anchoHuella / 2;
    normalSuelo(x, z, nHuella);
    qHuella.setFromUnitVectors(ARRIBA, nHuella).multiply(qRumbo.setFromAxisAngle(ARRIBA, rumbo));
    pHuella.set(x, alturaSuelo(x, z) + 0.02, z);
    huellas.setMatrixAt(siguienteHuella, mHuella.compose(pHuella, qHuella, UNO));
    siguienteHuella = (siguienteHuella + 1) % MAX_HUELLAS;
    huellas.count = Math.min(huellas.count + 1, MAX_HUELLAS);
  }
  huellas.instanceMatrix.needsUpdate = true;
}

// ---------- Manejo del rover (WASD / flechas) ----------
const teclas = new Set();
const tecla = (...ks) => ks.some((k) => teclas.has(k));
function manejar(dt) {
  const acelerar = (tecla('w', 'arrowup') ? 1 : 0) - (tecla('s', 'arrowdown') ? 1 : 0);
  const girar = (tecla('a', 'arrowleft') ? 1 : 0) - (tecla('d', 'arrowright') ? 1 : 0);
  const VMAX = 4; // m/s (el real va a ~0.04 m/s; aquí lo aceleramos para la clase)
  if (acelerar) velocidad += acelerar * 5 * dt;
  else velocidad *= Math.max(0, 1 - 4 * dt);
  velocidad = THREE.MathUtils.clamp(velocidad, -VMAX * 0.5, VMAX);
  rumbo += girar * 0.9 * dt; // Perseverance puede girar sobre sí mismo

  const avance = velocidad * dt;
  const nx = rover.position.x + Math.sin(rumbo) * avance;
  const nz = rover.position.z + Math.cos(rumbo) * avance;
  const choca = rocas.some((r) => Math.hypot(nx - r.x, nz - r.z) < r.r + 1.4);
  if (choca || Math.abs(nx) > 400 || Math.abs(nz) > 400) {
    velocidad = 0;
  } else {
    rover.position.x = nx;
    rover.position.z = nz;
    recorrido += Math.abs(avance);
  }
  if (recorrido > 0.35 || (girar && recorrido > 0.15)) { dejarHuellas(); recorrido = 0; }
  if (girar && !avance) recorrido += 0.6 * dt; // huellas al girar en el sitio
}

// El rover se apoya en el terreno: altura y también inclinación
function apoyarEnTerreno(suave) {
  const { x, z } = rover.position;
  const fx = Math.sin(rumbo), fz = Math.cos(rumbo); // adelante
  const rx = Math.cos(rumbo), rz = -Math.sin(rumbo); // derecha
  const L = 1.3, W = 1.1;
  const hF = alturaSuelo(x + fx * L, z + fz * L), hB = alturaSuelo(x - fx * L, z - fz * L);
  const hR = alturaSuelo(x + rx * W, z + rz * W), hL = alturaSuelo(x - rx * W, z - rz * W);
  const y = (hF + hB + hR + hL) / 4;
  const k = suave ? 0.2 : 1;
  rover.position.y += (y - rover.position.y) * k;
  rover.rotation.x += (-Math.atan2(hF - hB, 2 * L) - rover.rotation.x) * k;
  rover.rotation.z += (Math.atan2(hR - hL, 2 * W) - rover.rotation.z) * k;
  rover.rotation.y = rumbo;
}
apoyarEnTerreno(false);

// Para la revisión automática (npm run check)
let cuadros = 0;
window.__estadoRover = () => ({
  distancia: Math.hypot(rover.position.x - INICIO.x, rover.position.z - INICIO.z),
  huellas: huellas.count,
  fps: cuadros / Math.max(1, reloj.elapsedTime),
  velocidad,
});
// Simula manejo con pasos fijos (independiente de los FPS del navegador de prueba)
window.__simularManejo = (segundos, teclasSim) => {
  teclasSim.forEach((k) => teclas.add(k));
  for (let i = 0; i < segundos * 30; i++) { manejar(1 / 30); apoyarEnTerreno(true); }
  teclasSim.forEach((k) => teclas.delete(k));
  velocidad = 0;
};

// ---------- Cámara: sigue al rover (y modo película con C) ----------
const reloj = new THREE.Clock();
const mirar = new THREE.Vector3();
const controles = new OrbitControls(camera, renderer.domElement);
controles.enableDamping = true;
controles.dampingFactor = 0.08;
controles.minDistance = 3.5;
controles.maxDistance = 120;
controles.maxPolarAngle = Math.PI * 0.49; // no mirar por debajo del suelo

const ojoRover = new THREE.Vector3();
const deseada = new THREE.Vector3();
const delta = new THREE.Vector3();
function puntoRover() { return ojoRover.copy(rover.position).add(new THREE.Vector3(0, 1.3, 0)); }
function camaraDetras(destino) {
  return destino.copy(puntoRover()).add(new THREE.Vector3(-Math.sin(rumbo) * 9, 3.2, -Math.cos(rumbo) * 9));
}

let modoCine = false;
let arrastrando = false;
const aviso = document.getElementById('modo');
function ponerModo(cine) {
  modoCine = cine;
  if (!cine) {
    controles.target.copy(puntoRover());
    camera.position.copy(camaraDetras(deseada));
  }
  if (aviso) aviso.textContent = cine ? 'Modo película (WASD o arrastrar = manejar)' : 'Manejando el rover (C = película)';
}
ponerModo(false);
controles.addEventListener('start', () => { arrastrando = true; if (modoCine) ponerModo(false); });
controles.addEventListener('end', () => { arrastrando = false; });

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'c') { ponerModo(!modoCine); return; }
  teclas.add(k);
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
    e.preventDefault();
    if (modoCine) ponerModo(false);
  }
});
window.addEventListener('keyup', (e) => teclas.delete(e.key.toLowerCase()));

let tiempoCine = 0;
function animar() {
  const dt = Math.min(reloj.getDelta(), 0.1);
  const t = reloj.elapsedTime;
  cuadros++;

  if (!modoCine) manejar(dt);
  apoyarEnTerreno(true);

  // El sol (y su zona de sombras) acompaña al rover
  sol.target.position.copy(rover.position);
  sol.position.copy(rover.position).addScaledVector(dirSol, 250);

  if (modoCine) {
    tiempoCine += dt;
    const x = Math.sin(tiempoCine * 0.035) * 35;
    const z = 70 + Math.cos(tiempoCine * 0.025) * 18;
    camera.position.set(x, altura(x, z) + 5.5, z);
    mirar.set(x * 0.4 - 25, 6, -80);
    camera.lookAt(mirar);
  } else {
    // La cámara se mueve junto con el rover...
    delta.copy(puntoRover()).sub(controles.target);
    camera.position.add(delta);
    controles.target.copy(ojoRover);
    // ...y si avanza (y no estás arrastrando), se acomoda detrás de él
    if (Math.abs(velocidad) > 0.2 && !arrastrando) {
      camera.position.lerp(camaraDetras(deseada), 1 - Math.exp(-1.2 * dt));
    }
    controles.update();
    const piso = alturaSuelo(camera.position.x, camera.position.z) + 1.2;
    if (camera.position.y < piso) camera.position.y = piso;
  }
  cielo.position.copy(camera.position);

  // El polvo sigue a la cámara y se mueve con el viento
  polvo.position.set(camera.position.x, camera.position.y - 7.5, camera.position.z);
  const p = polvoGeo.attributes.position;
  for (let i = 0; i < N_POLVO; i++) {
    let px = p.getX(i) + 0.03;
    if (px > 60) px -= 120;
    p.setX(i, px);
    p.setY(i, p.getY(i) + Math.sin(t + i) * 0.004);
  }
  p.needsUpdate = true;

  fobos.rotation.y = t * 0.02;
  renderer.render(scene, camera);
  camarasPercy?.actualizar(); // los puntos de las cámaras siguen al rover en pantalla
  requestAnimationFrame(animar);
}
animar();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
