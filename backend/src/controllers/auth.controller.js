// backend/src/controllers/auth.controller.js (LOGIN + ME + CAMBIO PASS + BOOTSTRAP)
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../config/db.js";

const sign = u => jwt.sign({ id:u.id, email:u.email, rol:u.rol }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES || "7d" });

export async function login(req, res){
  const { email, password } = req.body||{};
  if(!email || !password) return res.status(400).json({ error:"Datos incompletos" });
  const [rows] = await pool.execute("SELECT id,email,rol,password_hash,estado FROM usuarios WHERE email=? LIMIT 1",[email]);
  const u = rows[0];
  if(!u) return res.status(401).json({ error:"Credenciales inválidas" });
  if(u.estado !== 'ACTIVO') return res.status(403).json({ error:`Cuenta ${u.estado}.` });
  const ok = await bcrypt.compare(password, u.password_hash||"");
  if(!ok) return res.status(401).json({ error:"Credenciales inválidas" });
  return res.json({ token: sign(u), user:{ id:u.id, email:u.email, rol:u.rol } });
}

export async function me(req,res){ res.json({ user:req.user }); }

export async function changePassword(req,res){
  const { current, next } = req.body||{};
  if(!current || !next) return res.status(400).json({ error:"Datos incompletos" });
  const [[u]] = await pool.query("SELECT id,password_hash FROM usuarios WHERE id=?",[req.user.id]);
  const ok = await bcrypt.compare(current, u?.password_hash||"");
  if(!ok) return res.status(401).json({ error:"Actual incorrecta" });
  const hash = await bcrypt.hash(next,10);
  await pool.execute("UPDATE usuarios SET password_hash=? WHERE id=?",[hash, req.user.id]);
  res.json({ ok:true });
}

export async function bootstrapAdmin(req,res){
  const token = req.headers["x-setup-token"];
  if(!token || token !== process.env.ADMIN_SETUP_TOKEN) return res.status(403).json({ error:"No autorizado" });
  const { email, password } = req.body||{};
  if(!email || !password) return res.status(400).json({ error:"Datos incompletos" });
  const hash = await bcrypt.hash(password,10);
  // crea admin si no existe; siempre lo deja ACTIVO
  await pool.execute(
    `INSERT INTO usuarios (nombre_completo, profesion, email, telefono, dpi, rol, password_hash, estado)
     VALUES ('Administrador','Admin','${email}','-','-', 'ADMIN', ?, 'ACTIVO')
     ON DUPLICATE KEY UPDATE password_hash=VALUES(password_hash), estado='ACTIVO', rol='ADMIN'`,
    [hash]
  );
  res.json({ ok:true });
}
