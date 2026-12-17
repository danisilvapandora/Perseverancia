import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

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
sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -170, right: 170, top: 170, bottom: -170, near: 1, far: 600 });
sol.shadow.bias = -0.0004;
sol.shadow.normalBias = 0.6;
scene.add(sol);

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
for (let i = 0; i < 320; i++) {
  const x = (azar() - 0.5) * 360;
  const z = (azar() - 0.5) * 360 - 40;
  const escala = 0.3 + Math.pow(azar(), 4) * 5;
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

// ---------- Cámara cinematográfica ----------
const reloj = new THREE.Clock();
const mirar = new THREE.Vector3();

// ---------- Controles interactivos ----------
// Arrastrar = girar · rueda = zoom · clic derecho = desplazar · WASD/flechas = caminar · C = modo película
const controles = new OrbitControls(camera, renderer.domElement);
controles.enableDamping = true;
controles.dampingFactor = 0.08;
controles.minDistance = 4;
controles.maxDistance = 180;
controles.maxPolarAngle = Math.PI * 0.49; // no mirar por debajo del suelo
controles.enabled = true;

let modoCine = true;
const aviso = document.getElementById('modo');
function ponerModo(cine) {
  modoCine = cine;
  if (aviso) aviso.textContent = cine ? 'Modo película (arrastra para explorar)' : 'Modo libre (C = película)';
}
ponerModo(true);
controles.addEventListener('start', () => { if (modoCine) ponerModo(false); });

const teclas = new Set();
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'c') { ponerModo(true); return; }
  teclas.add(k);
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k) && modoCine) ponerModo(false);
});
window.addEventListener('keyup', (e) => teclas.delete(e.key.toLowerCase()));

const adelante = new THREE.Vector3();
const derecha = new THREE.Vector3();
const paso = new THREE.Vector3();
function caminar(dt) {
  camera.getWorldDirection(adelante);
  adelante.y = 0;
  adelante.normalize();
  derecha.crossVectors(adelante, camera.up).normalize();
  paso.set(0, 0, 0);
  if (teclas.has('w') || teclas.has('arrowup')) paso.add(adelante);
  if (teclas.has('s') || teclas.has('arrowdown')) paso.sub(adelante);
  if (teclas.has('d') || teclas.has('arrowright')) paso.add(derecha);
  if (teclas.has('a') || teclas.has('arrowleft')) paso.sub(derecha);
  if (paso.lengthSq() === 0) return;
  paso.normalize().multiplyScalar(18 * dt);
  camera.position.add(paso);
  controles.target.add(paso);
}

let tiempoCine = 0;
function animar() {
  const dt = Math.min(reloj.getDelta(), 0.1);
  const t = reloj.elapsedTime;

  if (modoCine) {
    tiempoCine += dt;
    const x = Math.sin(tiempoCine * 0.035) * 35;
    const z = 70 + Math.cos(tiempoCine * 0.025) * 18;
    camera.position.set(x, altura(x, z) + 5.5, z);
    mirar.set(x * 0.4 - 25, 6, -80);
    camera.lookAt(mirar);
    // Punto de giro a 25 m delante, para pasar suave al modo libre
    camera.getWorldDirection(adelante);
    controles.target.copy(camera.position).addScaledVector(adelante, 25);
  } else {
    caminar(dt);
    // El punto de giro se apoya sobre el terreno
    controles.target.y = THREE.MathUtils.lerp(controles.target.y, altura(controles.target.x, controles.target.z) + 2, 0.1);
    controles.update();
    // La cámara nunca entra en el suelo
    const suelo = altura(camera.position.x, camera.position.z) + 1.5;
    if (camera.position.y < suelo) camera.position.y = suelo;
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
  requestAnimationFrame(animar);
}
animar();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
