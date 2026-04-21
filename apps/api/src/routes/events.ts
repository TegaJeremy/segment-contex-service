import { Router } from 'express';
import { eventController } from '../controllers/eventController';


const router = Router();

router.post('/', eventController.ingest);

router.get('/', eventController.list);

export default router;