-- CreateEnum
CREATE TYPE "ReceiptAiMode" AS ENUM ('OFF', 'ASK', 'AUTO');

-- AlterTable
ALTER TABLE "CompanyBookkeepingSettings" ADD COLUMN     "receiptAiMode" "ReceiptAiMode" NOT NULL DEFAULT 'OFF',
ADD COLUMN     "receiptAiPolicyVersion" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Receipt" ADD COLUMN     "readingDiagnostic" JSONB;
