import { v4 as uuidv4 } from 'uuid';
import { IngestEventDTO, PubSubEventMessage, Event } from '@segment/types';
import { publishMessage } from '../config/pubsub';
import { getRecentEvents } from '../repositories/eventRepository';
import { env } from '../config/env';


export async function ingestEvent(
  dto: IngestEventDTO,
  tenantId: string
): Promise<{ messageId: string; eventId: string }> {
   const eventId = dto.event_id || uuidv4();

  const message: PubSubEventMessage = {
    event_id: eventId,
    tenant_id: tenantId,
    user_id: dto.user_id,
    event_type: dto.event_type,
    payload: dto.payload,
    created_at: dto.created_at || new Date().toISOString(),
  };

  const messageId = await publishMessage(
    env.pubsub.topicName,
    message as unknown as Record<string, unknown>
  );

  return { messageId, eventId };
}


export async function getRecentEventsForTenant(
  tenantId: string,
  limit = 50
): Promise<Event[]> {
  return getRecentEvents(tenantId, limit);
}