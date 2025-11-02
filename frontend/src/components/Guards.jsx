// frontend/src/components/Guards.jsx
import { Navigate } from "react-router-dom";
import { getUser } from "../services/auth";

export function RequireAuth({ children }) {
  const u = getUser();
  return u ? children : <Navigate to="/login" replace />;
}

export function RequireRole({ role, children }) {
  const u = getUser();
  if (!u) return <Navigate to="/login" replace />;
  return u.rol === role ? children : <Navigate to="/login" replace />;
}

// Anónimos solamente: si ya está logueado, mándalo a su dashboard
export function RequireAnon({ children }) {
  const u = getUser();
  if (!u) return children;
  return u.rol === "ADMIN" ? <Navigate to="/admin" replace /> : <Navigate to="/mis-solicitudes" replace />;
}
