import {
  createQr,
  deleteQr,
  getQrById,
  getQrList,
  getQrPngImage,
  updateQr,
  updateQrStatus,
} from '../services/qrService.js';

export async function create(req, res, next) {
  try {
    const record = await createQr(req.validatedQr, req.user?.id);
    return res.status(201).json({
      success: true,
      message: 'Dynamic QR code generated successfully.',
      data: { record },
    });
  } catch (error) {
    return next(error);
  }
}

export async function list(req, res, next) {
  try {
    const { search = '', status = '', page = 1, limit = 10 } = req.query;
    const data = await getQrList({ search, status, page, limit });
    return res.status(200).json({
      success: true,
      message: 'QR records retrieved successfully.',
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getById(req, res, next) {
  try {
    const record = await getQrById(req.recordId);
    return res.status(200).json({
      success: true,
      message: 'QR record retrieved successfully.',
      data: { record },
    });
  } catch (error) {
    return next(error);
  }
}

export async function update(req, res, next) {
  try {
    const record = await updateQr(req.recordId, req.validatedQr);
    return res.status(200).json({
      success: true,
      message: 'QR record updated successfully. Existing QR URL remains unchanged.',
      data: { record },
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateStatus(req, res, next) {
  try {
    const record = await updateQrStatus(req.recordId, req.body.status);
    return res.status(200).json({
      success: true,
      message: `QR record marked as ${record.status}.`,
      data: { record },
    });
  } catch (error) {
    return next(error);
  }
}

export async function remove(req, res, next) {
  try {
    await deleteQr(req.recordId);
    return res.status(200).json({
      success: true,
      message: 'QR record deleted successfully.',
      data: { id: req.recordId },
    });
  } catch (error) {
    return next(error);
  }
}

export async function downloadImage(req, res, next) {
  try {
    const { buffer, filename } = await getQrPngImage(req.recordId);
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).send(buffer);
  } catch (error) {
    return next(error);
  }
}
