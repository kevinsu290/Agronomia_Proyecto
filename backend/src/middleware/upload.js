// backend/src/middleware/upload.js (usa carpeta por usuario provisional; al registrar, el id real se usa en DB)
import multer from "multer";
import path from "node:path";
import fs from "node:fs";

const UPLOAD_DIR = process.env.UPLOAD_DIR || "uploads";

// Creamos carpeta temporal random; luego en DB guardamos rutas con el id real del usuario
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const provisional = req.filesFolderId || Date.now().toString(36);
    req.filesFolderId = provisional; // guardar referencia
    const dir = path.join(process.cwd(), UPLOAD_DIR, provisional);
    fs.mkdirSync(dir, { recursive:true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ts = Date.now();
    const safe = file.originalname.replace(/\s+/g,'_');
    cb(null, `${ts}-${safe}`);
  }
});

export const upload = multer({
  storage,
  limits: { fileSize: 5*1024*1024 }, // 5MB
});
