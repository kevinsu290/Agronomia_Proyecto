// frontend/src/services/api.js
import axios from "axios";
import { getToken, clearAuth } from "./auth";

const RAW = import.meta.env.VITE_API_URL || "http://localhost:4000";
// quita barras al final y también "/api" si lo pusieron por error
let base = RAW.replace(/\/+$/, "").replace(/\/api$/i, "");

export const api = axios.create({
  baseURL: base, // ej: http://localhost:4000
  timeout: 8000,
});

api.interceptors.request.use((config) => {
  const token =
    (typeof getToken === "function" && getToken()) ||
    localStorage.getItem("token") ||
    sessionStorage.getItem("token") ||
    (JSON.parse(localStorage.getItem("user") || "{}")?.token ?? "");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const s = err?.response?.status;
    if (s === 401 || s === 403) {
      try { clearAuth?.(); } catch {}
      window.location.replace("/login");
      return;
    }
    return Promise.reject(err);
  }
);

// listar legales para el combo
await api.get("/valuador/legal");

// preview factores
await api.post("/preview-factores", payload);

// factor interior exacto
await api.get("/factores-interior", { params: { distancia, fondo } });

// CRUD terrenos
await api.get("/terrenos");
await api.post("/terrenos", payload);
