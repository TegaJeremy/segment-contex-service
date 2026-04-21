import { Request, Response, NextFunction } from 'express';
import { query } from '@segment/db';

interface Tenant {
  id: string;
  name: string;
  api_key: string;
  created_at: Date;
}

declare global {
  namespace Express {
    interface Request {
      tenant?: Tenant;
    }
  }
}

export async function tenantAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const apiKey = req.headers['x-api-key'] as string;

  if (!apiKey) {
    res.status(401).json({
      success: false,
      error: 'Missing x-api-key header',
    });
    return;
  }

  try {
    const result = await query('SELECT id, name, api_key, created_at FROM tenants WHERE api_key = $1', [apiKey]);

    if (result.rows.length === 0) {
      res.status(401).json({
        success: false,
        error: 'Invalid API key',
      });
      return;
    }

    req.tenant = result.rows[0] as Tenant;
    next();
  } catch (error) {
    console.error('Database error in tenantAuth:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
}