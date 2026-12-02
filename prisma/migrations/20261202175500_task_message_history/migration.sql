BEGIN;

ALTER TABLE public."CompanyMessage"
    ADD COLUMN "taskId" INTEGER,
    ADD COLUMN "requestKind" TEXT,
    ADD COLUMN "requestKey" TEXT;

CREATE UNIQUE INDEX "CompanyTask_id_companyId_key"
    ON public."CompanyTask"("id", "companyId");

CREATE UNIQUE INDEX "CompanyMessage_requestKey_key"
    ON public."CompanyMessage"("requestKey");

CREATE INDEX "CompanyMessage_companyId_taskId_createdAt_idx"
    ON public."CompanyMessage"(
        "companyId", "taskId", "createdAt"
    );

ALTER TABLE public."CompanyMessage"
    ADD CONSTRAINT "CompanyMessage_taskId_companyId_fkey"
    FOREIGN KEY ("taskId", "companyId")
    REFERENCES public."CompanyTask"("id", "companyId")
    ON DELETE RESTRICT
    ON UPDATE CASCADE;

COMMIT;
