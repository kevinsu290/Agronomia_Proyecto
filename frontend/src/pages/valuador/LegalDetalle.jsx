import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { api } from "../../services/api";
import { fileUrl } from "../../utils/fileUrl";

function tipoLabel(t) {
  if (!t) return "—";
  return t === "CERTIFICACION" ? "Certificación del Registro" : "Escritura Pública";
}

export default function LegalDetalle() {
  const { id } = useParams();
  const nav = useNavigate();
  const [row, setRow] = useState(null);
  const [archivos, setArchivos] = useState([]);
  const [colindancias, setColindancias] = useState([]);
  const [err, setErr] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setErr(null);
      try {
        // 1) intentamos /full (si existe)
        let res = await api.get(`/valuador/legal/${id}/full`);
        normalize(res.data);
      } catch {
        try {
          // 2) fallback a /:id
          const res = await api.get(`/valuador/legal/${id}`);
          normalize(res.data);
        } catch (e2) {
          setErr(e2?.response?.data?.error || e2.message || "Error al cargar");
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  function normalize(data) {
    // soporta distintas formas de respuesta
    const doc = data.documento || data || {};
    setRow(doc);
    setArchivos(data.archivos || data.files || data.arch || doc.archivos || []);
    setColindancias(data.colindancias || doc.colindancias || []);
  }

  if (loading) return <div className="text-gray-500">Cargando…</div>;
  if (err) return <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-800">{err}</div>;
  if (!row) return null;

  const ladosTxt = (() => {
    const a = row.lado_a_m, b = row.lado_b_m, c = row.lado_c_m;
    if (!a && !b && !c) return "—";
    return `a: ${Number(a || 0).toFixed(2)}, b: ${Number(b || 0).toFixed(2)}, c: ${Number(c || 0).toFixed(2)}`;
  })();

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Detalle del documento legal</h1>
        <div className="flex gap-2">
          <Link className="btn-ghost" to="/valuador/legal">Volver</Link>
          <button className="btn-ghost" onClick={() => nav(-1)}>Atrás</button>
        </div>
      </div>

      <div className="card p-0 overflow-hidden">
        <div className="px-6 py-4 border-b">
          <div className="text-sm text-gray-600">Detalle #{row.id}</div>
        </div>

        <div className="p-6">
          <dl className="grid gap-5">
            <Row label="Tipo" value={tipoLabel(row.tipo_respaldo || row.tipo)} />
            <Row label="N° Escritura" value={row.no_escritura || row.numero_escritura || "—"} />
            <Row label="Propietario" value={row.propietario || row?.propiedad?.propietario || "—"} />
            <Row label="Dirección" value={row.direccion || row?.propiedad?.direccion || "—"} />
            <Row label="Área (m²)" value={row.area_m2 ?? "—"} />
            <Row label="Lados (Herón)" value={ladosTxt} />

            {/* Colindancias (si hay) */}
            {colindancias.length > 0 && (
              <>
                <dt className="text-sm font-medium text-gray-600">Colindancias</dt>
                <dd className="mt-1 grid gap-2">
                  {colindancias.map((c, i) => (
                    <div key={c.id ?? `${c.orientacion ?? "?"}-${i}`} className="text-sm">
                      <b>{c.orientacion || "?"}</b> — {c.medida_m ?? "—"} m — {c.colindante || "—"}
                    </div>
                  ))}
                </dd>
                <div className="h-px bg-gray-100 col-span-full" />
              </>
            )}

            {/* Archivos: TODOS (legal y respaldo). Enlace absoluto al backend */}
            <dt className="text-sm font-medium text-gray-600">Archivos</dt>
            <dd className="mt-1">
              {archivos.length === 0 ? (
                <span className="text-gray-500">—</span>
              ) : (
                <ul className="grid gap-2">
                  {archivos.map((a, i) => {
                    const key = a.id ?? `${a.filename ?? a.name ?? "file"}-${i}`;
                    const href = fileUrl(a.ruta || a.path || a.url || a.href || "");
                    return (
                      <li key={key} className="flex items-center gap-3">
                        <span className="inline-flex items-center rounded-full border px-2 py-0.5 text-xs">
                          {a.clase || "archivo"}
                        </span>
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link"
                        >
                          {a.filename || a.name || "ver archivo"}
                        </a>
                        <span className="text-xs text-gray-500">
                          {(a.mimetype || a.mime) ?? ""}{a.size_bytes ? ` (${a.size_bytes} bytes)` : ""}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </dd>
          </dl>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <>
      <dt className="text-sm font-medium text-gray-600">{label}</dt>
      <dd className="text-sm">{value}</dd>
      <div className="h-px bg-gray-100 col-span-full" />
    </>
  );
}
