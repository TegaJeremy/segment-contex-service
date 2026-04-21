import { Router } from 'express';
import { personaController } from '../controllers/personaController';

const router = Router();
router.get('/:userId', personaController.getByUserId);

export default router;