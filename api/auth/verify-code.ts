import { neon } from '@neondatabase/serverless';
import crypto from 'node:crypto';

const sql = neon(process.env.DATABASE_URL!);

export default async function handler(req: Request): Promise<Response> {
    if (req.method !== 'POST') {
        return new Response(JSON.stringify({ error: 'Método no permitido' }), { status: 405 });
    }

    try {
        const { email, fullName, code } = (await req.json()) as {
            email: string;
            fullName: string;
            code: string;
        };
        const cleanEmail = email?.trim().toLowerCase();
        const cleanCode = code?.trim();

        if (!cleanEmail || !cleanCode || !fullName?.trim()) {
            return new Response(JSON.stringify({ error: 'Faltan datos de verificación.' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        // Buscar código válido y no expirado
        const validCodes = await sql`
      SELECT id FROM auth_codes
      WHERE email = ${cleanEmail}
        AND code = ${cleanCode}
        AND used = FALSE
        AND expires_at > NOW()
      ORDER BY created_at DESC
      LIMIT 1
    `;

        if (validCodes.length === 0) {
            return new Response(
                JSON.stringify({ error: 'Código inválido o vencido. Solicita uno nuevo.' }),
                { status: 401, headers: { 'Content-Type': 'application/json' } }
            );
        }

        // Marcar código como usado
        await sql`UPDATE auth_codes SET used = TRUE WHERE id = ${validCodes[0].id}`;

        // Generar token de sesión seguro
        const sessionToken = crypto.randomBytes(32).toString('hex');

        // Crear o actualizar el votante verificado en Neon
        const [voter] = await sql`
      INSERT INTO verified_voters (email, full_name, session_token)
      VALUES (${cleanEmail}, ${fullName.trim()}, ${sessionToken})
      ON CONFLICT (email) DO UPDATE
        SET full_name = EXCLUDED.full_name,
            session_token = EXCLUDED.session_token
      RETURNING email, full_name, session_token
    `;

        return new Response(JSON.stringify({ success: true, user: voter }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
        });
    } catch (error) {
        console.error('Error verificando OTP:', error);
        return new Response(JSON.stringify({ error: 'Error interno al verificar.' }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
        });
    }
}