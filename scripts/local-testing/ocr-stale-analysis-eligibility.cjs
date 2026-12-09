/* eslint-disable @typescript-eslint/no-require-imports */
// Focused OCR-01 regression: timestamp-only partial result versus completed OCR.
const assert = require('node:assert/strict');
const { randomInt, randomUUID } = require('node:crypto');
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('../../app/generated/prisma/client.ts');
const { unreadReceiptWhere } = require('../../lib/receipts/unread-reading.ts');

const connection = new URL(process.env.DATABASE_URL || 'invalid:');
assert.equal(connection.hostname, '127.0.0.1');
assert.equal(connection.port, '55434');
assert.equal(connection.pathname, '/gloggt_table_receipts_20261205');
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

async function main() {
  const marker = randomUUID();
  let companyId;
  const receiptIds = [];
  try {
    const company = await db.company.create({
      data: {
        name: `OCR-01 partial-result ${marker}`,
        kennitala: `101010${String(randomInt(1000, 10000))}`,
        address: 'Local test',
        phone: '0',
        email: `${marker}@example.invalid`,
        contact: 'Local test',
        receiptEntryMode: 'AI',
        vatRegistered: false,
      },
    });
    companyId = company.id;

    const partial = await db.receipt.create({
      data: {
        companyId,
        description: 'Ólesið fylgiskjal',
        amount: 0,
        fileName: `2026120900000-${marker}-partial.pdf`,
        storagePath: `${companyId}/ocr01/${marker}/partial.pdf`,
        status: 'NEEDS_ATTENTION',
        lastAnalyzedAt: new Date(),
        processingVersion: 'intake-version',
      },
    });
    receiptIds.push(partial.id);

    const completed = await db.receipt.create({
      data: {
        companyId,
        description: 'Vistað OCR-próf',
        amount: 6779,
        fileName: `2026120900000-${marker}-completed.pdf`,
        storagePath: `${companyId}/ocr01/${marker}/completed.pdf`,
        status: 'NEEDS_ATTENTION',
        lastAnalyzedAt: new Date(),
        merchantName: 'Nova hf.',
        aiDate: new Date('2026-07-31T12:00:00Z'),
        aiAmount: 6779,
        ocrStatus: 'Lesið án AI',
        ocrText: 'Persisted OCR result',
        documentCount: 1,
        processingVersion: 'intake-version',
        aiDetectedDocuments: {
          create: {
            merchantName: 'Nova hf.',
            date: new Date('2026-07-31T12:00:00Z'),
            totalAmount: 6779,
            receiptNumber: 'OCR01-F',
            summary: 'Persisted OCR result',
          },
        },
      },
    });
    receiptIds.push(completed.id);

    const unread = await db.receipt.findMany({
      where: unreadReceiptWhere(companyId),
      select: { id: true },
    });
    const unreadIds = new Set(unread.map(receipt => receipt.id));
    const manualReceipts = await db.receipt.findMany({
      where: {
        companyId,
        status: { not: 'APPROVED' },
        aiDetectedDocuments: { none: {} },
      },
      select: { id: true },
    });
    const visibleManualIds = manualReceipts
      .filter(receipt => !unreadIds.has(receipt.id))
      .map(receipt => receipt.id);
    const pendingDocuments = await db.aiDetectedDocument.findMany({
      where: {
        receipt: { companyId, status: { not: 'APPROVED' } },
        approvedAt: null,
        voucherNumber: null,
        disposedAt: null,
        disposition: null,
      },
      select: { receiptId: true, merchantName: true, totalAmount: true },
    });

    assert.ok(unreadIds.has(partial.id), 'timestamp without result returns to unread eligibility');
    assert.equal(unreadIds.has(completed.id), false, 'saved read result is not eligible for another read');
    assert.equal(visibleManualIds.includes(partial.id), false, 'partial receipt is not duplicated in the manual worklist');
    assert.equal(pendingDocuments.filter(document => document.receiptId === completed.id).length, 1);
    assert.deepEqual(
      pendingDocuments.filter(document => document.receiptId === completed.id).map(document => [document.merchantName, document.totalAmount]),
      [['Nova hf.', 6779]],
    );
    console.log(JSON.stringify({
      status: 'PASS',
      checks: [
        'timestamp-only partial result is batch-eligible',
        'completed OCR result is preserved and excluded',
        'partial receipt is excluded from duplicate manual listing',
        'completed document retains merchant and amount',
      ],
    }));
  } finally {
    if (receiptIds.length) {
      await db.aiDetectedDocument.deleteMany({ where: { receiptId: { in: receiptIds } } });
      await db.receipt.deleteMany({ where: { id: { in: receiptIds } } });
    }
    if (companyId) await db.company.delete({ where: { id: companyId } });
  }
}

main().catch(error => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
}).finally(async () => {
  await db.$disconnect();
});
