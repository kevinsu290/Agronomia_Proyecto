// src/routes/registro.routes.js
import { Router } from "express";
import { registrarUsuario } from "../controllers/registro.controller.js";
import { upload } from "../middleware/upload.js";

const r = Router();

const multi = upload.fields([
  { name: "dpi", maxCount: 1 },
  { name: "cv", maxCount: 1 },
  { name: "diploma", maxCount: 1 },
]);

r.post("/", multi, registrarUsuario);

export default r;
