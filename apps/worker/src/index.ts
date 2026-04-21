// dotenv MUST be first before any other imports
import dotenv from 'dotenv';
import path from 'path';

const envFile = process.env.NODE_ENV === 'test' ? '.env.test' : '.env';
dotenv.config({ path: path.resolve(__dirname, '..', envFile) });

import { PubSub } from '@google-cloud/pubsub';
import { handlePubSubMessage } from './handlers/pubsubHandler';
import { runMigrations } from '@segment/db';

async function setupPubSub(pubsub: PubSub): Promise<void> {
  const topicName = process.env.PUBSUB_TOPIC_NAME || 'events-topic';
  const subscriptionName = process.env.PUBSUB_SUBSCRIPTION_NAME || 'events-subscription';

  try {
    await pubsub.createTopic(topicName);
    console.log(`[Worker] Created topic: ${topicName}`);
  } catch (err: any) {
    if (err.code === 6) {
      console.log(`[Worker] Topic already exists: ${topicName}`);
    } else {
      throw err;
    }
  }

  try {
    await pubsub.createSubscription(topicName, subscriptionName);
    console.log(`[Worker] Created subscription: ${subscriptionName}`);
  } catch (err: any) {
    if (err.code === 6) {
      console.log(`[Worker] Subscription already exists: ${subscriptionName}`);
    } else {
      throw err;
    }
  }
}

async function main() {
  try {
    console.log('[Worker] Running migrations...');
    await runMigrations();

    if (process.env.PUBSUB_EMULATOR_HOST) {
      process.env.PUBSUB_EMULATOR_HOST = process.env.PUBSUB_EMULATOR_HOST;
    }

    const pubsub = new PubSub({
      projectId: process.env.PUBSUB_PROJECT_ID || 'local-project',
    });

    await setupPubSub(pubsub);

    const subscriptionName = process.env.PUBSUB_SUBSCRIPTION_NAME || 'events-subscription';
    const subscription = pubsub.subscription(subscriptionName);

    subscription.on('message', handlePubSubMessage);
    subscription.on('error', (err) => {
      console.error('[Worker] Subscription error:', err);
    });

    console.log(`[Worker] Listening on subscription: ${subscriptionName}`);
    console.log('[Worker] Ready to process events');

  } catch (err) {
    console.error('[Worker] Failed to start:', err);
    process.exit(1);
  }
}

main();