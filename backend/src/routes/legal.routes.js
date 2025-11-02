// backend/src/routes/legal.routes.js
import { Router } from "express";
import path from "node:path";
import fs from "node:fs";
import multer from "multer";
import { pool } from "../config/db.js";
import { auth, requireRole } from "../middleware/auth.js";

const router = Router();

/* ========== Multer (subidas) ========== */
const baseDir = path.join(process.cwd(), process.env.UPLOAD_DIR || "uploads");
const legalDir = path.join(baseDir, "legal");
fs.mkdirSync(legalDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, legalDir),
  filename: (_req, file, cb) => {
    const ts = Date.now();
    const safe = (file.originalname || "archivo").replace(/[^\w.\-]+/g, "_").slice(-180);
    cb(null, `${ts}-${safe}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});
const uploadLegalYRespaldo = upload.fields([
  { name: "file", maxCount: 10 },
  { name: "respaldo", maxCount: 10 },
]);

/* ========== Helpers ========== */
const toNull = (v) => (v === undefined || v === "" ? null : v);
const filePublicPath = (filename) => path.posix.join("uploads", "legal", filename);

/* ========== LISTA DEL USUARIO (VALUADOR) ========== */
router.get("/", auth, requireRole("VALUADOR"), async (req, res, next) => {
  try {
    // Nota: en tu tabla la columna es `tipo`, NO `tipo_respaldo`
    const [rows] = await pool.query(
      `
      SELECT
        d.id,
        d.usuario_id,
        d.tipo AS tipo_respaldo,
        d.fecha_cert AS fecha_certificacion,
        d.propietario,
        d.numero_escritura,
        d.area_m2,
        d.direccion,
        d.created_at,
        /* Conteos de archivos por clase y total */
        COALESCE(SUM(CASE WHEN a.clase='legal' THEN 1 ELSE 0 END), 0)    AS n_legal,
        COALESCE(SUM(CASE WHEN a.clase='respaldo' THEN 1 ELSE 0 END), 0) AS n_respaldo,
        COALESCE(COUNT(a.id), 0)                                         AS n_archivos
      FROM legal_documentos d
      LEFT JOIN legal_archivos a ON a.documento_id = d.id
      WHERE d.usuario_id = ?
      GROUP BY d.id
      ORDER BY d.id DESC
      `,
      [req.user.id]
    );

    res.json(rows);
  } catch (err) {
    next(err);
  }
});

/* ========== DETALLE SIMPLE (documento + archivos) ========== */
router.get("/:id", auth, requireRole("VALUADOR"), async (req, res, next) => {
  try {
    const docId = Number(req.params.id);

    const [[doc]] = await pool.query(
      `
      SELECT
        d.id,
        d.usuario_id,
        d.tipo AS tipo_respaldo,
        d.fecha_cert AS fecha_certificacion,
        d.propietario,
        d.numero_escritura,
        d.abogado,
        d.poseedor,
        d.area_m2,
        d.direccion,
        d.colindancias,
        d.lado_a_m, d.lado_b_m, d.lado_c_m,
        d.filename, d.mime, d.size_bytes, d.ruta,
        d.created_at
      FROM legal_documentos d
      WHERE d.id = ? AND d.usuario_id = ?
      `,
      [docId, req.user.id]
    );
    if (!doc) return res.status(404).json({ error: "No encontrado" });

    const [archivos] = await pool.query(
      `
      SELECT id, clase, filename, mimetype, size_bytes, ruta, created_at
      FROM legal_archivos
      WHERE documento_id = ?
      ORDER BY id ASC
      `,
      [docId]
    );

    // Si además guardaste un "principal" en legal_documentos, lo agregamos también:
    const allArchivos = [...archivos];
    if (doc.filename && doc.ruta) {
      allArchivos.unshift({
        id: `${doc.id}-main`,
        clase: "legal",
        filename: doc.filename,
        mimetype: doc.mime,
        size_bytes: doc.size_bytes,
        ruta: doc.ruta.startsWith("uploads") ? doc.ruta : filePublicPath(path.basename(doc.ruta)),
        created_at: doc.created_at,
      });
    }

    res.json({
      documento: doc,
      archivos: allArchivos,
    });
  } catch (err) {
    next(err);
  }
});

/* ========== DETALLE FULL (estructura homogénea) ========== */
router.get("/:id/full", auth, requireRole("VALUADOR"), async (req, res, next) => {
  try {
    const docId = Number(req.params.id);

    const [[doc]] = await pool.query(
      `
      SELECT
        d.id,
        d.usuario_id,
        d.tipo AS tipo_respaldo,
        d.fecha_cert AS fecha_certificacion,
        d.propietario,
        d.numero_escritura,
        d.abogado,
        d.poseedor,
        d.area_m2,
        d.direccion,
        d.colindancias,
        d.lado_a_m, d.lado_b_m, d.lado_c_m,
        d.filename, d.mime, d.size_bytes, d.ruta,
        d.created_at
      FROM legal_documentos d
      WHERE d.id = ? AND d.usuario_id = ?
      `,
      [docId, req.user.id]
    );
    if (!doc) return res.status(404).json({ error: "No encontrado" });

    const [arch] = await pool.query(
      `
      SELECT id, clase, filename, mimetype, size_bytes, ruta, created_at
      FROM legal_archivos
      WHERE documento_id = ?
      ORDER BY id ASC
      `,
      [docId]
    );

    const archivos = [...arch];
    if (doc.filename && doc.ruta) {
      archivos.unshift({
        id: `${doc.id}-main`,
        clase: "legal",
        filename: doc.filename,
        mimetype: doc.mime,
        size_bytes: doc.size_bytes,
        ruta: doc.ruta.startsWith("uploads") ? doc.ruta : filePublicPath(path.basename(doc.ruta)),
        created_at: doc.created_at,
      });
    }

    let colins = [];
    if (doc.colindancias) {
      try { colins = JSON.parse(doc.colindancias); } catch { /* noop */ }
    }

    res.json({
      id: doc.id,
      tipo_respaldo: doc.tipo_respaldo,
      fecha_certificacion: doc.fecha_certificacion,
      no_escritura: doc.numero_escritura,
      area_m2: doc.area_m2,
      direccion: doc.direccion,
      propiedad: { propietario: doc.propietario },
      lados: { a: doc.lado_a_m, b: doc.lado_b_m, c: doc.lado_c_m },
      colindancias: colins,
      archivos,
      created_at: doc.created_at,
    });
  } catch (err) {
    next(err);
  }
});

/* ========== CREAR (guarda TODOS los archivos) ========== */
router.post("/", auth, requireRole("VALUADOR"), uploadLegalYRespaldo, async (req, res, next) => {
  try {
    const tipo = (req.body.tipo || "").toUpperCase(); // "CERTIFICACION" | "ESCRITURA"
    if (!["CERTIFICACION", "ESCRITURA"].includes(tipo)) {
      return res.status(400).json({ error: 'Tipo inválido. Usa "CERTIFICACION" o "ESCRITURA".' });
    }

    const propietario = toNull(req.body.propietario);
    const direccion  = toNull(req.body.direccion);
    const area_m2    = req.body.area_m2 ? Number(req.body.area_m2) : null;

    const numero_escritura    = tipo === "ESCRITURA" ? toNull(req.body.numero_escritura) : null;
    const fecha_certificacion = tipo === "CERTIFICACION" ? toNull(req.body.fecha_cert) : null;

    const lado_a_m = toNull(req.body.lado_a_m);
    const lado_b_m = toNull(req.body.lado_b_m);
    const lado_c_m = toNull(req.body.lado_c_m);

    // Inserta documento base
    const [docRes] = await pool.query(
      `
      INSERT INTO legal_documentos
      (usuario_id, tipo, fecha_cert, propietario, numero_escritura,
       area_m2, direccion, colindancias, lado_a_m, lado_b_m, lado_c_m)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)
      `,
      [
        req.user.id,
        tipo,
        fecha_certificacion,      // fecha_cert
        propietario,
        numero_escritura,
        area_m2,
        direccion,
        null,                     // colindancias si las mandas por JSON
        lado_a_m, lado_b_m, lado_c_m,
      ]
    );
    const documentoId = docRes.insertId;

    // Inserta TODOS los archivos recibidos en legal_archivos
    const filesLegal    = Array.isArray(req.files?.file) ? req.files.file : [];
    const filesRespaldo = Array.isArray(req.files?.respaldo) ? req.files.respaldo : [];

    const insertFile = (clase, f) =>
      pool.query(
        `
        INSERT INTO legal_archivos
        (documento_id, clase, filename, mimetype, size_bytes, ruta)
        VALUES (?,?,?,?,?,?)
        `,
        [
          documentoId,
          clase, // 'legal' o 'respaldo'
          f.filename,
          f.mimetype,
          f.size,
          filePublicPath(f.filename),
        ]
      );

    for (const f of filesLegal)    await insertFile("legal", f);
    for (const f of filesRespaldo) await insertFile("respaldo", f);

    res.status(201).json({
      id: documentoId,
      files_guardados: {
        legal: filesLegal.length,
        respaldo: filesRespaldo.length,
        total: filesLegal.length + filesRespaldo.length,
      },
    });
  } catch (err) {
    if (err?.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ error: "Archivo demasiado grande (máx. 5MB)" });
    }
    next(err);
  }
});

export default router;
