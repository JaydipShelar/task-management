import { Router } from 'express';
import { ProjectController } from '../controllers/ProjectController';
import { authMiddleware } from '../middleware/auth';

const router = Router();
const projectController = new ProjectController();

// All routes require authentication
router.use(authMiddleware);

router.get('/', (req, res) => projectController.getProjects(req, res));
router.get('/:id', (req, res) => projectController.getProject(req, res));
router.post('/', (req, res) => projectController.createProject(req, res));
router.put('/:id', (req, res) => projectController.updateProject(req, res));
router.delete('/:id', (req, res) => projectController.deleteProject(req, res));

export default router;
