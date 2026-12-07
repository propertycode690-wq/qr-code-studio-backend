import { Router } from 'express';
import {
  downloadPublicQrImage,
  getPublicQr,
} from '../controllers/publicQrController.js';
import { validateUniqueTokenParam } from '../validators/qrValidator.js';

const router = Router();

router.get('/qr/:uniqueToken', validateUniqueTokenParam, getPublicQr);
router.get('/qr/:uniqueToken/download', validateUniqueTokenParam, downloadPublicQrImage);

export default router;
