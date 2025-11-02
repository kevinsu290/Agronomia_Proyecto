// frontend/src/pages/valuador/LegalNuevo.jsx
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../services/api";

export default function LegalNuevo() {
  const nav = useNavigate();

  // ===== Estado UI =====
  const [f, setF] = useState({
    abogado_nombre: "", abogado_dpi: "", abogado_colegiado: "",
    abogado_nit: "", abogado_correo: "", abogado_telefono: "",
    abogado_direccion: "",
    valuador_nombre: "", valuador_registro: "", valuador_dpi: "", valuador_direccion: "",
    propiedad_propietario: "", propiedad_finca: "", propiedad_direccion: "", propiedad_area_m2: "",
    t1_a: "", t1_b: "", t1_c: "",
    t2_a: "", t2_b: "", t2_c: "",
  });

  const [mostrarHeron, setMostrarHeron] = useState(false);
  const [colindancias, setColindancias] = useState([
    { orientacion: "N", medida: "0", colindante: "" },
    { orientacion: "S", medida: "0", colindante: "" },
    { orientacion: "P", medida: "0", colindante: "" },
  ]);

  const [legalTipo, setLegalTipo] = useState("CERTIFICACION");
  const [fechaCert, setFechaCert] = useState("");
  const [noEscritura, setNoEscritura] = useState("");
  const [abogadoFracciona, setAbogadoFracciona] = useState(""); // UI
  const [legalFile, setLegalFile] = useState(null);
  const [respaldoFile, setRespaldoFile] = useState(null);

  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState(null);

  const onChange = (e) => setF({ ...f, [e.target.name]: e.target.value });

  const btnTab = (active) =>
    `px-4 py-2 rounded-full border text-sm transition ${
      active ? "border-blue-300 bg-blue-50 text-blue-700" : "border-gray-300 hover:bg-gray-50"
    }`;
  const chip = (isActive) =>
    `h-9 w-9 rounded-full border text-sm flex items-center justify-center ${
      isActive ? "border-blue-300 bg-blue-50 text-blue-700" : "border-gray-300"
    }`;
  const chipSmall = (isActive) =>
    `px-3 h-9 rounded-full border text-sm flex items-center justify-center ${
      isActive ? "border-blue-300 bg-blue-50 text-blue-700" : "border-gray-300"
    }`;

  const setOrientacion = (idx, val) =>
    setColindancias((prev) => prev.map((c, i) => (i === idx ? { ...c, orientacion: val } : c)));
  const setCampoCol = (idx, campo, val) =>
    setColindancias((prev) => prev.map((c, i) => (i === idx ? { ...c, [campo]: val } : c)));
  const agregarLado = () =>
    setColindancias((prev) => [...prev, { orientacion: "N", medida: "0", colindante: "" }]);
  const quitarLado = (idx) => setColindancias((prev) => prev.filter((_, i) => i !== idx));

  /* ---------- Cálculo de área (Herón) ---------- */
  const heron = (a, b, c) => {
    const A = Number(a) || 0, B = Number(b) || 0, C = Number(c) || 0;
    if (A <= 0 || B <= 0 || C <= 0) return 0;
    if (A + B <= C || A + C <= B || B + C <= A) return 0; // no es triángulo
    const s = (A + B + C) / 2;
    const area = Math.sqrt(s * (s - A) * (s - B) * (s - C));
    return Number.isFinite(area) ? area : 0;
  };

  // Suma de áreas de dos triángulos si están completos (en vivo)
  const areaCalculada = useMemo(() => {
    const a1 = heron(f.t1_a, f.t1_b, f.t1_c);
    const a2 = heron(f.t2_a, f.t2_b, f.t2_c);
    const total = a1 + a2;
    return total > 0 ? Number(total.toFixed(2)) : null;
  }, [f.t1_a, f.t1_b, f.t1_c, f.t2_a, f.t2_b, f.t2_c]);

  // Valor que se mostrará en el input: calculada si existe; si no, lo manual
  const areaDisplay = areaCalculada ?? f.propiedad_area_m2;

  // ===== Envío al backend =====
  const onSubmit = async (e) => {
    e.preventDefault();
    setMsg(null);
    setLoading(true);

    try {
      const fd = new FormData();

      // MUY IMPORTANTE — el backend valida este campo:
      fd.append("tipo", (legalTipo || "").toUpperCase()); // CERTIFICACION | ESCRITURA

      // Opcionales según el tipo
      if (legalTipo === "CERTIFICACION" && fechaCert) {
        fd.append("fecha_cert", fechaCert);
      }
      if (legalTipo === "ESCRITURA" && noEscritura) {
        fd.append("numero_escritura", noEscritura);
      }

      // Propiedad básica
      if (f.propiedad_propietario) fd.append("propietario", f.propiedad_propietario);
      if (f.propiedad_direccion) fd.append("direccion", f.propiedad_direccion);

      // Área: usa cálculo si existe; si no, lo manual
      const areaFinal = areaCalculada ?? f.propiedad_area_m2;
      if (areaFinal) fd.append("area_m2", areaFinal);

      // Lados (por auditoría/back-end)
      fd.append("lado_a_m", f.t1_a || "");
      fd.append("lado_b_m", f.t1_b || "");
      fd.append("lado_c_m", f.t1_c || "");

      // Archivos
      if (legalFile) fd.append("file", legalFile);
      if (respaldoFile) fd.append("respaldo", respaldoFile);

      // Token (por si tu interceptor no lo añade en multipart)
      const token =
        localStorage.getItem("token") ||
        sessionStorage.getItem("token") ||
        (JSON.parse(localStorage.getItem("user") || "{}")?.token ?? "");

      const { data } = await api.post("/valuador/legal", fd, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          // No forzamos Content-Type: axios pone el boundary correcto
        },
      });

      setMsg(`Guardado con éxito. ID: ${data?.id ?? "N/D"}`);
      // setTimeout(() => nav("/valuador/legal"), 900);
    } catch (err) {
      console.error("[POST /valuador/legal] error:", err?.response?.data || err);
      const m =
        err?.response?.data?.error ||
        err?.message ||
        "Ocurrió un error guardando la información.";
      setMsg(m);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-6">
      {msg && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-800">
          {msg}
        </div>
      )}

      <form onSubmit={onSubmit} className="grid gap-6">
        {/* ===== Datos del abogado (UI) ===== */}
        <div className="card p-4 grid gap-4">
          <h2 className="text-base font-semibold">Datos del abogado</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="label">Nombre</label>
              <input className="input" name="abogado_nombre" value={f.abogado_nombre} onChange={onChange} />
            </div>
            <div>
              <label className="label">DPI</label>
              <input className="input" name="abogado_dpi" value={f.abogado_dpi} onChange={onChange} inputMode="numeric" />
            </div>
            <div>
              <label className="label">Colegiado</label>
              <input className="input" name="abogado_colegiado" value={f.abogado_colegiado} onChange={onChange} />
            </div>
            <div>
              <label className="label">NIT</label>
              <input className="input" name="abogado_nit" value={f.abogado_nit} onChange={onChange} />
            </div>
            <div>
              <label className="label">Correo</label>
              <input className="input" type="email" name="abogado_correo" value={f.abogado_correo} onChange={onChange} />
            </div>
            <div>
              <label className="label">Teléfono</label>
              <input className="input" name="abogado_telefono" value={f.abogado_telefono} onChange={onChange} inputMode="tel" />
            </div>
            <div className="md:col-span-2">
              <label className="label">Dirección</label>
              <input className="input" name="abogado_direccion" value={f.abogado_direccion} onChange={onChange} />
            </div>
          </div>
        </div>

        {/* ===== Datos del valuador (UI) ===== */}
        <div className="card p-4 grid gap-4">
          <h2 className="text-base font-semibold">Datos del valuador</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="label">Nombre</label>
              <input className="input" name="valuador_nombre" value={f.valuador_nombre} onChange={onChange} />
            </div>
            <div>
              <label className="label">Registro</label>
              <input className="input" name="valuador_registro" value={f.valuador_registro} onChange={onChange} />
            </div>
            <div>
              <label className="label">DPI</label>
              <input className="input" name="valuador_dpi" value={f.valuador_dpi} onChange={onChange} inputMode="numeric" />
            </div>
            <div>
              <label className="label">Dirección</label>
              <input className="input" name="valuador_direccion" value={f.valuador_direccion} onChange={onChange} />
            </div>
          </div>
        </div>

        {/* ===== Datos de la propiedad ===== */}
        <div className="card p-4 grid gap-4">
          <h2 className="text-base font-semibold">Datos de la propiedad</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="label">Propietario</label>
              <input className="input" name="propiedad_propietario" value={f.propiedad_propietario} onChange={onChange} />
            </div>
            <div>
              <label className="label">Finca</label>
              <input className="input" name="propiedad_finca" value={f.propiedad_finca} onChange={onChange} />
            </div>
            <div className="md:col-span-2">
              <label className="label">Dirección</label>
              <input className="input" name="propiedad_direccion" value={f.propiedad_direccion} onChange={onChange} />
            </div>
            <div className="md:col-span-2">
              <label className="label">Área (m²)</label>
              <input
                className="input"
                name="propiedad_area_m2"
                value={areaDisplay}
                onChange={(e) => {
                  // Solo permitir escribir si NO hay cálculo por lados
                  if (areaCalculada === null) {
                    setF({ ...f, propiedad_area_m2: e.target.value });
                  }
                }}
                placeholder="ej. 350.25"
                inputMode="decimal"
                readOnly={areaCalculada !== null}
              />
              <div className="text-xs text-gray-600 mt-1">
                Si no se indica área y hay 3 lados, se calculará con fórmula de Herón.
                {areaCalculada !== null && (
                  <span className="ml-2 italic">(calculada automáticamente)</span>
                )}
              </div>
              <button
                type="button"
                className="btn-ghost mt-3"
                onClick={() => setMostrarHeron((s) => !s)}
              >
                {mostrarHeron ? "Ingresar área manualmente" : "No conozco el área"}
              </button>
            </div>
          </div>

          {mostrarHeron && (
            <div className="grid gap-4 md:grid-cols-2 mt-2">
              <div>
                <label className="label">Triángulo 1 - Lado a</label>
                <input className="input" name="t1_a" value={f.t1_a} onChange={onChange} inputMode="decimal" />
              </div>
              <div>
                <label className="label">Triángulo 1 - Lado b</label>
                <input className="input" name="t1_b" value={f.t1_b} onChange={onChange} inputMode="decimal" />
              </div>
              <div className="md:col-span-2">
                <label className="label">Triángulo 1 - Lado c</label>
                <input className="input" name="t1_c" value={f.t1_c} onChange={onChange} inputMode="decimal" />
              </div>

              <div>
                <label className="label">Triángulo 2 - Lado a</label>
                <input className="input" name="t2_a" value={f.t2_a} onChange={onChange} inputMode="decimal" />
              </div>
              <div>
                <label className="label">Triángulo 2 - Lado b</label>
                <input className="input" name="t2_b" value={f.t2_b} onChange={onChange} inputMode="decimal" />
              </div>
              <div className="md:col-span-2">
                <label className="label">Triángulo 2 - Lado c</label>
                <input className="input" name="t2_c" value={f.t2_c} onChange={onChange} inputMode="decimal" />
              </div>
            </div>
          )}
        </div>

        {/* ===== Colindancias (solo UI por ahora) ===== */}
        <div className="card p-4 grid gap-4">
          <h2 className="text-base font-semibold">Colindancias</h2>
          {colindancias.map((c, idx) => (
            <div key={idx} className="grid gap-3">
              <div className="text-sm font-medium">Orientación</div>
              <div className="flex items-center gap-2 flex-wrap">
                {["N", "S", "O", "P", "NO"].map((o) => (
                  <button key={o} type="button" className={chip(c.orientacion === o)} onClick={() => setOrientacion(idx, o)}>{o}</button>
                ))}
                {["NP", "SO", "SP"].map((o) => (
                  <button key={o} type="button" className={chipSmall(c.orientacion === o)} onClick={() => setOrientacion(idx, o)}>{o}</button>
                ))}
              </div>

              <div className="grid gap-3 md:grid-cols-3 items-center">
                <div>
                  <label className="label">Medida (m)</label>
                  <input className="input" value={c.medida} onChange={(e) => setCampoCol(idx, "medida", e.target.value)} inputMode="decimal" />
                </div>
                <div className="md:col-span-2">
                  <label className="label">Colindante</label>
                  <input className="input" value={c.colindante} onChange={(e) => setCampoCol(idx, "colindante", e.target.value)} />
                </div>
              </div>

              <div className="flex justify-end">
                <button type="button" className="btn-ghost" onClick={() => quitarLado(idx)}>Quitar</button>
              </div>

              {idx < colindancias.length - 1 && <div className="h-px bg-gray-200" />}
            </div>
          ))}

          <div>
            <button type="button" className="btn-ghost" onClick={agregarLado}>Agregar lado</button>
          </div>
        </div>

        {/* ===== Módulo legal y respaldo ===== */}
        <div className="card p-4 grid gap-4">
          <h2 className="text-base font-semibold">Módulo legal y respaldo</h2>

          <div className="flex gap-3">
            <button type="button" className={btnTab(legalTipo === "CERTIFICACION")} onClick={() => setLegalTipo("CERTIFICACION")}>
              Certificación del Registro
            </button>
            <button type="button" className={btnTab(legalTipo === "ESCRITURA")} onClick={() => setLegalTipo("ESCRITURA")}>
              Escritura Pública
            </button>
          </div>

          {legalTipo === "CERTIFICACION" ? (
            <div className="grid gap-4">
              <div>
                <label className="label">Fecha de la certificación</label>
                <input className="input" type="date" value={fechaCert} onChange={(e) => setFechaCert(e.target.value)} placeholder="dd/mm/aaaa" />
              </div>

              <div className="grid gap-2">
                <div className="text-sm text-gray-700">
                  Subir documento de respaldo <span className="text-gray-500">(PDF/JPG/PNG)</span>
                </div>
                <div className="flex items-center gap-3">
                  <label className="btn-ghost cursor-pointer">
                    <input type="file" accept="application/pdf,image/*" className="hidden" onChange={(e) => setLegalFile(e.target.files?.[0] || null)} />
                    Seleccionar archivo
                  </label>
                  <span className="text-sm text-gray-600">{legalFile ? legalFile.name : "Ningún archivo seleccionado"}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="label">No. de escritura</label>
                <input className="input" value={noEscritura} onChange={(e) => setNoEscritura(e.target.value)} />
              </div>
              <div>
                <label className="label">Abogado que fracciona</label>
                <input className="input" value={abogadoFracciona} onChange={(e) => setAbogadoFracciona(e.target.value)} />
              </div>

              <div className="md:col-span-2 grid gap-2">
                <div className="text-sm text-gray-700">
                  Subir documento de respaldo <span className="text-gray-500">(PDF/JPG/PNG)</span>
                </div>
                <div className="flex items-center gap-3">
                  <label className="btn-ghost cursor-pointer">
                    <input type="file" accept="application/pdf,image/*" className="hidden" onChange={(e) => setLegalFile(e.target.files?.[0] || null)} />
                    Seleccionar archivo
                  </label>
                  <span className="text-sm text-gray-600">{legalFile ? legalFile.name : "Ningún archivo seleccionado"}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ===== Documento de respaldo (general) ===== */}
        <div className="card p-4 grid gap-4">
          <h2 className="text-base font-semibold">Documento de respaldo</h2>
          <div className="grid gap-2">
            <div className="text-sm text-gray-700">Adjuntar archivo</div>
            <div className="flex items-center gap-3">
              <label className="btn-ghost cursor-pointer">
                <input type="file" accept="application/pdf,image/*" className="hidden" onChange={(e) => setRespaldoFile(e.target.files?.[0] || null)} />
                Seleccionar archivo
              </label>
              <span className="text-sm text-gray-600">{respaldoFile ? respaldoFile.name : "Ningún archivo seleccionado"}</span>
            </div>
          </div>
        </div>

        {/* Acciones */}
        <div className="flex gap-3">
          <button className="btn-primary" disabled={loading}>{loading ? "Guardando..." : "Guardar"}</button>
          <button type="button" className="btn-ghost" onClick={() => nav(-1)}>Cancelar</button>
        </div>
      </form>
    </div>
  );
}
