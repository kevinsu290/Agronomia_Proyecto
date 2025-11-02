// src/routes/auth.routes.js
import { Router } from "express";
import { login, me, changePassword, bootstrapAdmin } from "../controllers/auth.controller.js";
import { auth } from "../middleware/auth.js";

const r = Router();

r.post("/login", login);
r.get("/me", auth, me);
r.post("/change-password", auth, changePassword);
r.post("/bootstrap-admin", bootstrapAdmin);

export default r;
