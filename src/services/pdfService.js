import crypto from 'crypto';
import PDFDocument from 'pdfkit';

function formatDdMmYyyy(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '—';
  const [y, m, d] = isoDate.split('-');
  return `${d}-${m}-${y}`;
}

function formatBdtMoney(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 'BDT 0.00';
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
  return `BDT ${formatted}`;
}

function maskAccountNumber(accountNumber) {
  const str = String(accountNumber || '').trim();
  if (str.length <= 4) return str;
  const visible = str.slice(-4);
  const maskedLen = Math.max(str.length - 4, 4);
  return `${'*'.repeat(maskedLen)}${visible}`;
}

export function formatShortQrRef(uniqueQrId) {
  const digest = crypto
    .createHash('sha256')
    .update(String(uniqueQrId || ''))
    .digest('hex')
    .slice(0, 8)
    .toUpperCase();
  return `QR-${digest.slice(0, 4)}-${digest.slice(4, 8)}`;
}

export function buildStatementPdfBuffer({
  record,
  fromDate,
  toDate,
  verificationRef,
  statementRef,
  qrUrl,
}) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 44,
      info: {
        Title: `Verified Statement Summary - ${formatShortQrRef(record.unique_qr_id)}`,
        Author: 'QR Studio - Dutch-Bangla Bank PLC',
      },
    });

    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const pageWidth = doc.page.width;
    const contentWidth = pageWidth - 88;
    const leftX = 44;

    // Top 3-color brand strip
    const third = pageWidth / 3;
    doc.rect(0, 0, third, 5).fill('#30358D');
    doc.rect(third, 0, third, 5).fill('#D32F2F');
    doc.rect(third * 2, 0, third, 5).fill('#159447');

    // Bank Header
    doc.rect(leftX, 24, contentWidth, 66).fill('#30358D');
    doc
      .fillColor('#FFFFFF')
      .font('Helvetica-Bold')
      .fontSize(17)
      .text('Dutch-Bangla Bank PLC.', leftX + 18, 38);
    doc
      .fillColor('#D0D4F2')
      .font('Helvetica')
      .fontSize(10)
      .text('QR Studio  ·  Verified Statement Summary', leftX + 18, 61);

    // Verification Status Banner
    doc
      .roundedRect(leftX, 104, contentWidth, 52, 6)
      .fillAndStroke('#ECFDF5', '#A7F3D0');
    doc
      .fillColor('#159447')
      .font('Helvetica-Bold')
      .fontSize(11)
      .text('VERIFICATION SUCCESSFUL', leftX + 16, 115);
    doc
      .fillColor('#334155')
      .font('Helvetica')
      .fontSize(9)
      .text(
        `Statement Ref: ${statementRef}    |    Verification Ref: ${verificationRef}`,
        leftX + 16,
        133
      );

    const drawSectionHeader = (title, y) => {
      doc
        .fillColor('#30358D')
        .font('Helvetica-Bold')
        .fontSize(10.5)
        .text(title, leftX, y);
      doc
        .moveTo(leftX, y + 16)
        .lineTo(leftX + contentWidth, y + 16)
        .lineWidth(1)
        .strokeColor('#D9D9D9')
        .stroke();
      return y + 25;
    };

    const drawKeyValueRow = (label, value, y) => {
      doc
        .fillColor('#595959')
        .font('Helvetica')
        .fontSize(10)
        .text(label, leftX, y, { width: 210 });
      doc
        .fillColor('#171717')
        .font('Helvetica-Bold')
        .fontSize(10)
        .text(String(value || '—'), leftX + 220, y, {
          width: contentWidth - 220,
          align: 'right',
        });
      doc
        .moveTo(leftX, y + 17)
        .lineTo(leftX + contentWidth, y + 17)
        .lineWidth(0.5)
        .strokeColor('#EFEFEF')
        .stroke();
      return y + 24;
    };

    // Account Information
    let y = drawSectionHeader('ACCOUNT INFORMATION', 176);
    y = drawKeyValueRow('Account Number (Masked)', maskAccountNumber(record.account_number), y);
    y = drawKeyValueRow('Account Holder Name', record.account_name, y);

    // Financial Information (Fixed BDT Currency)
    y = drawSectionHeader('FINANCIAL INFORMATION', y + 14);
    y = drawKeyValueRow('Opening Balance', formatBdtMoney(record.opening_balance), y);
    y = drawKeyValueRow('Closing Balance', formatBdtMoney(record.closing_balance), y);
    y = drawKeyValueRow(
      'Report Generation Date',
      formatDdMmYyyy(record.report_generation_date),
      y
    );

    // Statement Information
    y = drawSectionHeader('VERIFIED STATEMENT PERIOD', y + 14);
    y = drawKeyValueRow('Verified From Date', formatDdMmYyyy(fromDate), y);
    y = drawKeyValueRow('Verified To Date', formatDdMmYyyy(toDate), y);
    const todayIso = new Date().toISOString().slice(0, 10);
    y = drawKeyValueRow('Statement Generation Date', formatDdMmYyyy(todayIso), y);

    // Verification Footer Box
    const shortQrRef = formatShortQrRef(record.unique_qr_id);
    const footerY = Math.max(y + 26, 634);
    doc
      .roundedRect(leftX, footerY, contentWidth, 118, 6)
      .fillAndStroke('#F8FAFC', '#E2E8F0');

    doc
      .fillColor('#30358D')
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text('VERIFICATION & PRIVACY NOTICE', leftX + 14, footerY + 12);

    doc
      .fillColor('#475569')
      .font('Helvetica')
      .fontSize(8.5)
      .text(`QR Reference: ${shortQrRef}`, leftX + 14, footerY + 30)
      .text(`Public Verification URL: ${qrUrl}`, leftX + 14, footerY + 44, {
        width: contentWidth - 28,
      })
      .text(`PDF Generated At (UTC): ${new Date().toISOString()}`, leftX + 14, footerY + 58)
      .text(
        'Notice: This Verified Statement Summary is generated from the QR Studio record after date-range verification and does not constitute an officially issued bank statement.',
        leftX + 14,
        footerY + 76,
        { width: contentWidth - 28 }
      );

    doc.end();
  });
}
