// frontend/src/utils/area.js
export function areaHeron(a, b, c) {
  const A = Number(a), B = Number(b), C = Number(c);
  if (!(A > 0) || !(B > 0) || !(C > 0)) return null;
  if (A + B <= C || A + C <= B || B + C <= A) return null;
  const s = (A + B + C) / 2;
  const area = Math.sqrt(s * (s - A) * (s - B) * (s - C));
  return Number.isFinite(area) ? parseFloat(area.toFixed(2)) : null;
}

export function areaDesdeColindancias(colindancias = []) {
  const lados = colindancias
    .map(c => Number(c?.medida_m))
    .filter(n => Number.isFinite(n) && n > 0);
  if (lados.length === 3) return areaHeron(lados[0], lados[1], lados[2]);
  return null;
}
