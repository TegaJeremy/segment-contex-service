import { Router } from 'express';
import { tenantAuth } from '../middleware/tenantAuth';
import eventsRouter from './events';
import personasRouter from './personas';

const router = Router();


import { eventController } from '../controllers/eventController';
import { query } from '@segment/db';
import { Tenant } from '@segment/types';
import { Request, Response, NextFunction } from 'express';

async function sseAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const apiKey = (req.query['api_key'] as string) || (req.headers['x-api-key'] as string);

  if (!apiKey) {
    res.status(401).json({ success: false, error: 'Missing api_key' });
    return;
  }

  const result = await query<Tenant>(
    'SELECT * FROM tenants WHERE api_key = $1 LIMIT 1',
    [apiKey]
  );

  if (result.rows.length === 0) {
    res.status(401).json({ success: false, error: 'Invalid API key' });
    return;
  }

  req.tenant = result.rows[0];
  next();
}


router.get('/events/stream', sseAuth, eventController.stream);


router.use(tenantAuth);
router.use('/events', eventsRouter);
router.use('/personas', personasRouter);

export default router;