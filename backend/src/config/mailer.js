// backend/src/config/mailer.js
import nodemailer from 'nodemailer';

const secure = String(process.env.SMTP_SECURE) === 'true';

export const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure, // true => 465 (SSL), false => 587 (STARTTLS)
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  tls: secure ? undefined : { rejectUnauthorized: true }, // STARTTLS seguro
  connectionTimeout: 15_000,
  socketTimeout: 15_000
});

export async function enviarCorreo({ to, subject, html }) {
  try {
    return await transporter.sendMail({
      from: `${process.env.FROM_NAME} <${process.env.FROM_EMAIL}>`,
      to, subject, html
    });
  } catch (err) {
    // No rompas el flujo por fallas de correo: loguea y re-lanza si quieres manejarlo arriba.
    console.error('[MAILER] Error enviando correo:', err?.code || err?.message || err);
    throw err;
  }
}
