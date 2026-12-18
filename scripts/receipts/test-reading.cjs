// One offline regression entry point. No database, AI, network, migrations or source receipts.
const { spawnSync } = require('node:child_process');
const { resolve } = require('node:path');
const suites = [
  'lib/receipts/reading/les06.test.ts',
  'scripts/rebuild-historical-decisions.test.cjs',
  'scripts/confirmed-accounting-rules.test.cjs',
  'lib/core/bookkeeping-lifecycle-contract.test.ts',
  'lib/receipts/review-auxiliary.test.ts',
  'lib/receipts/recurring-booking.test.ts',
  'lib/receipts/isk-rounding.test.ts',
  'lib/core/bookkeeping-review-content-revision-contract.test.ts',
  'lib/receipts/reading/les05.test.ts',
  'lib/receipts/olis.test.ts',
  'lib/receipts/reading/reading.test.ts',
  'lib/receipts/reading/field-evidence.test.ts',
  'lib/receipts/reading/layout.test.ts',
  'lib/receipts/reading/review.test.ts',
  'lib/receipts/reading/knowledge.test.ts',
  'lib/receipts/reading/review-fields.test.ts',
  'lib/receipts/ingestion-pos-receipt.test.ts',
  'lib/receipts/ingestion-labeled-purchase-lines.test.ts',
  'lib/receipts/confirmed-rules.test.ts',
];
const result = spawnSync(process.execPath, ['--import', 'tsx', '--test', ...suites], {
  cwd: resolve(__dirname, '../..'), stdio: 'inherit', windowsHide: true,
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
