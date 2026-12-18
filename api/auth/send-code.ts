import { neon } from '@neondatabase/serverless';
import nodemailer from 'nodemailer';
import crypto from 'node:crypto';

const sql = neon(process.env.DATABASE_URL!);

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Método no permitido' }), { status: 405 });
  }

  try {
    const { fullName, email } = (await req.json()) as {
      fullName: string;
      email: string;
    };
    const cleanEmail = email?.trim().toLowerCase();
    const cleanName = fullName?.trim();

    if (!cleanName || !cleanEmail || !cleanEmail.includes('@')) {
      return new Response(
        JSON.stringify({ error: 'Nombre y correo electrónico válidos son obligatorios.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 1. Verificar si el correo YA está registrado y verificado en Neon
    const existing = await sql`
      SELECT email, full_name, session_token
      FROM verified_voters
      WHERE email = ${cleanEmail}
      LIMIT 1
    `;

    if (existing.length > 0) {
      return new Response(
        JSON.stringify({
          alreadyVerified: true,
          user: existing[0],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Generar código de 6 dígitos
    const code = crypto.randomInt(100000, 999999).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // Expira en 10 minutos

    // Guardar en Neon
    await sql`
      INSERT INTO auth_codes (email, code, expires_at)
      VALUES (${cleanEmail}, ${code}, ${expiresAt.toISOString()})
    `;

    // Enviar correo con Nodemailer + Gmail
    await transporter.sendMail({
      from: `"Festival Gastronómico Los Patios 2026" <${process.env.GMAIL_USER}>`,
      to: cleanEmail,
      subject: `${code} es tu código de verificación — Festival Gastronómico 2026`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px;">
          <h2 style="color: #0b2c59; margin-top: 0;">¡Hola, ${cleanName}!</h2>
          <p style="color: #334155; font-size: 15px;">
            Usa este código de 6 dígitos para verificar tu correo y habilitar tu voto en el <strong>Festival Gastronómico Los Patios 2026</strong>:
          </p>
          <div style="background: #f8fafc; border-radius: 12px; padding: 16px; text-align: center; margin: 20px 0;">
            <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #0b2c59;">${code}</span>
          </div>
          <p style="color: #64748b; font-size: 13px;">
            Este código vence en 10 minutos. Si no solicitaste este correo, puedes ignorarlo.
          </p>
        </div>
      `,
    });

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('Error enviando correo con Nodemailer:', err);
    return new Response(
      JSON.stringify({ error: 'No se pudo enviar el correo de verificación.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}