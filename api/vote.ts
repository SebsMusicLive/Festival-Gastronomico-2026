import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

export default async function handler(req: Request): Promise<Response> {
    try {
        const body = await req.json();
        const { participantId, sessionToken } = body as {
            participantId: number;
            sessionToken: string;
        };

        if (!sessionToken?.trim()) {
            return new Response(
                JSON.stringify({ error: 'Debes iniciar sesión con tu código para votar.' }),
                { status: 401, headers: { 'Content-Type': 'application/json' } }
            );
        }

        const voters = await sql`
      SELECT email FROM verified_voters WHERE session_token = ${sessionToken.trim()} LIMIT 1
    `;
        if (voters.length === 0) {
            return new Response(
                JSON.stringify({ error: 'Sesión inválida o expirada. Vuelve a verificar tu correo.' }),
                { status: 401, headers: { 'Content-Type': 'application/json' } }
            );
        }

        const verifiedEmail = voters[0].email;

        if (req.method === 'POST') {
            if (!participantId) {
                return new Response(JSON.stringify({ error: 'Falta el restaurante' }), { status: 400 });
            }
            await sql`
        INSERT INTO votes (participant_id, voter_identifier)
        VALUES (${participantId}, ${verifiedEmail})
      `;
            return new Response(JSON.stringify({ success: true }), { status: 201 });
        }

        if (req.method === 'DELETE') {
            await sql`
        DELETE FROM votes
        WHERE voter_identifier = ${verifiedEmail}
      `;
            return new Response(JSON.stringify({ success: true }), { status: 200 });
        }

        return new Response(JSON.stringify({ error: 'Método no permitido' }), { status: 405 });
    } catch (err: unknown) {
        const pgError = err as { code?: string };
        if (pgError.code === '23505') {
            return new Response(
                JSON.stringify({ error: 'Ya tienes un voto registrado en el festival.' }),
                { status: 409, headers: { 'Content-Type': 'application/json' } }
            );
        }
        return new Response(JSON.stringify({ error: 'Error interno del servidor' }), { status: 500 });
    }
}