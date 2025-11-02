// frontend/src/pages/Registro.jsx
import { useState } from "react";
import { api } from "../services/api";

export default function Registro(){
  const [form, setForm] = useState({
    nombre_completo:"", profesion:"", email:"", telefono:"", dpi:"", rol:"TECNICO",
    password:"", confirm:""
  });
  const [files, setFiles] = useState({ dpi:null, cv:null, diploma:null });
  const [msg, setMsg] = useState(null);
  const [errs, setErrs] = useState({});
  const [loading, setLoading] = useState(false);

  const onChange = e => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrs({ ...errs, [e.target.name]: null });
  };
  const onFile = e => {
    setFiles({ ...files, [e.target.name]: e.target.files[0] });
    setErrs({ ...errs, [e.target.name]: null });
  };

  const validate = () => {
    const e = {};
    if (!form.nombre_completo.trim()) e.nombre_completo = "Requerido";
    if (!form.profesion.trim()) e.profesion = "Requerido";
    if (!form.email.trim()) e.email = "Requerido";
    if (!form.telefono.trim()) e.telefono = "Requerido";
    if (!form.dpi.trim()) e.dpi = "Requerido";
    if (!form.password) e.password = "Requerido";
    if (form.password && form.password.length < 8) e.password = "Mínimo 8 caracteres";
    if (form.confirm !== form.password) e.confirm = "No coincide";
    if (!files.dpi) e.dpi_file = "Obligatorio";
    if (!files.cv) e.cv_file = "Obligatorio";
    if (form.rol === "VALUADOR" && !files.diploma) e.diploma_file = "Obligatorio para Valuador";
    setErrs(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async e => {
    e.preventDefault();
    if (loading) return;
    setMsg(null);
    if (!validate()) {
      setMsg({ type:"err", text:"Corrige los campos marcados." });
      return;
    }

    setLoading(true);
    const fd = new FormData();
    ["nombre_completo","profesion","email","telefono","dpi","rol","password"].forEach(k=>fd.append(k, form[k].trim ? form[k].trim() : form[k]));
    fd.append("dpi", files.dpi);
    fd.append("cv", files.cv);
    if(form.rol==='VALUADOR' && files.diploma) fd.append("diploma", files.diploma);

    try{
      const { data } = await api.post("/registro", fd, { headers:{ "Content-Type":"multipart/form-data" }});
      setMsg({ type:"ok", text:`Registro enviado. Estado: ${data.estado}.` });
      setForm({ nombre_completo:"", profesion:"", email:"", telefono:"", dpi:"", rol:"TECNICO", password:"", confirm:"" });
      setFiles({ dpi:null, cv:null, diploma:null });
      setErrs({});
    }catch(err){
      const r = err.response;
      if (r?.status === 409) {
        setMsg({ type:"err", text:"Ya existe un registro con este correo y rol. Si tu estado es PENDIENTE, espera la aprobación del administrador." });
      } else if (r?.status === 400) {
        setMsg({ type:"err", text:r?.data?.error || "Datos incompletos" });
      } else {
        setMsg({ type:"err", text:r?.data?.error || "Error en registro" });
      }
    }finally{
      setLoading(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      {msg && (
        <div className={{
          ok:"rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-800",
          err:"rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-800"
        }[msg.type]}>{msg.text}</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Nombre completo" name="nombre_completo" value={form.nombre_completo} onChange={onChange} err={errs.nombre_completo} />
        <Field label="Profesión" name="profesion" value={form.profesion} onChange={onChange} err={errs.profesion} />
        <Field label="Correo" type="email" name="email" value={form.email} onChange={onChange} err={errs.email} />
        <Field label="Teléfono" name="telefono" value={form.telefono} onChange={onChange} err={errs.telefono} />
        <Field label="No. DPI" name="dpi" value={form.dpi} onChange={onChange} err={errs.dpi} />
        <div>
          <label className="label">Rol</label>
          <select className="select" name="rol" value={form.rol} onChange={onChange}>
            <option value="TECNICO">Técnico de campo</option>
            <option value="VALUADOR">Valuador</option>
          </select>
        </div>
        <Field label="Contraseña" type="password" name="password" value={form.password} onChange={onChange} err={errs.password} />
        <Field label="Confirmar contraseña" type="password" name="confirm" value={form.confirm} onChange={onChange} err={errs.confirm} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <File label="DPI (PDF/JPG/PNG) *" name="dpi" onChange={onFile} err={errs.dpi_file} />
        <File label="CV (PDF/JPG/PNG) *" name="cv" onChange={onFile} err={errs.cv_file} />
        {form.rol==='VALUADOR' && <File label="Diploma de valuador (obligatorio)" name="diploma" onChange={onFile} err={errs.diploma_file} />}
      </div>

      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={loading}>
          {loading ? "Enviando..." : "Enviar registro"}
        </button>
        <span className="text-xs text-gray-500">Archivos ≤ 5MB</span>
      </div>
    </form>
  );
}

function Field({ label, err, ...props }){
  return (
    <div>
      <label className="label">{label}</label>
      <input className={`input ${err ? "ring-2 ring-rose-400 border-rose-300" : ""}`} {...props} />
      {err && <p className="mt-1 text-xs text-rose-600">{err}</p>}
    </div>
  );
}

function File({ label, err, ...props }){
  return (
    <div>
      <label className="label">{label}</label>
      <input className={`input ${err ? "ring-2 ring-rose-400 border-rose-300" : ""}`} type="file" accept="application/pdf,image/*" {...props} />
      {err && <p className="mt-1 text-xs text-rose-600">{err}</p>}
    </div>
  );
}
