// backend/src/utils/terreno-factores.js
// --- Redondeos útiles ---
export const to2 = (v) => Math.round((Number(v) + Number.EPSILON) * 100) / 100;
export const to4 = (v) => Math.round((Number(v) + Number.EPSILON) * 10000) / 10000;

// 1) Frente del predio (m)
export function factorPorFrente(frente) {
  const v = Number(frente || 0);
  if (v >= 8.0) return 1.00;
  if (v >= 7.0) return 0.95;
  if (v >= 6.0) return 0.90;
  if (v >= 5.0) return 0.85;
  if (v >= 4.0) return 0.80;
  return 0.80; // < 4.00
}

// 2) Fondo del terreno (m)
export function factorPorFondo(fondo) {
  const v = Number(fondo || 0);
  if (v <= 40.00) return 1.00;
  if (v <= 45.00) return 0.95;
  if (v <= 50.00) return 0.90;
  if (v <= 55.00) return 0.85;
  if (v <= 60.00) return 0.80;
  if (v <= 65.00) return 0.75;
  if (v <= 70.00) return 0.70;
  return 0.65; // > 70
}

// 3) Extensión (área m2)
export function factorPorExtension(area) {
  const a = Number(area || 0);
  if (a <= 600.00) return 1.00;
  if (a <= 1200.00) return 0.97;
  if (a <= 1600.00) return 0.94;
  if (a <= 2000.00) return 0.91;
  if (a <= 2400.00) return 0.88;
  if (a <= 2800.00) return 0.85;
  if (a <= 3200.00) return 0.82;
  if (a <= 3600.00) return 0.79;
  if (a <= 4000.00) return 0.76;
  if (a <= 4400.00) return 0.73;
  return 0.70; // > 4400
}

// 4) Forma (geometría)
export function factorPorForma(forma) {
  switch (String(forma || "").toUpperCase()) {
    case "REGULAR": return 1.00;
    case "IRREGULAR": return 0.90;
    case "MUY_IRREGULAR": return 0.85;
    case "TRIANGULO_DELTA": return 0.80;
    case "TRIANGULO_NABLA": return 0.50;
    default: return 1.00;
  }
}

// 5) Pendiente (%)
export function factorPorPendiente(pct) {
  const p = Number(pct || 0);
  if (p <= 5.0)  return 1.00;
  if (p <= 10.0) return 0.90;
  if (p <= 30.0) return 0.80;
  return 0.25; // > 30.0
}

// 6) Sobre/bajo nivel (desnivel m)
export function factorPorNivel(desnivel_m, posicion) {
  const d = Number(desnivel_m || 0);
  const pos = String(posicion || "SOBRE").toUpperCase();
  if (d <= 1.00) return 1.00;

  const tabla = [
    { max: 2.00, sobre: 0.92, bajo: 0.90 },
    { max: 3.00, sobre: 0.86, bajo: 0.82 },
    { max: 4.00, sobre: 0.82, bajo: 0.78 },
    { max: 5.00, sobre: 0.77, bajo: 0.71 },
    { max: 6.00, sobre: 0.74, bajo: 0.67 },
    { max: 7.00, sobre: 0.71, bajo: 0.65 },
    { max: 8.00, sobre: 0.69, bajo: 0.62 },
    { max: 9.00, sobre: 0.67, bajo: 0.60 },
  ];
  for (const row of tabla) {
    if (d <= row.max) return pos === "BAJO" ? row.bajo : row.sobre;
  }
  return pos === "BAJO" ? 0.46 : 0.65; // > 9.00
}

// Ubicación (no interior)
export function factorUbicacionNoInterior(ubic, uso) {
  if (ubic === "MEDIAL_CUADRA") return 1.0;
  if (ubic === "ESQUINA") return (uso === "COMERCIAL") ? 1.2 : 1.1;
  return 1.0;
}
