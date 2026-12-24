import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import QRCode from 'qrcode';
import env from '../config/env.js';
import { buildStatementPdfBuffer } from './pdfService.js';
import {
  createQrRecord,
  deleteQrRecordById,
  findPublicQrRecordByToken,
  findQrRecordById,
  listQrRecords,
  updateQrRecordById,
  updateQrRecordStatusById,
} from '../models/qrRecordModel.js';

function createHttpError(message, statusCode, code) {
  const error = new Error(message);
  error.statusCode = statusCode;
  if (code) error.code = code;
  return error;
}

export function buildPublicQrUrl(uniqueQrId) {
  return `${env.publicQrBaseUrl}/qr/${uniqueQrId}`;
}

export async function generateQrDataUrl(publicUrl) {
  return QRCode.toDataURL(publicUrl, {
    width: 320,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0B1736',
      light: '#FFFFFF',
    },
  });
}

export async function generateQrPngBuffer(publicUrl) {
  return QRCode.toBuffer(publicUrl, {
    type: 'png',
    width: 512,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0B1736',
      light: '#FFFFFF',
    },
  });
}

async function enrichRecord(record, includeImage = false) {
  const qrUrl = buildPublicQrUrl(record.unique_qr_id);
  const enriched = {
    ...record,
    qr_url: qrUrl,
  };

  if (includeImage) {
    enriched.qr_image_data_url = await generateQrDataUrl(qrUrl);
  }

  return enriched;
}

export async function createQr(payload, userId) {
  const uniqueQrId = crypto.randomUUID();
  const created = await createQrRecord({
    unique_qr_id: uniqueQrId,
    ...payload,
    created_by: userId,
  });

  return enrichRecord(created, true);
}

export async function getQrList(filters) {
  const result = await listQrRecords(filters);
  const enrichedRecords = result.records.map((record) => ({
    ...record,
    qr_url: buildPublicQrUrl(record.unique_qr_id),
  }));

  return {
    records: enrichedRecords,
    pagination: result.pagination,
  };
}

export async function getQrById(id) {
  const record = await findQrRecordById(id);
  if (!record) {
    throw createHttpError('QR record not found.', 404);
  }

  return enrichRecord(record, true);
}

export async function updateQr(id, payload) {
  const existing = await findQrRecordById(id);
  if (!existing) {
    throw createHttpError('QR record not found.', 404);
  }

  const updated = await updateQrRecordById(id, payload);
  return enrichRecord(updated, true);
}

export async function updateQrStatus(id, status) {
  const updated = await updateQrRecordStatusById(id, status);
  if (!updated) {
    throw createHttpError('QR record not found.', 404);
  }

  return enrichRecord(updated, false);
}

export async function deleteQr(id) {
  const deleted = await deleteQrRecordById(id);
  if (!deleted) {
    throw createHttpError('QR record not found.', 404);
  }
  return true;
}

export async function getQrPngImage(id) {
  const record = await findQrRecordById(id);
  if (!record) {
    throw createHttpError('QR record not found.', 404);
  }

  // QR content MUST ONLY be the public URL.
  const qrUrl = buildPublicQrUrl(record.unique_qr_id);
  const buffer = await generateQrPngBuffer(qrUrl);

  return {
    buffer,
    filename: `qr-${record.unique_qr_id}.png`,
    uniqueQrId: record.unique_qr_id,
    qrUrl,
  };
}

export async function getPublicQrByToken(uniqueToken) {
  const record = await findPublicQrRecordByToken(uniqueToken);
  if (!record) {
    throw createHttpError('QR record not found.', 404, 'NOT_FOUND');
  }

  if (record.status !== 'active') {
    throw createHttpError(
      'This QR code is currently inactive and unavailable.',
      410,
      'INACTIVE'
    );
  }

  return {
    unique_qr_id: record.unique_qr_id,
    account_number: record.account_number,
    account_name: record.account_name,
    qr_url: buildPublicQrUrl(record.unique_qr_id),
    updated_at: record.updated_at,
  };
}

export async function verifyPublicQrDateRange(uniqueToken, { from_date, to_date }) {
  const record = await findPublicQrRecordByToken(uniqueToken);
  if (!record) {
    throw createHttpError('QR record not found.', 404, 'NOT_FOUND');
  }

  if (record.status !== 'active') {
    throw createHttpError(
      'This QR code is currently inactive and unavailable.',
      410,
      'INACTIVE'
    );
  }

  if (
    !record.from_date ||
    !record.to_date ||
    record.from_date !== from_date ||
    record.to_date !== to_date
  ) {
    throw createHttpError(
      'The submitted date range does not match our records.',
      403,
      'DATE_MISMATCH'
    );
  }

  const verificationRef = `VER-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const verificationToken = jwt.sign(
    {
      purpose: 'public_statement_pdf',
      unique_qr_id: record.unique_qr_id,
      from_date,
      to_date,
      verificationRef,
    },
    env.jwt.secret,
    { expiresIn: '5m' }
  );

  return {
    verified: true,
    verificationRef,
    verificationToken,
    expiresInSeconds: 300,
  };
}

export async function generateVerifiedStatementPdf(uniqueToken, verificationToken) {
  if (!verificationToken || typeof verificationToken !== 'string') {
    throw createHttpError('Verification token is required.', 401, 'VERIFICATION_REQUIRED');
  }

  let decoded;
  try {
    decoded = jwt.verify(verificationToken, env.jwt.secret);
  } catch {
    throw createHttpError(
      'Verification session expired or invalid. Please verify dates again.',
      401,
      'VERIFICATION_INVALID'
    );
  }

  if (
    decoded.purpose !== 'public_statement_pdf' ||
    decoded.unique_qr_id !== uniqueToken
  ) {
    throw createHttpError('Unauthorized statement download request.', 403, 'FORBIDDEN');
  }

  const record = await findPublicQrRecordByToken(uniqueToken);
  if (!record) {
    throw createHttpError('QR record not found.', 404, 'NOT_FOUND');
  }

  if (record.status !== 'active') {
    throw createHttpError(
      'This QR code is currently inactive and unavailable.',
      410,
      'INACTIVE'
    );
  }

  const statementRef = `STM-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const buffer = await buildStatementPdfBuffer({
    record,
    fromDate: decoded.from_date,
    toDate: decoded.to_date,
    verificationRef: decoded.verificationRef,
    statementRef,
    qrUrl: buildPublicQrUrl(record.unique_qr_id),
  });

  return {
    buffer,
    filename: `statement-${record.unique_qr_id}.pdf`,
  };
}

export async function getPublicQrPngByToken(uniqueToken) {
  const record = await findPublicQrRecordByToken(uniqueToken);
  if (!record) {
    throw createHttpError('QR record not found.', 404, 'NOT_FOUND');
  }

  if (record.status !== 'active') {
    throw createHttpError(
      'This QR code is currently inactive and unavailable.',
      410,
      'INACTIVE'
    );
  }

  const qrUrl = buildPublicQrUrl(record.unique_qr_id);
  const buffer = await generateQrPngBuffer(qrUrl);

  return {
    buffer,
    filename: `qr-${record.unique_qr_id}.png`,
    uniqueQrId: record.unique_qr_id,
    qrUrl,
  };
}
