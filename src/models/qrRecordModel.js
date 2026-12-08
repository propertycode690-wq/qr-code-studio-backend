import pool from '../config/db.js';

const SELECT_FIELDS = `
  id,
  unique_qr_id,
  account_number,
  account_name,
  opening_balance,
  closing_balance,
  DATE_FORMAT(report_generation_date, '%Y-%m-%d') AS report_generation_date,
  DATE_FORMAT(from_date, '%Y-%m-%d') AS from_date,
  DATE_FORMAT(to_date, '%Y-%m-%d') AS to_date,
  status,
  created_by,
  created_at,
  updated_at
`;

export async function getDashboardStats() {
  const [rows] = await pool.execute(`
    SELECT
      COUNT(*) AS totalQrCodes,
      COALESCE(SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END), 0) AS activeQrCodes,
      COALESCE(SUM(CASE WHEN updated_at > created_at THEN 1 ELSE 0 END), 0) AS updatedRecords,
      MAX(updated_at) AS recentActivity
    FROM qr_records
  `);

  const row = rows[0] || {};
  return {
    totalQrCodes: Number(row.totalQrCodes || 0),
    activeQrCodes: Number(row.activeQrCodes || 0),
    updatedRecords: Number(row.updatedRecords || 0),
    recentActivity: row.recentActivity || null,
  };
}

export async function getRecentQrRecords(limit = 10) {
  const safeLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 10, 1), 50);
  const [rows] = await pool.query(
    `SELECT ${SELECT_FIELDS}
     FROM qr_records
     ORDER BY updated_at DESC, id DESC
     LIMIT ?`,
    [safeLimit]
  );

  return rows;
}

export async function createQrRecord({
  unique_qr_id,
  account_number,
  account_name,
  opening_balance,
  closing_balance,
  report_generation_date,
  from_date,
  to_date,
  created_by,
}) {
  const [result] = await pool.execute(
    `INSERT INTO qr_records (
       unique_qr_id,
       account_number,
       account_name,
       opening_balance,
       closing_balance,
       report_generation_date,
       from_date,
       to_date,
       status,
       created_by
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
    [
      unique_qr_id,
      account_number,
      account_name,
      opening_balance,
      closing_balance,
      report_generation_date,
      from_date || null,
      to_date || null,
      created_by || null,
    ]
  );

  return findQrRecordById(result.insertId);
}

export async function findQrRecordById(id) {
  const [rows] = await pool.execute(
    `SELECT ${SELECT_FIELDS}
     FROM qr_records
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

export async function findPublicQrRecordByToken(uniqueQrId) {
  const [rows] = await pool.execute(
    `SELECT
       unique_qr_id,
       account_number,
       account_name,
       opening_balance,
       closing_balance,
       DATE_FORMAT(report_generation_date, '%Y-%m-%d') AS report_generation_date,
       DATE_FORMAT(from_date, '%Y-%m-%d') AS from_date,
       DATE_FORMAT(to_date, '%Y-%m-%d') AS to_date,
       status,
       updated_at
     FROM qr_records
     WHERE unique_qr_id = ?
     LIMIT 1`,
    [uniqueQrId]
  );
  return rows[0] || null;
}

export async function listQrRecords({ search = '', status = '', page = 1, limit = 10 } = {}) {
  const safePage = Math.max(Number.parseInt(page, 10) || 1, 1);
  const safeLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 10, 1), 100);
  const offset = (safePage - 1) * safeLimit;

  const whereClauses = [];
  const params = [];

  const trimmedSearch = typeof search === 'string' ? search.trim() : '';
  if (trimmedSearch) {
    const likeTerm = `%${trimmedSearch}%`;
    whereClauses.push(
      '(account_number LIKE ? OR account_name LIKE ? OR unique_qr_id LIKE ?)'
    );
    params.push(likeTerm, likeTerm, likeTerm);
  }

  if (status === 'active' || status === 'inactive') {
    whereClauses.push('status = ?');
    params.push(status);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM qr_records ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const [records] = await pool.query(
    `SELECT ${SELECT_FIELDS}
     FROM qr_records
     ${whereSql}
     ORDER BY updated_at DESC, id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    records,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(Math.ceil(total / safeLimit), 1),
    },
  };
}

export async function updateQrRecordById(
  id,
  {
    account_number,
    account_name,
    opening_balance,
    closing_balance,
    report_generation_date,
    from_date,
    to_date,
  }
) {
  // CRITICAL: Never modify unique_qr_id or created_at.
  const [result] = await pool.execute(
    `UPDATE qr_records
     SET
       account_number = ?,
       account_name = ?,
       opening_balance = ?,
       closing_balance = ?,
       report_generation_date = ?,
       from_date = ?,
       to_date = ?,
       updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [
      account_number,
      account_name,
      opening_balance,
      closing_balance,
      report_generation_date,
      from_date || null,
      to_date || null,
      id,
    ]
  );

  if (result.affectedRows === 0) {
    return null;
  }

  return findQrRecordById(id);
}

export async function updateQrRecordStatusById(id, status) {
  const [result] = await pool.execute(
    `UPDATE qr_records
     SET status = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [status, id]
  );

  if (result.affectedRows === 0) {
    return null;
  }

  return findQrRecordById(id);
}

export async function deleteQrRecordById(id) {
  const [result] = await pool.execute('DELETE FROM qr_records WHERE id = ?', [id]);
  return result.affectedRows > 0;
}
