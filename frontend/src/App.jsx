// frontend/src/App.jsx
import { Routes, Route, NavLink, Navigate, useNavigate } from "react-router-dom";
import Registro from "./pages/Registro.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import ValuadorDashboard from "./pages/ValuadorDashboard.jsx";
import LegalLista from "./pages/valuador/LegalLista.jsx";
import LegalNuevo from "./pages/valuador/LegalNuevo.jsx";
import LegalDetalle from "./pages/valuador/LegalDetalle.jsx";
import TerrenoNuevo from "./pages/valuador/TerrenoNuevo.jsx"; // ⬅️ NUEVO
import Login from "./pages/Login.jsx";
import Logout from "./pages/Logout.jsx";
import ThemeToggle from "./components/ThemeToggle.jsx";
import { RequireAuth, RequireRole, RequireAnon } from "./components/Guards.jsx";
import { getUser } from "./services/auth";

export default function App(){
  const u = getUser();
  const nav = useNavigate();

  return (
    <div className="min-h-full">
      <header className="topbar sticky top-0 z-40">
        <div className="container flex h-14 items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-xl bg-brand-600 shadow-sm ring-1 ring-brand-600/30"></div>
            <span className="text-sm font-semibold tracking-tight">Módulo de Creación</span>
          </div>
          <nav className="flex items-center gap-1">
            {!u && <Tab to="/registro">Registro</Tab>}

            {/* Valuador */}
            {u?.rol === "VALUADOR" && <Tab to="/valuador">Valuador</Tab>}
            {u?.rol === "VALUADOR" && <Tab to="/valuador/legal">Legal</Tab>}
            {u?.rol === "VALUADOR" && <Tab to="/valuador/terreno/nuevo">Nuevo Terreno</Tab>}{/* ⬅️ NUEVO */}

            {/* No admin / no valuador (ej. técnico) */}
            {u && u.rol !== "ADMIN" && u.rol !== "VALUADOR" && (
              <Tab to="/mis-solicitudes">Mis solicitudes</Tab>
            )}

            {/* Admin */}
            {u?.rol === "ADMIN" && <Tab to="/admin">Admin</Tab>}

            {!u ? (
              <Tab to="/login">Login</Tab>
            ) : (
              <button className="btn-ghost" onClick={() => nav("/logout")}>Cerrar sesión</button>
            )}
            <ThemeToggle />
          </nav>
        </div>
      </header>

      <main className="container py-8">
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />

          {/* Público */}
          <Route
            path="/login"
            element={<RequireAnon><PageShell title="Iniciar sesión"><Login /></PageShell></RequireAnon>}
          />
          <Route
            path="/registro"
            element={<RequireAnon><PageShell title="Registro de usuario (revisión administrativa)"><Registro /></PageShell></RequireAnon>}
          />

          <Route path="/logout" element={<Logout />} />

          {/* VALUADOR */}
          <Route
            path="/valuador"
            element={<RequireRole role="VALUADOR"><PageShell title="Panel del Valuador"><ValuadorDashboard /></PageShell></RequireRole>}
          />
          <Route
            path="/valuador/legal"
            element={<RequireRole role="VALUADOR"><PageShell title="Módulo Legal"><LegalLista /></PageShell></RequireRole>}
          />
          <Route
            path="/valuador/legal/nuevo"
            element={<RequireRole role="VALUADOR"><PageShell title="Nuevo documento legal"><LegalNuevo /></PageShell></RequireRole>}
          />
          <Route
            path="/valuador/legal/:id"
            element={
              <RequireRole role="VALUADOR">
                <PageShell title="Detalle del documento legal">
                  <LegalDetalle />
                </PageShell>
              </RequireRole>
            }
          />
          <Route
            path="/valuador/terreno/nuevo"
            element={
              <RequireRole role="VALUADOR">
                <PageShell title="Nuevo Terreno">
                  <TerrenoNuevo />
                </PageShell>
              </RequireRole>
            }
          />{/* ⬅️ NUEVO */}

          {/* Otros */}
          <Route
            path="/admin"
            element={<RequireRole role="ADMIN"><PageShell title="Solicitudes y documentos"><AdminDashboard /></PageShell></RequireRole>}
          />

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function Tab({ to, children }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `btn-ghost ${isActive ? "bg-gray-100 text-gray-900 dark:bg-neutral-800 dark:text-neutral-100" : "text-gray-600 dark:text-neutral-300"}`
      }
    >
      {children}
    </NavLink>
  );
}

function PageShell({ title, children }) {
  return (
    <div className="grid gap-6">
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      <div className="card p-6">{children}</div>
    </div>
  );
}
