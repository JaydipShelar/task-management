import { Router } from 'express';
import { UserController } from '../controllers/UserController';
import { authMiddleware } from '../middleware/auth';

const router = Router();
const userController = new UserController();

// Public routes
router.post('/register', (req, res) => userController.register(req, res));
router.post('/login', (req, res) => userController.login(req, res));

// Protected routes
router.post('/todoist/connect', authMiddleware, (req, res) => userController.connectTodoist(req, res));
router.post('/todoist/disconnect', authMiddleware, (req, res) => userController.disconnectTodoist(req, res));

export default router;
