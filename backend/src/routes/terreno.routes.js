// backend/src/routes/terreno.routes.js
import { Router } from "express";
import { pool } from "../config/db.js";
import { auth, requireRole } from "../middleware/auth.js";
import {
  to2, to4,
  factorPorFrente, factorPorFondo, factorPorExtension, factorPorForma,
  factorPorPendiente, factorPorNivel, factorUbicacionNoInterior,
} from "../utils/terreno-factores.js";

const router = Router();

// --- Lookup exacto del factor interior desde DB ---
async function obtenerFactorInteriorExacto(distancia, fondo) {
  const T = "factor_interior_matriz";
  const [[row]] = await pool.query(
    `SELECT factor FROM ${T} WHERE distancia_m = ? AND fondo_m = ?`,
    [to2(distancia), to2(fondo)]
  );
  if (!row) {
    const [dists] = await pool.query(
      `SELECT distancia_m FROM ${T} WHERE fondo_m = ? ORDER BY distancia_m`,
      [to2(fondo)]
    );
    const opciones = dists.map(r => Number(r.distancia_m)).join(", ") || "(sin valores para ese fondo)";
    throw new Error(
      `No hay factor definido para fondo=${fondo} y distancia=${distancia}. ` +
      `Valores permitidos de distancia para ese fondo: ${opciones}`
    );
  }
  return Number(row.factor);
}

/* ================== RUTAS ================== */

// Health opcional
router.get("/health", (_req, res) => res.json({ ok: true }));

// Factor interior exacto (validación estricta)
router.get("/interior-factor", auth, requireRole("VALUADOR"), async (req, res) => {
  try {
    const distancia = Number(req.query.distancia);
    const fondo = Number(req.query.fondo);
    if (!Number.isFinite(distancia) || !Number.isFinite(fondo)) {
      return res.status(400).json({ error: "Params inválidos" });
    }
    const f = await obtenerFactorInteriorExacto(distancia, fondo);
    res.json({ factor: f });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Previsualización (no persiste)
router.post("/preview", auth, requireRole("VALUADOR"), async (req, res) => {
  try {
    const {
      ubicacion_manzana, uso,
      distancia_frente_via_publica, fondo_lote,
      frente_m, area_m2, forma, pendiente_pct, nivel_posicion, desnivel_m,
    } = req.body || {};

    let fUb = factorUbicacionNoInterior(ubicacion_manzana, uso);
    if (ubicacion_manzana === "LOTE_INTERIOR") {
      fUb = await obtenerFactorInteriorExacto(
        Number(distancia_frente_via_publica),
        Number(fondo_lote)
      );
    }

    const fFrente = factorPorFrente(frente_m);
    const fFondo  = factorPorFondo(fondo_lote);
    const fExt    = factorPorExtension(area_m2);
    const fForma  = factorPorForma(forma);
    const fPend   = factorPorPendiente(pendiente_pct);
    const fNivel  = factorPorNivel(desnivel_m, nivel_posicion);

    const factor_total = to4(fUb * fFrente * fFondo * fExt * fForma * fPend * fNivel);

    res.json({
      factor_ubicacion:  to2(fUb),
      factor_frente:     to2(fFrente),
      factor_fondo:      to2(fFondo),
      factor_extension:  to2(fExt),
      factor_forma:      to2(fForma),
      factor_pendiente:  to2(fPend),
      factor_nivel:      to2(fNivel),
      factor_total,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message || "Error en preview" });
  }
});

// Listar por usuario (VALUADOR)
router.get("/", auth, requireRole("VALUADOR"), async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT * FROM terrenos WHERE usuario_id=? ORDER BY id DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Error al listar" });
  }
});

// Crear
router.post("/", auth, requireRole("VALUADOR"), async (req, res) => {
  try {
    const {
      nombre,
      ubicacion_manzana,              // MEDIAL_CUADRA | ESQUINA | LOTE_INTERIOR
      uso,                            // RESIDENCIAL | COMERCIAL (solo si ESQUINA)
      distancia_frente_via_publica,
      fondo_lote,
      frente_m,
      area_m2,
      forma,
      pendiente_pct,
      nivel_posicion,                 // SOBRE | BAJO
      desnivel_m,
    } = req.body || {};

    if (!nombre) return res.status(400).json({ error: "nombre requerido" });

    const VALS_UB = ["MEDIAL_CUADRA", "ESQUINA", "LOTE_INTERIOR"];
    if (!VALS_UB.includes(ubicacion_manzana)) {
      return res.status(400).json({ error: "ubicacion_manzana inválida" });
    }
    if (ubicacion_manzana === "ESQUINA" && !["RESIDENCIAL", "COMERCIAL"].includes(uso)) {
      return res.status(400).json({ error: "uso inválido para ESQUINA" });
    }

    // Factores:
    let fUb = factorUbicacionNoInterior(ubicacion_manzana, uso);
    let fInterior = null;
    if (ubicacion_manzana === "LOTE_INTERIOR") {
      fInterior = await obtenerFactorInteriorExacto(
        Number(distancia_frente_via_publica),
        Number(fondo_lote)
      );
      fUb = fInterior; // ubic. toma el valor del lookup cuando es interior
    }
    const fFrente = factorPorFrente(frente_m);
    const fFondo  = factorPorFondo(fondo_lote);
    const fExt    = factorPorExtension(area_m2);
    const fForma  = factorPorForma(forma);
    const fPend   = factorPorPendiente(pendiente_pct);
    const fNivel  = factorPorNivel(desnivel_m, nivel_posicion);

    const factor_total = to4(
      Number(fUb) * Number(fFrente) * Number(fFondo) *
      Number(fExt) * Number(fForma) * Number(fPend) * Number(fNivel)
    );

    const params = [
      req.user.id,                // usuario_id
      nombre,
      ubicacion_manzana,
      uso || null,
      to2(distancia_frente_via_publica),
      to2(fondo_lote),
      to2(frente_m),
      to2(area_m2),
      forma || null,
      to2(pendiente_pct),
      nivel_posicion || null,
      to2(desnivel_m),
      to2(fFrente),
      to2(fFondo),
      to2(fExt),
      to2(fForma),
      to2(fPend),
      to2(fNivel),
      fInterior,                  // factor_interior
      to2(fUb),                   // factor_ubicacion (o el de interior)
      factor_total,
    ];

    const [r] = await pool.query(
      `INSERT INTO terrenos (
        usuario_id, nombre, ubicacion_manzana, uso,
        distancia_frente_via_publica, fondo_lote, frente_m, area_m2,
        forma, pendiente_pct, nivel_posicion, desnivel_m,
        factor_frente, factor_fondo, factor_extension, factor_forma,
        factor_pendiente, factor_nivel, factor_interior, factor_ubicacion, factor_total
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      params
    );

    const [[row]] = await pool.query(`SELECT * FROM terrenos WHERE id=?`, [r.insertId]);
    res.status(201).json(row);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message || "Error al crear" });
  }
});

export default router;
