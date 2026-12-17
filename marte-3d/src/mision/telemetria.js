// =====================================================================
//  Telemetría de Percy con el patrón de Open MCT:
//   1) OBJETOS: cada dato declara su nombre, unidad y qué valor es eje / dato (hints).
//   2) PROVEEDORES: saben de dónde sale el dato.
//        request(obj)        → historial completo (para la gráfica)
//        subscribe(obj, cb)  → valores en vivo (devuelve función para cancelar)
// =====================================================================
import { minutosLuz } from './luz.js';

// Fuente: https://mars.nasa.gov/mmgis-maps/M20/Layers/json/M20_waypoints.json
// Se pide a través del proxy de Vite (/nasa → mars.nasa.gov) porque la NASA bloquea CORS al navegador.
export const URL_WAYPOINTS = '/nasa/mmgis-maps/M20/Layers/json/M20_waypoints.json';
export const ATERRIZAJE = new Date('2021-02-18T20:55:00Z'); // Sol 0 en el cráter Jezero
const MS_POR_SOL = 88775244; // un día marciano: 24 h 39 min 35 s

export const solActual = (fecha = new Date()) => (fecha - ATERRIZAJE) / MS_POR_SOL;

// ---------- 1) Objetos de telemetría ----------
export const objetos = [
  {
    identifier: 'percy.distancia',
    name: 'Distancia recorrida',
    proveedor: 'nasa-waypoints',
    campo: 'dist_total_m',
    convertir: (m) => m / 1000,
    telemetry: {
      values: [
        { key: 'sol', name: 'Sol', units: 'sol', hints: { domain: 1 } },
        { key: 'valor', name: 'Distancia total', units: 'km', format: 'float', decimales: 2, hints: { range: 1 } },
      ],
    },
    frase: (v) => `Percy ha manejado ${v.toFixed(1)} km desde que aterrizó: como ${(v / 42.195).toFixed(1)} maratones, a menos de 0.2 km/h.`,
  },
  {
    identifier: 'percy.altura',
    name: 'Altura del terreno',
    proveedor: 'nasa-waypoints',
    campo: 'elev_geoid',
    convertir: (m) => m,
    telemetry: {
      values: [
        { key: 'sol', name: 'Sol', units: 'sol', hints: { domain: 1 } },
        { key: 'valor', name: 'Elevación (areoide)', units: 'm', format: 'float', decimales: 0, hints: { range: 1 } },
      ],
    },
    frase: (v, serie) => {
      const subida = v - serie[0].valor;
      return `Está ${Math.abs(v).toFixed(0)} m bajo el "nivel del mar" de Marte, pero ya subió ${subida.toFixed(0)} m desde el fondo del cráter Jezero.`;
    },
  },
  {
    identifier: 'percy.inclinacion',
    name: 'Inclinación',
    proveedor: 'nasa-waypoints',
    campo: 'tilt',
    convertir: (g) => g,
    telemetry: {
      values: [
        { key: 'sol', name: 'Sol', units: 'sol', hints: { domain: 1 } },
        { key: 'valor', name: 'Inclinación del rover', units: '°', format: 'float', decimales: 1, hints: { range: 1 } },
      ],
    },
    frase: (v, serie) => {
      const max = Math.max(...serie.map((d) => d.valor));
      return `Percy está inclinado ${v.toFixed(1)}° sobre el suelo. Su récord en la misión es ${max.toFixed(1)}°; está diseñado para no volcar hasta 45°.`;
    },
  },
  {
    identifier: 'tierra.luz',
    name: 'Tiempo de luz Tierra → Marte',
    proveedor: 'calculo-orbital',
    telemetry: {
      values: [
        { key: 'utc', name: 'Fecha', units: 'ms', format: 'utc', hints: { domain: 1 } },
        { key: 'valor', name: 'Retraso de señal', units: 'min', format: 'float', decimales: 2, hints: { range: 1 } },
      ],
    },
    frase: (v) => {
      const min = Math.floor(v), s = Math.round((v - min) * 60);
      return `Una orden enviada ahora tarda ${min} min ${s} s en llegar. Por eso nadie maneja a Percy en tiempo real: planea su ruta solo.`;
    },
  },
];

// ---------- 2) Proveedores ----------
let cargaWaypoints = null;
function waypoints() {
  // Se descarga una sola vez y la comparten los 3 datos de la NASA
  cargaWaypoints ??= fetch(URL_WAYPOINTS).then((r) => {
    if (!r.ok) throw new Error(`NASA respondió ${r.status}`);
    return r.json();
  }).then((j) => j.features
    .map((f) => f.properties)
    // Solo fin de manejo ("y"): las localizaciones a mitad de manejo ("m") traen la distancia total en 0
    .filter((p) => p.final === 'y')
    .sort((a, b) => a.sol - b.sol));
  return cargaWaypoints;
}

export const proveedores = [
  {
    key: 'nasa-waypoints',
    nombre: 'NASA/JPL · historial de manejos M20',
    supportsRequest: (o) => o.proveedor === 'nasa-waypoints',
    request: async (o) =>
      (await waypoints())
        .filter((p) => Number.isFinite(p[o.campo]))
        .map((p) => ({ sol: p.sol, valor: o.convertir(p[o.campo]) })),
    supportsSubscribe: () => false, // la NASA publica el historial; no hay flujo en vivo
  },
  {
    key: 'calculo-orbital',
    nombre: 'Cálculo en vivo · órbitas JPL',
    supportsRequest: (o) => o.proveedor === 'calculo-orbital',
    request: async () => {
      // Un punto por día, desde el aterrizaje hasta hoy
      const serie = [];
      const hoy = Date.now();
      for (let t = ATERRIZAJE.getTime(); t < hoy; t += 86400000) serie.push({ utc: t, valor: minutosLuz(new Date(t)) });
      serie.push({ utc: hoy, valor: minutosLuz(new Date(hoy)) });
      return serie;
    },
    supportsSubscribe: (o) => o.proveedor === 'calculo-orbital',
    subscribe: (o, cb) => {
      const id = setInterval(() => cb({ utc: Date.now(), valor: minutosLuz() }), 1000);
      return () => clearInterval(id);
    },
  },
];

export const proveedorDe = (o) => proveedores.find((p) => p.supportsRequest(o));
export const valorRango = (o) => o.telemetry.values.find((v) => v.hints.range);
export const valorDominio = (o) => o.telemetry.values.find((v) => v.hints.domain);
