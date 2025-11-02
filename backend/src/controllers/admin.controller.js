// src/controllers/admin.controller.js
import { pool } from "../config/db.js";
import { enviarCorreo } from "../config/mailer.js";
import { plantillas } from "../emails/templates.js";

/** Lista todas las solicitudes (usuarios), el cliente decide qué mostrar */
export async function listarUsuariosPendientes(req, res) {
  const [rows] = await pool.execute(
    "SELECT id, nombre_completo, email, profesion, telefono, dpi, rol, estado, creado_en FROM usuarios ORDER BY creado_en DESC"
  );
  res.json(rows);
}

export async function verDocumentosUsuario(req, res) {
  const { id } = req.params;
  const [rows] = await pool.execute("SELECT * FROM documentos WHERE usuario_id=?", [id]);
  res.json(rows);
}

/** Transición válida: PENDIENTE -> ACTIVO */
export async function aprobarUsuario(req, res) {
  const { id } = req.params;

  // Solo permite aprobar si está PENDIENTE
  const [r] = await pool.execute(
    "UPDATE usuarios SET estado='ACTIVO' WHERE id=? AND estado='PENDIENTE'",
    [id]
  );

  if (r.affectedRows === 0) {
    // Consulta estado actual para mensaje claro
    const [[u]] = await pool.query("SELECT estado FROM usuarios WHERE id=?", [id]);
    if (!u) return res.status(404).json({ error: "Usuario no existe" });
    if (u.estado === "ACTIVO")
      return res.status(409).json({ error: "Ya estaba APROBADO (ACTIVO)" });
    if (u.estado === "RECHAZADO")
      return res.status(409).json({ error: "No se puede aprobar porque está RECHAZADO" });
    return res.status(409).json({ error: "Transición inválida" });
  }

  try {
    const [[u]] = await pool.query("SELECT nombre_completo,email FROM usuarios WHERE id=?", [id]);
    await enviarCorreo({
      to: u.email,
      subject: "Cuenta aprobada — Ya puedes iniciar sesión",
      html: plantillas.aprobada({ nombre: u.nombre_completo }),
    });
  } catch { /* no romper si el correo falla */ }

  res.json({ ok: true, estado: "ACTIVO" });
}

/** Transición válida: PENDIENTE -> RECHAZADO */
export async function rechazarUsuario(req, res) {
  const { id } = req.params;
  const { motivo } = req.body || {};

  // Solo permite rechazar si está PENDIENTE
  const [r] = await pool.execute(
    "UPDATE usuarios SET estado='RECHAZADO' WHERE id=? AND estado='PENDIENTE'",
    [id]
  );

  if (r.affectedRows === 0) {
    const [[u]] = await pool.query("SELECT estado FROM usuarios WHERE id=?", [id]);
    if (!u) return res.status(404).json({ error: "Usuario no existe" });
    if (u.estado === "RECHAZADO")
      return res.status(409).json({ error: "Ya estaba RECHAZADO" });
    if (u.estado === "ACTIVO")
      return res.status(409).json({ error: "No se puede rechazar porque ya fue APROBADO" });
    return res.status(409).json({ error: "Transición inválida" });
  }

  try {
    const [[u]] = await pool.query("SELECT nombre_completo,email FROM usuarios WHERE id=?", [id]);
    await enviarCorreo({
      to: u.email,
      subject: "Cuenta rechazada",
      html: plantillas.rechazada({ nombre: u.nombre_completo, motivo: motivo || "No cumple requisitos" }),
    });
  } catch { /* no romper si el correo falla */ }

  res.json({ ok: true, estado: "RECHAZADO" });
}
