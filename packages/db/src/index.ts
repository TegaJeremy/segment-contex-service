// import { Pool } from 'pg';


// export async function query<T = any>(
//   text: string,
//   params?: unknown[]

// ): Promise<any> {
//   const pool = getPool();
//   const start = Date.now();

//   try {
//     const result = await pool.query(text, params);
//     const duration = Date.now() - start;
//     console.log(`[DB] query took ${duration}ms | rows: ${result.rowCount}`);
//     return result as { rows: T[]; rowCount: number };
//   } catch (err) {
//     console.error('[DB] query error:', { text, params, err });
//     throw err;
//   }
// }

// let pool: Pool | null = null;

// function getPool() {
//   if (!pool) {
//     pool = new Pool();
//   }
//   return pool;
// }


// export { runMigrations } from './migrations';


import { Pool } from 'pg';

let pool: Pool | null = null;

export function getPool(): Pool {
  if (!pool) {
    pool = new Pool({
      host:     process.env.DB_HOST     || 'localhost',
      port:     Number(process.env.DB_PORT || 5433),
      database: process.env.DB_NAME     || 'segmentdb',
      user:     process.env.DB_USER     || 'postgres',
      password: String(process.env.DB_PASSWORD || 'postgres'), // force string
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    pool.on('error', (err) => {
      console.error('Unexpected DB pool error:', err);
    });
  }

  return pool;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function query<T = any>(
  text: string,
  params?: unknown[]
): Promise<any> {
  const pool = getPool();
  const start = Date.now();

  try {
    const result = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log(`[DB] query took ${duration}ms | rows: ${result.rowCount}`);
    return result as { rows: T[]; rowCount: number };
  } catch (err) {
    console.error('[DB] query error:', { text, params, err });
    throw err;
  }
}

export { runMigrations } from './migrations';