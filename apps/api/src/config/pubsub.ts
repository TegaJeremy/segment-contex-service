import { PubSub } from '@google-cloud/pubsub';
import { env } from './env';

let pubSubClient: PubSub | null = null;

export function getPubSubClient(): PubSub {
  if (!pubSubClient) {
      if (env.pubsub.emulatorHost) {
      process.env.PUBSUB_EMULATOR_HOST = env.pubsub.emulatorHost;
    }

    pubSubClient = new PubSub({
      projectId: env.pubsub.projectId,
    });
  }

  return pubSubClient;
}

export async function publishMessage(
  topicName: string,
  data: Record<string, unknown>
): Promise<string> {
   if (env.pubsub.useMock) {
    console.log('[PubSub Mock] Published:', data);
    return 'mock-message-id';
  }

  const client = getPubSubClient();
  const topic = client.topic(topicName);

  
  const dataBuffer = Buffer.from(JSON.stringify(data));

  try {
    const messageId = await topic.publishMessage({ data: dataBuffer });
    console.log(`[PubSub] Published message ${messageId}`);
    return messageId;
  } catch (err) {
    console.error('[PubSub] Publish error:', err);
    throw err;
  }
}