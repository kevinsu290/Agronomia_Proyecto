// src/pages/AdminDashboard.jsx
import { useEffect, useState } from "react";
import { api } from "../services/api";
import StatusBadge from "../components/StatusBadge";

export default function AdminDashboard(){
  const [rows, setRows] = useState([]);
  const [docs, setDocs] = useState([]);
  const [sel, setSel] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const cargar = async () => {
    const { data } = await api.get("/admin/solicitudes");
    setRows(data);
  };
  useEffect(()=>{ cargar(); },[]);

  const verDocs = async (id) => {
    setSel(id);
    const { data } = await api.get(`/admin/solicitudes/${id}/documentos`);
    setDocs(data);
  };

  const aprobar = async(id) => {
    if (!confirm("¿Aprobar esta solicitud?")) return;
    setBusyId(id);
    try {
      await api.post(`/admin/solicitudes/${id}/aprobar`);
      await cargar();
    } catch (e) {
      alert(e.response?.data?.error || "No se pudo aprobar");
    } finally {
      setBusyId(null);
    }
  };

  const rechazar = async(id) => {
    const motivo = prompt("Motivo del rechazo:");
    if (motivo === null) return;
    setBusyId(id);
    try {
      await api.post(`/admin/solicitudes/${id}/rechazar`, { motivo });
      await cargar();
    } catch (e) {
      alert(e.response?.data?.error || "No se pudo rechazar");
    } finally {
      setBusyId(null);
    }
  };

  const canApprove = (estado) => estado === "PENDIENTE";
  const canReject  = (estado) => estado === "PENDIENTE";

  return (
    <div className="grid gap-6">
      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr><th>ID</th><th>Nombre</th><th>Email</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.id}>
                <td className="font-mono text-xs">{r.id}</td>
                <td>{r.nombre_completo}</td>
                <td>{r.email}</td>
                <td><span className="badge bg-gray-100 text-gray-700 ring-1 ring-gray-200">{r.rol}</span></td>
                <td><StatusBadge estado={r.estado} /></td>
                <td className="flex flex-wrap gap-2">
                  <button className="btn-ghost" onClick={()=>verDocs(r.id)}>Ver docs</button>
                  <button
                    className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                    onClick={()=>aprobar(r.id)}
                    disabled={!canApprove(r.estado) || busyId === r.id}
                    title={r.estado !== "PENDIENTE" ? "Solo se puede aprobar si está PENDIENTE" : ""}
                  >
                    {busyId === r.id ? "Procesando..." : "Aprobar"}
                  </button>
                  <button
                    className="btn-ghost disabled:opacity-50 disabled:cursor-not-allowed"
                    onClick={()=>rechazar(r.id)}
                    disabled={!canReject(r.estado) || busyId === r.id}
                    title={r.estado !== "PENDIENTE" ? "Solo se puede rechazar si está PENDIENTE" : ""}
                  >
                    {busyId === r.id ? "Procesando..." : "Rechazar"}
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan="6" className="text-center text-gray-500 py-6">Sin solicitudes</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {sel && (
        <div className="card p-4">
          <h3 className="text-sm font-semibold mb-3">Documentos de <span className="font-mono">{sel}</span></h3>
          <ul className="grid gap-2">
            {docs.map(d => (
              <li key={d.id} className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 p-3">
                <div className="text-sm">
                  <div className="font-medium">{d.tipo}</div>
                  <div className="text-gray-500 text-xs">{d.filename} · {d.mime} · {(d.size_bytes/1024).toFixed(0)} KB</div>
                </div>
                <a className="btn" href={`${import.meta.env.VITE_API_URL.replace("/api","")}/${d.ruta}`} target="_blank">Ver archivo</a>
              </li>
            ))}
            {docs.length === 0 && <li className="text-sm text-gray-500">Sin documentos</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
