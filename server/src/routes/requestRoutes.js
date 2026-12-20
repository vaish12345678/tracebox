import { Router } from 'express';
import {
  listRequests,
  getRequest,
  getRequestAttempts,
  replayRequest,
} from '../controllers/requestController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.get('/', listRequests);
router.get('/:id', getRequest);
router.get('/:id/attempts', getRequestAttempts);
router.post('/:id/replay', replayRequest);

export default router;
