import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

// Cierre automático: 23 de diciembre de 2026 a las 11:59:59 p. m. (hora Colombia GMT-5)
const VOTING_CLOSE_AT = new Date('2026-12-23T23:59:59-05:00').getTime();

const JSON_HEADERS = { 'Content-Type': 'application/json' };

function jsonResponse(payload: Record<string, unknown>, status: number): Response {
    return new Response(JSON.stringify(payload), {
        status,
        headers: JSON_HEADERS,
    });
}

function isVotingClosed(): boolean {
    return Date.now() >= VOTING_CLOSE_AT;
}

export default async function handler(req: Request): Promise<Response> {
    if (req.method !== 'POST' && req.method !== 'DELETE') {
        return jsonResponse({ error: 'Método no permitido' }, 405);
    }

    // Se valida antes de leer el body o consultar Neon para ahorrar cómputo tras el cierre
    if (isVotingClosed()) {
        return jsonResponse(
            { error: 'Las votaciones se cerraron el 23 de diciembre de 2026 a las 11:59:59 p. m.' },
            403
        );
    }

    try {
        const body = await req.json();
        const { participantId, sessionToken } = body as {
            participantId?: number;
            sessionToken?: string;
        };

        if (!sessionToken?.trim()) {
            return jsonResponse(
                { error: 'Debes iniciar sesión con tu código para votar.' },
                401
            );
        }

        const voters = await sql`
      SELECT email FROM verified_voters WHERE session_token = ${sessionToken.trim()} LIMIT 1
    `;
        if (voters.length === 0) {
            return jsonResponse(
                { error: 'Sesión inválida o expirada. Vuelve a verificar tu correo.' },
                401
            );
        }

        const verifiedEmail = voters[0].email;

        if (req.method === 'POST') {
            if (!participantId) {
                return jsonResponse({ error: 'Falta el restaurante' }, 400);
            }
            await sql`
        INSERT INTO votes (participant_id, voter_identifier)
        VALUES (${participantId}, ${verifiedEmail})
      `;
            return jsonResponse({ success: true }, 201);
        }

        // DELETE
        await sql`
      DELETE FROM votes
      WHERE voter_identifier = ${verifiedEmail}
    `;
        return jsonResponse({ success: true }, 200);
    } catch (err: unknown) {
        const pgError = err as { code?: string };
        if (pgError.code === '23505') {
            return jsonResponse(
                { error: 'Ya tienes un voto registrado en el festival.' },
                409
            );
        }
        return jsonResponse({ error: 'Error interno del servidor' }, 500);
    }
}