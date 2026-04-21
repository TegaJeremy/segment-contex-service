import { Message } from '@google-cloud/pubsub';
import { PubSubEventMessage } from '@segment/types';
import { processEvent } from '../services/eventProcessingService';



export async function handlePubSubMessage(message: Message): Promise<void> {
  let parsedData: PubSubEventMessage;

  try {
   
    const rawData = message.data.toString();
    parsedData = JSON.parse(rawData) as PubSubEventMessage;

  } catch (err) {
    console.error('[Handler] Failed to parse message:', err);
    
    message.ack();
    return;
  }

  
  if (!parsedData.event_id || !parsedData.tenant_id || !parsedData.user_id) {
    console.error('[Handler] Message missing required fields:', parsedData);
    message.ack(); 
    return;
  }

  try {
    await processEvent(parsedData);
    
    message.ack();
    console.log(`[Handler] Message ${message.id} acknowledged`);

  } catch (err) {
    console.error('[Handler] Failed to process message:', err);
   
    message.nack();
  }
}