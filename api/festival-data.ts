import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

export default async function handler(req: Request): Promise<Response> {
    if (req.method !== 'GET') {
        return new Response(JSON.stringify({ error: 'Método no permitido' }), { status: 405 });
    }

    try {
        const url = new URL(req.url);
        const voter = url.searchParams.get('voter')?.trim().toLowerCase() || '';

        const [participants, userVoteRows] = await Promise.all([
            sql`
        SELECT 
          p.id,
          p.restaurant_name,
          p.description,
          p.price,
          p.image_url,
          p.maps_url,
          p.maps_url_2, 
          p.maps_label_1, 
          p.maps_label_2,
          p.instagram_video_url,
          COUNT(v.id)::int AS votes_count
        FROM participants p
        LEFT JOIN votes v ON v.participant_id = p.id
        WHERE p.is_active = TRUE
        GROUP BY p.id
        ORDER BY p.id ASC
      `,
            voter
                ? sql`SELECT participant_id FROM votes WHERE voter_identifier = ${voter} LIMIT 1`
                : Promise.resolve([]),
        ]);

        const votedParticipantId = userVoteRows.length > 0 ? userVoteRows[0].participant_id : null;

        return new Response(JSON.stringify({ participants, votedParticipantId }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
        });
    } catch (error) {
        console.error('Error consultando Neon:', error);
        return new Response(
            JSON.stringify({ error: 'Error conectando con la base de datos' }),
            { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
    }
}