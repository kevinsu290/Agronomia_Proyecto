// src/routes/admin.routes.js
import { Router } from "express";
import {
  listarUsuariosPendientes,
  verDocumentosUsuario,
  aprobarUsuario,
  rechazarUsuario,
} from "../controllers/admin.controller.js";

const r = Router();

r.get("/solicitudes", listarUsuariosPendientes);
r.get("/solicitudes/:id/documentos", verDocumentosUsuario);
r.post("/solicitudes/:id/aprobar", aprobarUsuario);
r.post("/solicitudes/:id/rechazar", rechazarUsuario);

export default r;
