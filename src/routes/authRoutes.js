import { Router } from 'express';
import { login, me } from '../controllers/authController.js';
import { validateLogin } from '../validators/authValidator.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/login', validateLogin, login);
router.get('/me', requireAuth, me);

export default router;
