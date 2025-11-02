// backend/src/controllers/registro.controller.js
import path from "node:path";
import fs from "node:fs";
import bcrypt from "bcryptjs";
import { pool } from "../config/db.js";
import { enviarCorreo } from "../config/mailer.js";
import { plantillas } from "../emails/templates.js";

const UPLOAD_DIR = process.env.UPLOAD_DIR || "uploads";

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

function moveFileSync(src, dest) {
  ensureDir(path.dirname(dest));
  fs.renameSync(src, dest); // mueve (atajo sobre copiar+borrar)
}

export async function registrarUsuario(req, res){
  try{
    const { nombre_completo, profesion, email, telefono, dpi, rol, password } = req.body || {};
    if(!nombre_completo || !profesion || !email || !telefono || !dpi || !rol || !password)
      return res.status(400).json({ error:"Datos incompletos" });
    if(!['TECNICO','VALUADOR'].includes(rol))
      return res.status(400).json({ error:"Rol inválido" });

    const f = req.files || {};
    const fDPI = f.dpi?.[0];
    const fCV  = f.cv?.[0];
    const fDipl = f.diploma?.[0];
    if(!fDPI || !fCV) return res.status(400).json({ error:"DPI y CV son obligatorios" });
    if(rol === 'VALUADOR' && !fDipl) return res.status(400).json({ error:"Diploma obligatorio para Valuador" });

    // ¿email+rol ya existe?
    const [dup] = await pool.execute("SELECT id, estado FROM usuarios WHERE email=? AND rol=? LIMIT 1",[email,rol]);
    if(dup.length) return res.status(409).json({ error:"Ya existe un registro para este correo y rol", id:dup[0].id, estado:dup[0].estado });

    // Crear usuario PENDIENTE
    const hash = await bcrypt.hash(password, 10);
    const [ins] = await pool.execute(
      `INSERT INTO usuarios (nombre_completo, profesion, email, telefono, dpi, rol, password_hash, estado)
       VALUES (?,?,?,?,?,?,?, 'PENDIENTE')`,
      [nombre_completo, profesion, email, telefono, dpi, rol, hash]
    );
    const usuarioId = ins.insertId;

    // === MOVER archivos desde la carpeta provisional a uploads/<usuarioId>/ ===
    // req.files[*].path apunta a la ruta provisional creada por el storage
    const targetBase = path.join(process.cwd(), UPLOAD_DIR, String(usuarioId));
    ensureDir(targetBase);

    const moved = [];
    const move = (tipo, file) => {
      const dest = path.join(targetBase, file.filename);
      moveFileSync(file.path, dest);
      moved.push([
        usuarioId, tipo, file.filename, file.mimetype, file.size,
        path.posix.join(UPLOAD_DIR, String(usuarioId), file.filename) // ruta "web"
      ]);
    };

    move('DPI', fDPI);
    move('CV',  fCV);
    if (fDipl) move('DIPLOMA_VALUADOR', fDipl);

    if (moved.length) {
      await pool.query(
        "INSERT INTO documentos (usuario_id, tipo, filename, mime, size_bytes, ruta) VALUES ?",
        [moved]
      );
    }

    // Correo de recibido (no detiene flujo)
    try{
      await enviarCorreo({
        to: email,
        subject: "Registro recibido — En revisión",
        html: plantillas.recibido({ nombre: nombre_completo })
      });
    }catch(e){ console.warn('[MAILER] recibido falló:', e?.code||e?.message||e); }

    return res.status(201).json({ id: usuarioId, estado: 'PENDIENTE' });

  }catch(e){
    console.error(e);
    return res.status(500).json({ error:"Error en registro" });
  }
}
