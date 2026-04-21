import dotenv from 'dotenv';
import path from 'path';


const envFile = process.env.NODE_ENV === 'test' ? '.env.test' : '.env';
dotenv.config({ path: path.resolve(process.cwd(), envFile) });


function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const env = {
  port:           Number(process.env.PORT) || 3001,
  nodeEnv:        process.env.NODE_ENV || 'development',
  isTest:         process.env.NODE_ENV === 'test',

  db: {
    host:         process.env.DB_HOST     || 'localhost',
    port:         Number(process.env.DB_PORT) || 5432,
    name:         process.env.DB_NAME     || 'segmentdb',
    user:         process.env.DB_USER     || 'postgres',
    password:     process.env.DB_PASSWORD || 'postgres',
  },

  pubsub: {
    emulatorHost: process.env.PUBSUB_EMULATOR_HOST,
    projectId:    process.env.PUBSUB_PROJECT_ID    || 'local-project',
    topicName:    process.env.PUBSUB_TOPIC_NAME    || 'events-topic',
    useMock:      process.env.USE_MOCK_PUBSUB === 'true',
  },
};