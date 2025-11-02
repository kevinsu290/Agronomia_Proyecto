import { Router } from 'express';
import { crearSolicitud, listarMisSolicitudes } from '../controllers/solicitudes.controller.js';
import { upload } from '../middleware/upload.js';
import { v4 as uuidv4 } from 'uuid';

const r = Router();

// Pre middleware: genera solicitudId ANTES de multer
function prepararSolicitudId(req, res, next) {
  // si ya viene uno (tests), respétalo
  if (!req.body) req.body = {};
  if (!req.body.solicitudId) req.body.solicitudId = uuidv4();
  next();
}

// Subida de archivos (usa el solicitudId ya puesto por el pre)
const multi = upload.fields([
  { name: 'dpi', maxCount: 1 },
  { name: 'cv', maxCount: 1 },
  { name: 'diploma', maxCount: 1 }
]);

r.post('/', prepararSolicitudId, multi, crearSolicitud);
r.get('/', listarMisSolicitudes);

export default r;
