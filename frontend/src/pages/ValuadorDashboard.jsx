// frontend/src/pages/ValuadorDashboard.jsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";   // ⬅️ importa Link
import { api } from "../services/api";

export default function ValuadorDashboard() {
  const [stats, setStats] = useState({ pendientes: 0, enProceso: 0, finalizados: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        // const { data } = await api.get("/valuador/resumen");
        // setStats(data);
        setStats({ pendientes: 3, enProceso: 5, finalizados: 12 }); // mock
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="grid gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight">Panel del Valuador</h1>
        <p className="text-sm text-gray-500 dark:text-neutral-400">
          Vista general y accesos rápidos a tus actividades.
        </p>
      </header>

      {/* Tarjetas de estado */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard title="Pendientes" value={stats.pendientes} loading={loading} />
        <StatCard title="En proceso" value={stats.enProceso} loading={loading} />
        <StatCard title="Finalizados" value={stats.finalizados} loading={loading} />
      </section>

      {/* Accesos rápidos */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <QuickLink
          title="Módulo Legal"
          desc="Certificaciones y escrituras."
          to="/valuador/legal"
        />
        <QuickButton
          title="Nueva valuación"
          desc="Crea una solicitud de valuación."
          onClick={() => alert("Próximamente: módulo Nueva valuación")}
        />
        <QuickButton
          title="Reportes"
          desc="Descarga y consulta reportes."
          onClick={() => alert("Próximamente: módulo Reportes")}
        />
      </section>

      {/* Últimas actividades (placeholder) */}
      <section className="card p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold">Últimas actividades</h2>
          <button className="btn-ghost" onClick={() => alert("Próximamente: ver todo")}>
            Ver todo
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Folio</th>
                <th>Propiedad</th>
                <th>Estado</th>
                <th>Actualizado</th>
              </tr>
            </thead>
            <tbody>
              {[1, 2, 3].map((i) => (
                <tr key={i}>
                  <td className="font-mono text-xs">VAL-{1000 + i}</td>
                  <td>Zona {i}, Guatemala</td>
                  <td>
                    <span className="badge ring-1 ring-amber-200 bg-amber-50 text-amber-700">
                      En proceso
                    </span>
                  </td>
                  <td>hoy</td>
                </tr>
              ))}
              {loading && (
                <tr>
                  <td colSpan="4" className="py-6 text-center text-gray-500">
                    Cargando…
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function StatCard({ title, value, loading }) {
  return (
    <div className="card p-4">
      <div className="text-xs text-gray-500 dark:text-neutral-400">{title}</div>
      <div className="mt-1 text-2xl font-semibold tracking-tight">{loading ? "—" : value}</div>
    </div>
  );
}

/* Tarjeta que navega con Link */
function QuickLink({ title, desc, to }) {
  return (
    <div className="card p-4 flex flex-col gap-2">
      <div className="text-sm font-medium">{title}</div>
      <div className="text-xs text-gray-500 dark:text-neutral-400">{desc}</div>
      <div className="mt-2">
        <Link to={to} className="btn-primary">Ir ahora</Link>
      </div>
    </div>
  );
}

/* Tarjeta con botón (placeholder) */
function QuickButton({ title, desc, onClick }) {
  return (
    <div className="card p-4 flex flex-col gap-2">
      <div className="text-sm font-medium">{title}</div>
      <div className="text-xs text-gray-500 dark:text-neutral-400">{desc}</div>
      <div className="mt-2">
        <button className="btn-primary" onClick={onClick}>Ir ahora</button>
      </div>
    </div>
  );
}
