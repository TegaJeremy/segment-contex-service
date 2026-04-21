import { Router } from 'express';
import { tenantAuth } from '../middleware/tenantAuth';
import eventsRouter from './events';
import personasRouter from './personas';

const router = Router();


router.use(tenantAuth);


router.use('/events', eventsRouter);
router.use('/personas', personasRouter);

export default router;