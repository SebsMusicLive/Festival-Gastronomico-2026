import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

export default async function handler(req: Request): Promise<Response> {
    try {
        if (req.method === 'GET') {
            const url = new URL(req.url);
            const participantId = url.searchParams.get('participantId');
            const rows = await sql`
        SELECT id, participant_id, author_name, voter_identifier, content, created_at
        FROM comments
        WHERE participant_id = ${participantId}
        ORDER BY created_at DESC
      `;
            return new Response(JSON.stringify({ comments: rows }), {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        if (req.method === 'POST') {
            const { participantId, sessionToken, content } = (await req.json()) as {
                participantId: number;
                sessionToken: string;
                content: string;
            };
            if (!participantId || !sessionToken?.trim() || !content?.trim()) {
                return new Response(
                    JSON.stringify({ error: 'Inicia sesión y escribe un comentario válido.' }),
                    { status: 400, headers: { 'Content-Type': 'application/json' } }
                );
            }

            const voters = await sql`
        SELECT email, full_name FROM verified_voters WHERE session_token = ${sessionToken.trim()} LIMIT 1
      `;
            if (voters.length === 0) {
                return new Response(
                    JSON.stringify({ error: 'Sesión no válida. Verifica tu correo primero.' }),
                    { status: 401, headers: { 'Content-Type': 'application/json' } }
                );
            }

            const [newComment] = await sql`
        INSERT INTO comments (participant_id, author_name, voter_identifier, content)
        VALUES (${participantId}, ${voters[0].full_name}, ${voters[0].email}, ${content.trim()})
        RETURNING id, participant_id, author_name, voter_identifier, content, created_at
      `;
            return new Response(JSON.stringify({ comment: newComment }), {
                status: 201,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        if (req.method === 'DELETE') {
            const { commentId, sessionToken } = (await req.json()) as {
                commentId: number;
                sessionToken: string;
            };
            if (!commentId || !sessionToken?.trim()) {
                return new Response(
                    JSON.stringify({ error: 'Faltan datos para eliminar el comentario.' }),
                    { status: 400, headers: { 'Content-Type': 'application/json' } }
                );
            }

            const voters = await sql`
        SELECT email FROM verified_voters WHERE session_token = ${sessionToken.trim()} LIMIT 1
      `;
            if (voters.length === 0) {
                return new Response(
                    JSON.stringify({ error: 'Sesión no válida o expirada.' }),
                    { status: 401, headers: { 'Content-Type': 'application/json' } }
                );
            }

            const deleted = await sql`
        DELETE FROM comments
        WHERE id = ${commentId} AND voter_identifier = ${voters[0].email}
        RETURNING id
      `;

            if (deleted.length === 0) {
                return new Response(
                    JSON.stringify({ error: 'No tienes permiso para eliminar este comentario.' }),
                    { status: 403, headers: { 'Content-Type': 'application/json' } }
                );
            }

            return new Response(JSON.stringify({ success: true, id: deleted[0].id }), {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        return new Response(JSON.stringify({ error: 'Método no permitido' }), { status: 405 });
    } catch (err) {
        console.error('Error en /api/comments:', err);
        return new Response(JSON.stringify({ error: 'Error procesando comentarios' }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
        });
    }
}