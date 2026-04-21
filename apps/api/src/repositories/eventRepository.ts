import { query } from '@segment/db';
import { Event, IngestEventDTO } from '@segment/types';



export async function insertEvent(
  event: IngestEventDTO,
  tenantId: string
): Promise<Event | null> {
  const result = await query<Event>(
    `INSERT INTO events (id, tenant_id, user_id, event_type, payload, created_at)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (id) DO NOTHING
     RETURNING *`,
    [
      event.event_id,
      tenantId,
      event.user_id,
      event.event_type,
      event.payload ? JSON.stringify(event.payload) : null,
      event.created_at || new Date().toISOString(),
    ]
  );

  return result.rows[0] || null;
}



export async function getRecentEvents(
  tenantId: string,
  limit = 50
): Promise<Event[]> {
  const result = await query<Event>(
    `SELECT * FROM events
     WHERE tenant_id = $1
     ORDER BY created_at DESC
     LIMIT $2`,
    [tenantId, limit]
  );

  return result.rows;
}

export async function getLastNEventsByUser(
  userId: string,
  tenantId: string,
  limit = 50
): Promise<Event[]> {
  const result = await query<Event>(
    `SELECT * FROM events
     WHERE user_id = $1 AND tenant_id = $2
     ORDER BY created_at DESC
     LIMIT $3`,
    [userId, tenantId, limit]
  );

  return result.rows;
}


export async function countEventsByUser(
  userId: string,
  tenantId: string
): Promise<number> {
  const result = await query<{ count: string }>(
    `SELECT COUNT(*) as count FROM events
     WHERE user_id = $1 AND tenant_id = $2`,
    [userId, tenantId]
  );

  return parseInt(result.rows[0].count, 10);
}