// Tiempo de luz Tierra–Marte, calculado en vivo.
// Posiciones con los elementos orbitales aproximados de JPL (E. M. Standish,
// "Approximate Positions of the Planets", tabla 1, válida 1800–2050).

const ELEMENTOS = {
  //          a (UA)       e            I (°)         L (°)          ϖ (°)          Ω (°)
  tierra: { base: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0],
            ritmo: [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0.0] },
  marte:  { base: [1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891],
            ritmo: [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343] },
};
const RAD = Math.PI / 180;
const UA_KM = 149597870.7;
const C_KM_S = 299792.458;

function posicion(planeta, fecha) {
  const T = (fecha.getTime() / 86400000 + 2440587.5 - 2451545.0) / 36525; // siglos desde J2000
  const { base, ritmo } = ELEMENTOS[planeta];
  const [a, e, I, L, w, O] = base.map((v, i) => v + ritmo[i] * T);
  const omega = (w - O) * RAD, inc = I * RAD, nodo = O * RAD;
  let M = ((L - w) % 360) * RAD;
  // Ecuación de Kepler: M = E - e·sin(E)
  let E = M + e * Math.sin(M);
  for (let i = 0; i < 10; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const xp = a * (Math.cos(E) - e);
  const yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const co = Math.cos(omega), so = Math.sin(omega);
  const cO = Math.cos(nodo), sO = Math.sin(nodo);
  const cI = Math.cos(inc), sI = Math.sin(inc);
  return [
    (co * cO - so * sO * cI) * xp + (-so * cO - co * sO * cI) * yp,
    (co * sO + so * cO * cI) * xp + (-so * sO + co * cO * cI) * yp,
    so * sI * xp + co * sI * yp,
  ];
}

/** Distancia Tierra–Marte en km */
export function distanciaTierraMarte(fecha = new Date()) {
  const t = posicion('tierra', fecha), m = posicion('marte', fecha);
  return Math.hypot(m[0] - t[0], m[1] - t[1], m[2] - t[2]) * UA_KM;
}

/** Minutos que tarda la luz (o una orden de radio) en ir de la Tierra a Marte */
export function minutosLuz(fecha = new Date()) {
  return distanciaTierraMarte(fecha) / C_KM_S / 60;
}
