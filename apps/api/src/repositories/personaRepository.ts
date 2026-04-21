import { query } from '@segment/db';
import { Persona, PersonaResponse } from '@segment/types';



export async function getPersonaByUser(
  userId: string,
  tenantId: string
): Promise<Persona | null> {
  const result = await query<Persona>(
    `SELECT * FROM personas
     WHERE user_id = $1 AND tenant_id = $2
     LIMIT 1`,
    [userId, tenantId]
  );

  return result.rows[0] || null;
}



export async function upsertPersona(
  userId: string,
  tenantId: string,
  personaData: PersonaResponse,
  status: 'done' | 'failed' = 'done'
): Promise<Persona> {
  const result = await query<Persona>(
    `INSERT INTO personas (tenant_id, user_id, persona_label, summary, raw_response, status, generated_at)
     VALUES ($1, $2, $3, $4, $5, $6, NOW())
     ON CONFLICT (tenant_id, user_id)
     DO UPDATE SET
       persona_label = EXCLUDED.persona_label,
       summary       = EXCLUDED.summary,
       raw_response  = EXCLUDED.raw_response,
       status        = EXCLUDED.status,
       generated_at  = NOW()
     RETURNING *`,
    [
      tenantId,
      userId,
      personaData.label,
      personaData.summary,
      JSON.stringify(personaData),
      status,
    ]
  );

  return result.rows[0];
}



export async function markPersonaPending(
  userId: string,
  tenantId: string
): Promise<void> {
  await query(
    `INSERT INTO personas (tenant_id, user_id, status)
     VALUES ($1, $2, 'pending')
     ON CONFLICT (tenant_id, user_id)
     DO UPDATE SET status = 'pending'`,
    [tenantId, userId]
  );
}



export async function markPersonaFailed(
  userId: string,
  tenantId: string
): Promise<void> {
  await query(
    `UPDATE personas SET status = 'failed'
     WHERE user_id = $1 AND tenant_id = $2`,
    [tenantId, userId]
  );
}