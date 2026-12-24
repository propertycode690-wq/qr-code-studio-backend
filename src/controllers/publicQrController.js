import {
  generateVerifiedStatementPdf,
  getPublicQrByToken,
  getPublicQrPngByToken,
  verifyPublicQrDateRange,
} from '../services/qrService.js';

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

export async function verifyPublicQrDates(req, res, next) {
  try {
    const result = await verifyPublicQrDateRange(req.uniqueToken, req.verifiedDateRange);

    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({
      success: true,
      message: 'Date range verified successfully.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function downloadPublicStatementPdf(req, res, next) {
  try {
    const queryToken = typeof req.query.token === 'string' ? req.query.token.trim() : '';
    const authHeader = req.headers.authorization || '';
    const bearerToken = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : '';
    const verificationToken = queryToken || bearerToken;

    const { buffer, filename } = await generateVerifiedStatementPdf(
      req.uniqueToken,
      verificationToken
    );

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Cache-Control', 'no-store');

    return res.status(200).send(buffer);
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
