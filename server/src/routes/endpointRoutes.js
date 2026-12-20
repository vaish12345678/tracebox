import { Router } from 'express';
import {
  createEndpoint,
  listEndpoints,
  getEndpoint,
  updateEndpoint,
  deleteEndpoint,
} from '../controllers/endpointController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.post('/', createEndpoint);
router.get('/', listEndpoints);
router.get('/:id', getEndpoint);
router.put('/:id', updateEndpoint);
router.delete('/:id', deleteEndpoint);

export default router;
