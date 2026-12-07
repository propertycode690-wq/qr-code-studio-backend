import { getPublicQrByToken, getPublicQrPngByToken } from '../services/qrService.js';

export async function getPublicQr(req, res, next) {
  try {
    const record = await getPublicQrByToken(req.uniqueToken);

    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    return res.status(200).json({
      success: true,
      message: 'Public QR record retrieved successfully.',
      data: record,
    });
  } catch (error) {
    return next(error);
  }
}

export async function downloadPublicQrImage(req, res, next) {
  try {
    const { buffer, filename } = await getPublicQrPngByToken(req.uniqueToken);

    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Cache-Control', 'no-store');

    return res.status(200).send(buffer);
  } catch (error) {
    return next(error);
  }
}
