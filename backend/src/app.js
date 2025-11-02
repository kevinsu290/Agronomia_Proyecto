// backend/src/app.js
import express from "express";
import cors from "cors";
import morgan from "morgan";
import path from "node:path";

import authRoutes from "./routes/auth.routes.js";
import registroRoutes from "./routes/registro.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import legalRoutes from "./routes/legal.routes.js"; // ✅ import correcto
import { auth, requireRole } from "./middleware/auth.js";
import terrenoRoutes from "./routes/terreno.routes.js";

const app = express();

app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.use("/api/valuador/terreno", terrenoRoutes);

// archivos estáticos (uploads)
app.use(
  "/uploads",
  express.static(path.join(process.cwd(), process.env.UPLOAD_DIR || "uploads"))
);

// healthcheck
app.get("/salud", (_, res) => res.send("ok"));

// Público
app.use("/api/auth", authRoutes);
app.use("/api/registro", registroRoutes);

// Solo ADMIN
app.use("/api/admin", auth, requireRole("ADMIN"), adminRoutes);

// Solo VALUADOR — Módulo Legal
// ✅ aquí ya aplicas auth + rol; en la ruta no vuelvas a validarlos
app.use("/api/valuador/legal", auth, requireRole("VALUADOR"), legalRoutes);

export default app;
