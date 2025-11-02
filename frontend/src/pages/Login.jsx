// frontend/src/pages/Login.jsx
import { useState, useId } from "react";
import { api } from "../services/api";
import { saveAuth } from "../services/auth";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [show, setShow] = useState(false);
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setMsg(null);

    const email = form.email.trim();
    const password = form.password.trim();
    if (!email || !password) {
      setMsg("Ingresa correo y contraseña.");
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", { email, password });
      // Guarda token y usuario
      saveAuth(data.token, data.user);

      // Redirección según rol — SOLO ADMIN o VALUADOR
      if (data.user?.rol === "ADMIN") {
        nav("/admin", { replace: true });
      } else if (data.user?.rol === "VALUADOR") {
        nav("/valuador", { replace: true }); // o "/valuador/legal" si prefieres
      } else {
        // Cualquier otro rol no permitido: regresa a login
        setMsg("Tu rol no tiene acceso a esta aplicación.");
        nav("/login", { replace: true });
      }
    } catch (err) {
      const s = err.response?.status;
      const t = err.response?.data?.error || "Error de login";
      if (s === 400) setMsg("Correo y contraseña son obligatorios.");
      else if (s === 401) setMsg("Credenciales inválidas.");
      else if (s === 403) setMsg("Tu cuenta no está ACTIVA (PENDIENTE o RECHAZADA).");
      else setMsg(t);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Iniciar sesión"
      subtitle="Accede con tus credenciales para continuar."
      notice={msg}
    >
      <form onSubmit={onSubmit} className="grid gap-5">
        <Field
          label="Correo"
          name="email"
          type="email"
          placeholder="tucorreo@dominio.com"
          value={form.email}
          onChange={onChange}
          autoComplete="email"
        />

        <Field
          label="Contraseña"
          name="password"
          type={show ? "text" : "password"}
          placeholder="••••••••"
          value={form.password}
          onChange={onChange}
          autoComplete="current-password"
          after={
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              className="rounded-md px-2 text-xs text-gray-500 hover:text-gray-900 dark:text-neutral-400 dark:hover:text-neutral-100"
              aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
            >
              {show ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
            </button>
          }
        />

        <button
          className="btn-primary h-11"
          disabled={loading || !form.email.trim() || !form.password.trim()}
        >
          {loading ? "Entrando..." : "Entrar"}
        </button>

        <p className="text-[11px] leading-4 text-gray-500/80 dark:text-neutral-400/70">
          Al iniciar sesión aceptas las políticas y el uso de tu correo para notificaciones de tu cuenta.
        </p>
      </form>
    </AuthShell>
  );
}

/* ====================== Layout ====================== */

function AuthShell({ title, subtitle, notice, children }) {
  return (
    <div className="relative min-h-[70vh] grid place-items-center">
      <BGDecor />
      <div className="w-full max-w-md">
        <div className="card p-6 sm:p-8">
          <header className="mb-4 space-y-1">
            <h1 className="text-xl font-semibold">{title}</h1>
            {subtitle && (
              <p className="text-sm text-gray-500 dark:text-neutral-400">{subtitle}</p>
            )}
          </header>

          {notice && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-800 dark:border-rose-400/30 dark:bg-rose-900/20 dark:text-rose-200">
              {notice}
            </div>
          )}

          {children}
        </div>
      </div>
    </div>
  );
}

function BGDecor() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <div className="absolute inset-0 bg-gradient-to-b from-brand-50/60 via-transparent to-transparent dark:from-brand-900/20" />
      <div className="absolute -top-24 left-1/2 -translate-x-1/2 h-[32rem] w-[32rem] rounded-full bg-brand-500/10 blur-3xl" />
    </div>
  );
}

/* ====================== Field ====================== */

function Field({ label, name, type = "text", after, className = "", ...props }) {
  const id = useId();
  return (
    <div className={className}>
      <label className="label" htmlFor={id}>{label}</label>
      <div className="relative">
        <input id={id} name={name} type={type} className={`input ${after ? "pr-10" : ""}`} {...props} />
        {after && <span className="absolute inset-y-0 right-2 flex items-center">{after}</span>}
      </div>
    </div>
  );
}

/* ====================== Icons ====================== */

function EyeIcon({ className = "" }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
function EyeOffIcon({ className = "" }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M3 3l18 18" />
      <path d="M10.6 10.6A3 3 0 0 0 12 15a3 3 0 0 0 2.4-4.4M9.9 5.1C10.6 5 11.3 5 12 5c6.5 0 10 7 10 7a17.4 17.4 0 0 1-3.46 4.41M6.6 6.6C3.9 8.27 2 12 2 12s3.5 7 10 7c1.07 0 2.08-.16 3.02-.45" />
    </svg>
  );
}
