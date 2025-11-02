// backend/src/utils/heron.js
export function heronArea(a, b, c) {
  const A = Number(a), B = Number(b), C = Number(c);
  if (!Number.isFinite(A) || !Number.isFinite(B) || !Number.isFinite(C)) return null;
  if (A <= 0 || B <= 0 || C <= 0) return null;
  // Desigualdad triangular
  if (A + B <= C || A + C <= B || B + C <= A) return null;
  const s = (A + B + C) / 2;
  const area = Math.sqrt(s * (s - A) * (s - B) * (s - C));
  return Number.isFinite(area) ? Number(area.toFixed(2)) : null;
}

/**
 * Intenta resolver un área válida con prioridad:
 * 1) area_m2 explícita (>0)
 * 2) Tres lados (lado_a_m, lado_b_m, lado_c_m)
 * 3) Tres colindancias con medida_m
 */
export function resolverArea({ area_m2, lado_a_m, lado_b_m, lado_c_m, colindancias } = {}) {
  const directa = Number(area_m2);
  if (Number.isFinite(directa) && directa > 0) return Number(directa.toFixed(2));

  const A = Number(lado_a_m), B = Number(lado_b_m), C = Number(lado_c_m);
  if ([A, B, C].every(n => Number.isFinite(n) && n > 0)) {
    const h = heronArea(A, B, C);
    if (h != null) return h;
  }

  if (Array.isArray(colindancias)) {
    const lados = colindancias
      .map(c => Number(c?.medida_m))
      .filter(n => Number.isFinite(n) && n > 0);
    if (lados.length === 3) {
      const h = heronArea(lados[0], lados[1], lados[2]);
      if (h != null) return h;
    }
  }

  return null;
}
