// backend/src/middleware/auth.js (SIN CAMBIOS SI YA LO TIENES IGUAL)
import jwt from "jsonwebtoken";

export function auth(req, res, next) {
  try {
    const h = req.headers.authorization || "";
    const token = h.startsWith("Bearer ") ? h.slice(7) : null;
    if (!token) return res.status(401).json({ error: "No autenticado" });
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: "Token inválido" });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.rol))
      return res.status(403).json({ error: "No autorizado" });
    next();
  };
}
