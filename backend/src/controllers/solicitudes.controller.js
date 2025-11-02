// backend/src/controllers/solicitudes.controller.js
import path from 'node:path';
import fs from 'node:fs';
import { pool } from '../config/db.js';
import { v4 as uuidv4 } from 'uuid';
import { enviarCorreo } from '../config/mailer.js';
import { plantillas } from '../emails/templates.js';

const UPLOAD_DIR = process.env.UPLOAD_DIR || 'uploads';

export async function crearSolicitud(req, res) {
  // El pre-middleware de la ruta puede haberte puesto un solicitudId
  const solicitudId = req.body?.solicitudId || uuidv4();

  try {
    const { nombre_completo, profesion, email, telefono, dpi, rol_solicitado } = req.body;

    // Validaciones mínimas
    if (!nombre_completo || !profesion || !email || !telefono || !dpi || !rol_solicitado) {
      // limpia la carpeta creada si ya subiste archivos en esta request
      safeRemoveUploadFolder(solicitudId);
      return res.status(400).json({ error: 'Datos incompletos' });
    }
    if (!['TECNICO','VALUADOR'].includes(rol_solicitado)) {
      safeRemoveUploadFolder(solicitudId);
      return res.status(400).json({ error: 'Rol inválido' });
    }

    // ✅ 1) Chequeo de duplicado antes de insertar
    const [dup] = await pool.execute(
      'SELECT id, estado FROM solicitudes WHERE email=? AND rol_solicitado=? LIMIT 1',
      [email, rol_solicitado]
    );
    if (dup.length) {
      // si ya existe, borra lo que se subió con este NUEVO solicitudId (para no dejar basura)
      safeRemoveUploadFolder(solicitudId);
      return res.status(409).json({
        error: 'Ya existe una solicitud para este correo y rol.',
        id: dup[0].id,
        estado: dup[0].estado
      });
    }

    // ✅ 2) Insertar solicitud
    await pool.execute(
      `INSERT INTO solicitudes (id, nombre_completo, profesion, email, telefono, dpi, rol_solicitado)
       VALUES (?,?,?,?,?,?,?)`,
      [solicitudId, nombre_completo, profesion, email, telefono, dpi, rol_solicitado]
    );

    // Archivos subidos por multer
    const archivos = req.files || {};
    const tieneDPI = !!archivos.dpi?.[0];
    const tieneCV = !!archivos.cv?.[0];
    const tieneDiploma = !!archivos.diploma?.[0];

    if (!tieneDPI || !tieneCV) {
      // invalida creación: elimina carpeta e inserción? -> mantenemos la solicitud PENDIENTE sin docs
      // Si prefieres revertir inserción, haz un DELETE:
      await pool.execute('DELETE FROM documentos WHERE solicitud_id=?', [solicitudId]);
      await pool.execute('DELETE FROM solicitudes WHERE id=?', [solicitudId]);
      safeRemoveUploadFolder(solicitudId);
      return res.status(400).json({ error: 'DPI y CV son obligatorios.' });
    }
    if (rol_solicitado === 'VALUADOR' && !tieneDiploma) {
      await pool.execute('DELETE FROM documentos WHERE solicitud_id=?', [solicitudId]);
      await pool.execute('DELETE FROM solicitudes WHERE id=?', [solicitudId]);
      safeRemoveUploadFolder(solicitudId);
      return res.status(400).json({ error: 'El diploma es obligatorio para Valuador.' });
    }

    // Guardar metadatos de archivos
    const toInsert = [];
    const pushFile = (tipo, f) => toInsert.push([
      solicitudId, tipo, f.filename, f.mimetype, f.size,
      `${UPLOAD_DIR}/${solicitudId}/${f.filename}`
    ]);

    if (archivos.dpi?.[0]) pushFile('DPI', archivos.dpi[0]);
    if (archivos.cv?.[0]) pushFile('CV', archivos.cv[0]);
    if (archivos.diploma?.[0]) pushFile('DIPLOMA_VALUADOR', archivos.diploma[0]);

    if (toInsert.length) {
      await pool.query(
        'INSERT INTO documentos (solicitud_id, tipo, filename, mime, size_bytes, ruta) VALUES ?',
        [toInsert]
      );
    }

    // Email de recibido (que no rompa el flujo si falla)
    try {
      await enviarCorreo({
        to: email,
        subject: 'Solicitud recibida',
        html: plantillas.recibido({ nombre: nombre_completo })
      });
    } catch (e) {
      console.warn('[MAILER] Falló el envío de recibido, continúo:', e?.code || e?.message || e);
    }

    return res.status(201).json({ id: solicitudId, estado: 'PENDIENTE' });

  } catch (err) {
    // ✅ 3) Red de seguridad por si aún así pega ER_DUP_ENTRY
    if (err?.code === 'ER_DUP_ENTRY') {
      safeRemoveUploadFolder(solicitudId);
      try {
        const [dup] = await pool.execute(
          'SELECT id, estado FROM solicitudes WHERE email=? AND rol_solicitado=? LIMIT 1',
          [req.body.email, req.body.rol_solicitado]
        );
        if (dup.length) {
          return res.status(409).json({
            error: 'Ya existe una solicitud para este correo y rol.',
            id: dup[0].id,
            estado: dup[0].estado
          });
        }
      } catch {}
      return res.status(409).json({ error: 'Conflicto por duplicado' });
    }

    console.error(err);
    safeRemoveUploadFolder(solicitudId);
    return res.status(500).json({ error: 'Error al crear solicitud' });
  }
}

export async function listarMisSolicitudes(req, res) {
  try {
    const email = req.query.email;
    const [rows] = await pool.execute(
      'SELECT * FROM solicitudes WHERE email=? ORDER BY creado_en DESC', [email]
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: 'Error al listar' });
  }
}

// util
function safeRemoveUploadFolder(id) {
  try {
    const dir = path.join(process.cwd(), UPLOAD_DIR, id);
    fs.rmSync(dir, { recursive: true, force: true });
  } catch {}
}
