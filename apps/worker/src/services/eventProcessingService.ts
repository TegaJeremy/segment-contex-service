import { PubSubEventMessage } from '@segment/types';
import { insertEvent, countEventsByUser, getLastNEventsByUser } from '../repositories/eventRepository';
import { markPersonaPending, markPersonaFailed, upsertPersona } from '../repositories/personaRepository';
import { generatePersona } from './llmService';


const PERSONA_THRESHOLD = 50;



export async function processEvent(
  message: PubSubEventMessage
): Promise<void> {
  const { event_id, tenant_id, user_id, event_type, payload, created_at } = message;

  console.log(`[Worker] Processing event ${event_id} for user ${user_id}`);

  
  const savedEvent = await insertEvent(
    { event_id, user_id, event_type, payload, created_at },
    tenant_id
  );

  if (!savedEvent) {
    
    console.log(`[Worker] Duplicate event ${event_id} — skipping`);
    return;
  }

  console.log(`[Worker] Event ${event_id} saved`);

  const eventCount = await countEventsByUser(user_id, tenant_id);
  console.log(`[Worker] User ${user_id} has ${eventCount} events`);

   if (eventCount < PERSONA_THRESHOLD) {
    console.log(`[Worker] Not enough events yet (${eventCount}/${PERSONA_THRESHOLD})`);
    return;
  }

    console.log(`[Worker] Threshold reached — generating persona for ${user_id}`);

    await markPersonaPending(user_id, tenant_id);

  try {
    
    const events = await getLastNEventsByUser(user_id, tenant_id, PERSONA_THRESHOLD);

    
    const personaData = await generatePersona(events);

       await upsertPersona(user_id, tenant_id, personaData, 'done');

    console.log(`[Worker] Persona saved for user ${user_id}: ${personaData.label}`);

  } catch (err) {
    
    console.error(`[Worker] Persona generation failed for user ${user_id}:`, err);
    await markPersonaFailed(user_id, tenant_id);
  }
}