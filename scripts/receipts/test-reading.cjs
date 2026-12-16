// One offline regression entry point. No database, AI, network, migrations or source receipts.
const { spawnSync } = require('node:child_process');
const { resolve } = require('node:path');
const suites = [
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
