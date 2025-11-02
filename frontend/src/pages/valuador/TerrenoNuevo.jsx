// frontend/src/pages/valuador/TerrenoNuevo.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";

/* ---------- API ---------- */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:4000",
  timeout: 8000,
});
const authHeaders = () => {
  const token =
    localStorage.getItem("token") ||
    sessionStorage.getItem("token") ||
    (JSON.parse(localStorage.getItem("user") || "{}")?.token ?? "");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

/* ---------- Helpers numéricos ---------- */
const to2 = (v) => {
  const n = Number(String(v).replace(",", "."));
  if (Number.isNaN(n)) return "";
  return (Math.round((n + Number.EPSILON) * 100) / 100).toFixed(2);
};
const toNum = (v) => {
  if (v === "" || v == null) return 0;
  const n = Number(String(v).replace(",", "."));
  return Number.isNaN(n) ? 0 : n;
};
const fmt = (v, d = 2) => (Number.isFinite(Number(v)) ? Number(v).toFixed(d) : "—");

/* ---------- Lógica de ubicación (no interior) ---------- */
const calcUbicNoInterior = (ubic, uso) => {
  if (ubic === "MEDIAL_CUADRA") return 1.0;
  if (ubic === "ESQUINA") return uso === "COMERCIAL" ? 1.2 : 1.1;
  return 1.0;
};

/* ============================================================
   Componente
============================================================ */
export default function TerrenoNuevo() {
  // NUEVO: documentos legales
  const [legalDocs, setLegalDocs] = useState([]);
  const [selectedLegalId, setSelectedLegalId] = useState("");

  const [form, setForm] = useState({
    nombre: "",                         // <- ahora se autollenará
    ubicacion_manzana: "MEDIAL_CUADRA",
    uso: "RESIDENCIAL",
    distancia_frente_via_publica: "0.00",
    fondo_lote: "0.00",
    frente_m: "8.00",
    area_m2: "0.00",
    forma: "REGULAR",
    pendiente_pct: "0.00",
    nivel_posicion: "SOBRE",
    desnivel_m: "0.00",
    documento_id: null,                 // <- NUEVO
  });

  const [lista, setLista] = useState([]);
  const [saveMsg, setSaveMsg] = useState(null);

  const [fInterior, setFInterior] = useState(null); // factor interior (tabla exacta)
  const [preview, setPreview] = useState(null);     // desglose backend
  const [prevErr, setPrevErr] = useState(null);

  const isInterior = form.ubicacion_manzana === "LOTE_INTERIOR";

  /* ---------- Cargar documentos legales (módulo anterior) ---------- */
  useEffect(() => {
    (async () => {
      try {
        // Ajusta si tu endpoint es distinto. Este es el habitual del módulo Legal.
        const { data } = await api.get("/valuador/legal", { headers: authHeaders() });
        // Se espera un array de documentos: { id, tipo, propietario, numero_escritura, area_m2, created_at, ... }
        setLegalDocs(Array.isArray(data) ? data : []);
      } catch (e) {
        setLegalDocs([]);
        console.warn("No se pudieron cargar los documentos legales:", e?.response?.data || e.message);
      }
    })();
  }, []);

  /* ---------- Helpers UI ---------- */
  const ch = (e) => {
    const { name, value } = e.target;
    setForm((s) => ({ ...s, [name]: value }));
  };
  const ch2 = (e) => {
    const { name, value } = e.target;
    setForm((s) => ({ ...s, [name]: to2(value) }));
  };

  // Al seleccionar un documento legal, autollenamos nombre/área y guardamos documento_id
  const onSelectLegal = (e) => {
    const id = e.target.value;
    setSelectedLegalId(id);
    const doc = legalDocs.find((d) => String(d.id) === String(id));
    if (!doc) {
      setForm((s) => ({ ...s, documento_id: null, nombre: "" }));
      return;
    }
    const etiqueta =
      `${(doc.tipo || "").toString().toUpperCase()} #${doc.id} — ${doc.propietario || "S/N"}`;
    setForm((s) => ({
      ...s,
      documento_id: Number(doc.id),
      nombre: etiqueta,
      // si el área actual está vacía o 0, prellenar con la del documento (si trae)
      area_m2:
        (!s.area_m2 || Number(s.area_m2) === 0) && doc.area_m2
          ? to2(doc.area_m2)
          : s.area_m2,
    }));
  };

  /* ---------- Guardar ---------- */
  const onSubmit = async (e) => {
    e.preventDefault();
    setSaveMsg(null);
    const payload = {
      ...form,
      distancia_frente_via_publica: to2(form.distancia_frente_via_publica),
      fondo_lote: to2(form.fondo_lote),
      frente_m: to2(form.frente_m),
      area_m2: to2(form.area_m2),
      pendiente_pct: to2(form.pendiente_pct),
      desnivel_m: to2(form.desnivel_m),
      documento_id: form.documento_id || null, // <- se envía si existe
    };
    try {
      const { data } = await api.post("/api/terrenos", payload, { headers: authHeaders() });
      setLista((s) => [data, ...s]);
      setSaveMsg(`Guardado #${data?.id ?? "N/D"} – ${data?.nombre ?? ""}`);
      // NO limpiamos documento elegido para que puedas seguir viendo el vínculo
    } catch (e1) {
      setSaveMsg(e1?.response?.data?.error || e1.message || "Error al guardar");
    }
  };

  /* ---------- Listado inicial ---------- */
  const cargar = async () => {
    try {
      const { data } = await api.get("/api/terrenos", { headers: authHeaders() });
      setLista(Array.isArray(data) ? data : []);
    } catch {
      setLista([]);
    }
  };
  useEffect(() => {
    cargar();
  }, []);

  /* ---------- PREVIEW: factor interior (lookup exacto con debounce) ---------- */
  const interiorAbortRef = useRef(null);
  const interiorTimerRef = useRef(null);

  useEffect(() => {
    if (!isInterior) {
      setFInterior(null);
      return;
    }
    clearTimeout(interiorTimerRef.current);
    interiorTimerRef.current = setTimeout(() => {
      const distancia = toNum(form.distancia_frente_via_publica);
      const fondo = toNum(form.fondo_lote);
      if (!Number.isFinite(distancia) || !Number.isFinite(fondo)) {
        setFInterior(null);
        return;
      }
      if (interiorAbortRef.current) interiorAbortRef.current.abort();
      interiorAbortRef.current = new AbortController();
      api
        .get("/api/factores-interior", {
          params: { distancia, fondo },
          signal: interiorAbortRef.current.signal,
          headers: authHeaders(),
        })
        .then(({ data }) => setFInterior(Number(data.factor)))
        .catch((err) => {
          if (!axios.isCancel(err)) setFInterior(null);
        });
    }, 300);
    return () => {
      clearTimeout(interiorTimerRef.current);
      if (interiorAbortRef.current) interiorAbortRef.current.abort();
    };
  }, [isInterior, form.distancia_frente_via_publica, form.fondo_lote]);

  /* ---------- PREVIEW: desglose completo (debounce) ---------- */
  const previewAbortRef = useRef(null);
  const previewTimerRef = useRef(null);

  const payloadPreview = useMemo(
    () => ({
      ...form,
      distancia_frente_via_publica: toNum(form.distancia_frente_via_publica),
      fondo_lote: toNum(form.fondo_lote),
      frente_m: toNum(form.frente_m),
      area_m2: toNum(form.area_m2),
      pendiente_pct: toNum(form.pendiente_pct),
      desnivel_m: toNum(form.desnivel_m),
    }),
    [form]
  );

  useEffect(() => {
    clearTimeout(previewTimerRef.current);
    previewTimerRef.current = setTimeout(() => {
      if (previewAbortRef.current) previewAbortRef.current.abort();
      previewAbortRef.current = new AbortController();
      setPrevErr(null);
      api
        .post("/api/preview-factores", payloadPreview, {
          signal: previewAbortRef.current.signal,
          headers: authHeaders(),
        })
        .then(({ data }) => setPreview(data))
        .catch((err) => {
          if (!axios.isCancel(err)) {
            setPreview(null);
            setPrevErr(err?.response?.data?.error || err.message);
          }
        });
    }, 350);
    return () => {
      clearTimeout(previewTimerRef.current);
      if (previewAbortRef.current) previewAbortRef.current.abort();
    };
  }, [payloadPreview]);

  const ajusteUbicacionUI = useMemo(() => {
    return isInterior ? fInterior : calcUbicNoInterior(form.ubicacion_manzana, form.uso);
  }, [isInterior, fInterior, form.ubicacion_manzana, form.uso]);

  /* ---------- UI ---------- */
  return (
    <div className="grid gap-6">
      <h2 className="text-2xl font-semibold tracking-tight">Características del Terreno</h2>

      <form onSubmit={onSubmit} className="card p-4 grid gap-4">
        {/* NUEVO: Selector de documento legal */}
        <div className="grid gap-2 md:grid-cols-2">
          <Field label="Documento legal (origen)">
            <select
              className="input"
              value={selectedLegalId}
              onChange={onSelectLegal}
            >
              <option value="">— Selecciona un documento —</option>
              {legalDocs.map((d) => (
                <option key={d.id} value={d.id}>
                  {`${(d.tipo || "").toUpperCase()} #${d.id}` +
                    (d.propietario ? ` — ${d.propietario}` : "") +
                    (d.numero_escritura ? ` — Escritura ${d.numero_escritura}` : "")}
                </option>
              ))}
            </select>
          </Field>

          {/* Campo nombre ahora sólo lectura (rellenado desde el doc) */}
          <Field label="Nombre / Código (autogenerado)">
            <input
              className="input"
              name="nombre"
              value={form.nombre}
              readOnly
              placeholder="Selecciona un documento legal…"
            />
          </Field>
        </div>

        {/* Resto del formulario */}
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Ubicación respecto manzana">
            <select
              className="input"
              name="ubicacion_manzana"
              value={form.ubicacion_manzana}
              onChange={ch}
            >
              <option value="MEDIAL_CUADRA">Medial cuadra</option>
              <option value="ESQUINA">Esquina</option>
              <option value="LOTE_INTERIOR">Lote interior</option>
            </select>
          </Field>

          <Field label="Uso (si Esquina)">
            <select
              className="input"
              name="uso"
              value={form.uso}
              onChange={ch}
              disabled={form.ubicacion_manzana !== "ESQUINA"}
            >
              <option value="RESIDENCIAL">Residencial</option>
              <option value="COMERCIAL">Comercial</option>
            </select>
          </Field>

          <Field label="Distancia frente → vía pública (m)">
            <input
              className="input"
              name="distancia_frente_via_publica"
              value={form.distancia_frente_via_publica}
              onChange={ch}
              onBlur={ch2}
              inputMode="decimal"
              required
            />
          </Field>

          <Field label="Fondo del lote (m)">
            <input
              className="input"
              name="fondo_lote"
              value={form.fondo_lote}
              onChange={ch}
              onBlur={ch2}
              inputMode="decimal"
              required
            />
          </Field>

          <Field label="Frente del predio (m)">
            <input
              className="input"
              name="frente_m"
              value={form.frente_m}
              onChange={ch}
              onBlur={ch2}
              inputMode="decimal"
              required
            />
          </Field>

          <Field label="Área (m²)">
            <input
              className="input"
              name="area_m2"
              value={form.area_m2}
              onChange={ch}
              onBlur={ch2}
              inputMode="decimal"
              required
            />
          </Field>

          <Field label="Forma / Geometría">
            <select className="input" name="forma" value={form.forma} onChange={ch}>
              <option value="REGULAR">REGULAR</option>
              <option value="IRREGULAR">IRREGULAR</option>
              <option value="MUY_IRREGULAR">MUY_IRREGULAR</option>
              <option value="TRIANGULO_DELTA">TRIÁNGULO (Δ)</option>
              <option value="TRIANGULO_NABLA">TRIÁNGULO (∇)</option>
            </select>
          </Field>

          <Field label="Pendiente (%)">
            <input
              className="input"
              name="pendiente_pct"
              value={form.pendiente_pct}
              onChange={ch}
              onBlur={ch2}
              inputMode="decimal"
              required
            />
          </Field>

          <Field label="Posición respecto a la vía pública">
            <select
              className="input"
              name="nivel_posicion"
              value={form.nivel_posicion}
              onChange={ch}
            >
              <option value="SOBRE">SOBRE nivel</option>
              <option value="BAJO">BAJO nivel</option>
            </select>
          </Field>

          <Field label="Desnivel (m)">
            <input
              className="input"
              name="desnivel_m"
              value={form.desnivel_m}
              onChange={ch}
              onBlur={ch2}
              inputMode="decimal"
              required
            />
          </Field>
        </div>

        {/* Resumen / acciones */}
        <div className="rounded-xl border p-3 grid gap-3 md:grid-cols-2 items-center">
          <div className="flex items-center gap-3">
            <span className="text-sm">Ajuste por ubicación</span>
            <code className="rounded-md bg-gray-100 px-2 py-0.5 text-sm">
              {ajusteUbicacionUI == null ? "—" : fmt(ajusteUbicacionUI, 2)}
            </code>
          </div>
        </div>

        {saveMsg && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-800">
            {saveMsg}
          </div>
        )}

        <div className="flex justify-end">
          <button className="btn-primary">Guardar</button>
        </div>
      </form>

      {/* Registros */}
      <div className="card p-4">
        <h3 className="text-lg font-semibold mb-3">Registros</h3>
        <div className="overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b">
                <Th>ID</Th>
                <Th>Nombre</Th>
                <Th>Ubicación</Th>
                <Th>Uso</Th>
                <Th className="text-right">Dist.Frente</Th>
                <Th className="text-right">Fondo</Th>
                <Th className="text-right">Frente (m)</Th>
                <Th className="text-right">Área (m²)</Th>
                <Th className="text-right">F.Ubic.</Th>
                <Th className="text-right">F.Total</Th>
              </tr>
            </thead>
            <tbody>
              {lista.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-6 text-center text-gray-500">
                    Sin registros
                  </td>
                </tr>
              ) : (
                lista.map((r) => (
                  <tr key={r.id} className="border-b last:border-b-0">
                    <Td>{r.id}</Td>
                    <Td>{r.nombre}</Td>
                    <Td>{r.ubicacion_manzana}</Td>
                    <Td>{r.uso || "—"}</Td>
                    <Td className="text-right">{fmt(r.distancia_frente_via_publica)}</Td>
                    <Td className="text-right">{fmt(r.fondo_lote)}</Td>
                    <Td className="text-right">{fmt(r.frente_m)}</Td>
                    <Td className="text-right">{fmt(r.area_m2)}</Td>
                    <Td className="text-right">{fmt(r.factor_ubicacion, 2)}</Td>
                    <Td className="text-right">{fmt(r.factor_total, 4)}</Td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ---------- Subcomponentes UI ---------- */
function Field({ label, children }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}
function Th({ children, className = "" }) {
  return <th className={`py-2 pr-3 font-semibold ${className}`}>{children}</th>;
}
function Td({ children, className = "" }) {
  return <td className={`py-2 pr-3 ${className}`}>{children}</td>;
}
