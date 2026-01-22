import { Router } from 'express';
import { SyncController } from '../controllers/SyncController';
import { authMiddleware } from '../middleware/auth';

const router = Router();
const syncController = new SyncController();

// All routes require authentication
router.use(authMiddleware);

router.post('/trigger', (req, res) => syncController.triggerSync(req, res));
router.post('/initial', (req, res) => syncController.performInitialSync(req, res));

export default router;
