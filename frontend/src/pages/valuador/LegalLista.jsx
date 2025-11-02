// frontend/src/pages/valuador/LegalLista.jsx
import { useEffect, useState } from "react";
import { api } from "../../services/api";
import { Link, useNavigate } from "react-router-dom";

function tipoLabel(t) {
  if (!t) return "—";
  return t === "CERTIFICACION" ? "Certificación del Registro" : "Escritura Pública";
}

export default function LegalLista() {
  const nav = useNavigate();
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/valuador/legal");
        setRows(Array.isArray(data) ? data : []);
      } catch (e) {
        setErr(e?.response?.data?.error || e.message || "Error al cargar");
        setRows([]);
      }
    })();
  }, []);

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Módulo Legal</h1>
        <Link to="/valuador/legal/nuevo" className="btn-primary">Nuevo documento</Link>
      </div>

      {err && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-800">
          {err}
        </div>
      )}

      <div className="card p-0 overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Tipo</th>
              <th>Propietario / N° Escritura</th>
              <th>Área (m²)</th>
              <th>Dirección</th>
              <th>Col.</th>
              <th>Arch.</th>
              <th>Creado</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows === null && (
              <tr>
                <td colSpan={9} className="py-6 text-center text-gray-500">Cargando…</td>
              </tr>
            )}

            {rows?.length === 0 && rows !== null && (
              <tr>
                <td colSpan={9} className="py-6 text-center text-gray-500">Sin documentos</td>
              </tr>
            )}

            {(rows || []).map((r) => {
              const creado = r.created_at ? new Date(r.created_at) : null;
              const principal =
                r.tipo_respaldo === "ESCRITURA"
                  ? (r.no_escritura || "—")
                  : (r.propietario || "—");
              return (
                <tr key={r.id}>
                  <td className="font-mono text-xs">{r.id}</td>
                  <td>{tipoLabel(r.tipo_respaldo)}</td>
                  <td className="max-w-[260px] truncate">{principal}</td>
                  <td>{r.area_m2 ?? "—"}</td>
                  <td className="truncate max-w-[260px]">{r.direccion ?? "—"}</td>
                  <td title="Colindancias">{r.n_colindancias ?? 0}</td>
                  <td title="Archivos">{r.n_archivos ?? 0}</td>
                  <td>{creado ? creado.toLocaleString() : "—"}</td>
                  <td className="text-right">
                    <button
                      className="btn-ghost"
                      onClick={() => nav(`/valuador/legal/${r.id}`)}
                    >
                      Detalles
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
