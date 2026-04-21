// dotenv MUST be the very first import
// before anything that reads process.env
import dotenv from 'dotenv';
import path from 'path';

// load the right .env file based on NODE_ENV
const envFile = process.env.NODE_ENV === 'test' ? '.env.test' : '.env';
dotenv.config({ path: path.resolve(__dirname, '..', envFile) });

// NOW import everything else
import { createApp } from './app';
import { env } from './config/env';
import { runMigrations } from '@segment/db';

async function main() {
  try {
    console.log('[API] Running database migrations...');
    await runMigrations();

    const app = createApp();

    app.listen(env.port, () => {
      console.log(`[API] Server running on port ${env.port}`);
      console.log(`[API] Environment: ${env.nodeEnv}`);
      console.log(`[API] Health check: http://localhost:${env.port}/health`);
    });

  } catch (err) {
    console.error('[API] Failed to start:', err);
    process.exit(1);
  }
}

main();
