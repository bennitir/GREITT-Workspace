BEGIN;

ALTER TABLE public."CompanyMessage"
    ADD COLUMN "emailDeliveryStatus" TEXT NOT NULL DEFAULT 'NOT_REQUESTED',
    ADD COLUMN "emailRecipient" TEXT,
    ADD COLUMN "emailProviderMessageId" TEXT,
    ADD COLUMN "emailAttemptedAt" TIMESTAMP(3),
    ADD COLUMN "emailAcceptedAt" TIMESTAMP(3),
    ADD COLUMN "emailError" TEXT;

COMMIT;
