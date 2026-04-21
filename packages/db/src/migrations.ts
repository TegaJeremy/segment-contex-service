import { query } from './index';

export async function runMigrations(): Promise<void> {
  console.log('[DB] Running migrations...');

  
  await query(`
    CREATE TABLE IF NOT EXISTS tenants (
      id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name       VARCHAR(255) NOT NULL,
      api_key    VARCHAR(255) UNIQUE NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `);
  console.log('[DB] tenants table ready');

 
  await query(`
    CREATE TABLE IF NOT EXISTS events (
      id          UUID PRIMARY KEY,
      tenant_id   UUID NOT NULL REFERENCES tenants(id),
      user_id     VARCHAR(255) NOT NULL,
      event_type  VARCHAR(100) NOT NULL,
      payload     JSONB,
      created_at  TIMESTAMP DEFAULT NOW()
    )
  `);
  console.log('[DB] events table ready');
  await query(`
    CREATE INDEX IF NOT EXISTS idx_events_user_tenant
    ON events(user_id, tenant_id)
  `);
  await query(`
    CREATE INDEX IF NOT EXISTS idx_events_tenant_created
    ON events(tenant_id, created_at DESC)
  `);
  console.log('[DB]  events indexes ready');
  await query(`
    CREATE TABLE IF NOT EXISTS personas (
      id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      tenant_id      UUID NOT NULL REFERENCES tenants(id),
      user_id        VARCHAR(255) NOT NULL,
      persona_label  VARCHAR(255),
      summary        TEXT,
      raw_response   JSONB,
      generated_at   TIMESTAMP DEFAULT NOW(),
      status         VARCHAR(50) DEFAULT 'pending',
      UNIQUE(tenant_id, user_id)
    )
  `);

  await query(`
    CREATE INDEX IF NOT EXISTS idx_personas_user_tenant
    ON personas(user_id, tenant_id)
  `);
  console.log('[DB]  personas table ready');
  await query(`
    INSERT INTO tenants (id, name, api_key)
    VALUES (
      '00000000-0000-0000-0000-000000000001',
      'Dev Tenant',
      'dev-api-key-12345'
    )
    ON CONFLICT (api_key) DO NOTHING
  `);
  console.log('[DB]  dev tenant seeded');

  console.log('[DB] All migrations complete ');
}

