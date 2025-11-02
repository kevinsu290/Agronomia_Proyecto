// frontend/src/utils/fileUrl.js
import { api } from "../services/api";

export function fileUrl(pathLike = "") {
  if (!pathLike) return "#";
  if (/^https?:\/\//i.test(pathLike)) return pathLike;

  const base = (api.defaults.baseURL || "").replace(/\/+$/, "");
  // si termina en /api, lo removemos para apuntar al host raíz
  const host = base.endsWith("/api") ? base.slice(0, -4) : base;

  const rel = String(pathLike).replace(/^\/+/, "");
  return `${host}/${rel}`;
}
