import { getDashboardStats, getRecentQrRecords } from '../models/qrRecordModel.js';

export async function getStats(req, res, next) {
  try {
    const stats = await getDashboardStats();
    return res.status(200).json({
      success: true,
      message: 'Dashboard statistics retrieved.',
      data: stats,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getRecentRecords(req, res, next) {
  try {
    const limit = req.query.limit || 10;
    const records = await getRecentQrRecords(limit);

    return res.status(200).json({
      success: true,
      message: 'Recent QR records retrieved.',
      data: { records },
    });
  } catch (error) {
    return next(error);
  }
}
