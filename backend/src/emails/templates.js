// backend/src/emails/templates.js (PLANTILLAS BÁSICAS)
export const plantillas = {
  recibido: ({ nombre }) => `
    <h2>Hola ${nombre}</h2>
    <p>Hemos recibido tu registro y está en proceso de revisión.</p>
    <p>Te avisaremos por este medio cuando sea aprobado o rechazado.</p>
  `,
  aprobada: ({ nombre }) => `
    <h2>¡Hola ${nombre}!</h2>
    <p>Tu cuenta ha sido <b>aprobada</b>. Ya puedes iniciar sesión en la plataforma.</p>
  `,
  rechazada: ({ nombre, motivo }) => `
    <h2>Hola ${nombre}</h2>
    <p>Lamentamos informarte que tu registro fue <b>rechazado</b>.</p>
    <p>Motivo: ${motivo||'No especificado'}</p>
  `
};
