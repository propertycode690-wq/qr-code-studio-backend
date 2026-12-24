const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const DECIMAL_REGEX = /^-?\d{1,13}(\.\d{1,2})?$/;

function isValidCalendarDate(dateStr) {
  if (!DATE_REGEX.test(dateStr)) return false;
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function parseDecimalField(rawValue, fieldName, label, errors) {
  if (rawValue === undefined || rawValue === null || String(rawValue).trim() === '') {
    errors.push({ field: fieldName, message: `${label} is required.` });
    return null;
  }

  const normalized = String(rawValue).trim();
  if (!DECIMAL_REGEX.test(normalized)) {
    errors.push({
      field: fieldName,
      message: `${label} must be a valid decimal number with up to 2 decimal places.`,
    });
    return null;
  }

  const numeric = Number(normalized);
  if (!Number.isFinite(numeric)) {
    errors.push({ field: fieldName, message: `${label} must be a valid number.` });
    return null;
  }

  return numeric.toFixed(2);
}

export function validateQrPayload(req, res, next) {
  const body = req.body || {};
  const errors = [];

  const accountNumber =
    typeof body.account_number === 'string' ? body.account_number.trim() : '';
  if (!accountNumber) {
    errors.push({ field: 'account_number', message: 'Account Number is required.' });
  } else if (accountNumber.length > 64) {
    errors.push({
      field: 'account_number',
      message: 'Account Number cannot exceed 64 characters.',
    });
  }

  const accountName =
    typeof body.account_name === 'string' ? body.account_name.trim() : '';
  if (!accountName) {
    errors.push({ field: 'account_name', message: 'Account Name is required.' });
  } else if (accountName.length > 150) {
    errors.push({
      field: 'account_name',
      message: 'Account Name cannot exceed 150 characters.',
    });
  }

  const openingBalance = parseDecimalField(
    body.opening_balance,
    'opening_balance',
    'Opening Balance',
    errors
  );

  const closingBalance = parseDecimalField(
    body.closing_balance,
    'closing_balance',
    'Closing Balance',
    errors
  );

  const reportDate =
    typeof body.report_generation_date === 'string'
      ? body.report_generation_date.trim()
      : '';
  if (!reportDate) {
    errors.push({
      field: 'report_generation_date',
      message: 'Report Generation Date is required.',
    });
  } else if (!isValidCalendarDate(reportDate)) {
    errors.push({
      field: 'report_generation_date',
      message: 'Report Generation Date must be a valid date (YYYY-MM-DD).',
    });
  }

  const fromDate = typeof body.from_date === 'string' ? body.from_date.trim() : '';
  if (!fromDate) {
    errors.push({ field: 'from_date', message: 'From Date is required.' });
  } else if (!isValidCalendarDate(fromDate)) {
    errors.push({
      field: 'from_date',
      message: 'From Date must be a valid date (YYYY-MM-DD).',
    });
  }

  const toDate = typeof body.to_date === 'string' ? body.to_date.trim() : '';
  if (!toDate) {
    errors.push({ field: 'to_date', message: 'To Date is required.' });
  } else if (!isValidCalendarDate(toDate)) {
    errors.push({
      field: 'to_date',
      message: 'To Date must be a valid date (YYYY-MM-DD).',
    });
  }

  if (
    fromDate &&
    toDate &&
    isValidCalendarDate(fromDate) &&
    isValidCalendarDate(toDate) &&
    toDate < fromDate
  ) {
    errors.push({
      field: 'to_date',
      message: 'To Date cannot be earlier than From Date.',
    });
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors[0].message,
      errors,
    });
  }

  req.validatedQr = {
    account_number: accountNumber,
    account_name: accountName,
    opening_balance: openingBalance,
    closing_balance: closingBalance,
    report_generation_date: reportDate,
    from_date: fromDate,
    to_date: toDate,
  };

  return next();
}

export function validateStatusPayload(req, res, next) {
  const { status } = req.body || {};
  if (status !== 'active' && status !== 'inactive') {
    return res.status(400).json({
      success: false,
      message: 'Status must be either "active" or "inactive".',
      errors: [{ field: 'status', message: 'Status must be "active" or "inactive".' }],
    });
  }
  return next();
}

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validateIdParam(req, res, next) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid QR record ID.',
    });
  }
  req.recordId = id;
  return next();
}

export function validateUniqueTokenParam(req, res, next) {
  const token =
    typeof req.params.uniqueToken === 'string' ? req.params.uniqueToken.trim() : '';

  if (!token || !UUID_V4_REGEX.test(token)) {
    return res.status(400).json({
      success: false,
      code: 'INVALID_TOKEN',
      message: 'Invalid QR code link or malformed token.',
    });
  }

  req.uniqueToken = token.toLowerCase();
  return next();
}

export function validatePublicVerifyPayload(req, res, next) {
  const body = req.body || {};
  const fromDate = typeof body.from_date === 'string' ? body.from_date.trim() : '';
  const toDate = typeof body.to_date === 'string' ? body.to_date.trim() : '';

  if (!fromDate || !isValidCalendarDate(fromDate)) {
    return res.status(400).json({
      success: false,
      code: 'INVALID_DATE',
      message: 'From Date must be a valid calendar date (YYYY-MM-DD).',
    });
  }

  if (!toDate || !isValidCalendarDate(toDate)) {
    return res.status(400).json({
      success: false,
      code: 'INVALID_DATE',
      message: 'To Date must be a valid calendar date (YYYY-MM-DD).',
    });
  }

  if (toDate < fromDate) {
    return res.status(400).json({
      success: false,
      code: 'INVALID_DATE_RANGE',
      message: 'To Date cannot be earlier than From Date.',
    });
  }

  req.verifiedDateRange = { from_date: fromDate, to_date: toDate };
  return next();
}
