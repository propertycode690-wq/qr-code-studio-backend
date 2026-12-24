import { Router } from 'express';
import {
  downloadPublicQrImage,
  downloadPublicStatementPdf,
  getPublicQr,
  verifyPublicQrDates,
} from '../controllers/publicQrController.js';
import {
  validatePublicVerifyPayload,
  validateUniqueTokenParam,
} from '../validators/qrValidator.js';

const router = Router();

router.get('/qr/:uniqueToken', validateUniqueTokenParam, getPublicQr);
router.post(
  '/qr/:uniqueToken/verify',
  validateUniqueTokenParam,
  validatePublicVerifyPayload,
  verifyPublicQrDates
);
router.get(
  '/qr/:uniqueToken/statement-pdf',
  validateUniqueTokenParam,
  downloadPublicStatementPdf
);
router.get('/qr/:uniqueToken/download', validateUniqueTokenParam, downloadPublicQrImage);

export default router;
