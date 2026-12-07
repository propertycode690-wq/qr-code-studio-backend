import { Router } from 'express';
import {
  create,
  downloadImage,
  getById,
  list,
  remove,
  update,
  updateStatus,
} from '../controllers/qrController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  validateIdParam,
  validateQrPayload,
  validateStatusPayload,
} from '../validators/qrValidator.js';

const router = Router();

router.use(requireAuth);

router.post('/', validateQrPayload, create);
router.get('/', list);
router.get('/:id/image', validateIdParam, downloadImage);
router.get('/:id', validateIdParam, getById);
router.put('/:id', validateIdParam, validateQrPayload, update);
router.patch('/:id/status', validateIdParam, validateStatusPayload, updateStatus);
router.delete('/:id', validateIdParam, remove);

export default router;
