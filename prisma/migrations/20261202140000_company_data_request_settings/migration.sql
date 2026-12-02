BEGIN;

CREATE TABLE public."CompanyDataRequestSettings" (
    "companyId" INTEGER NOT NULL,
    "recipientUserId" INTEGER,
    "vatChecklist" TEXT NOT NULL DEFAULT '',
    "payrollChecklist" TEXT NOT NULL DEFAULT '',
    "annualChecklist" TEXT NOT NULL DEFAULT '',
    "otherChecklist" TEXT NOT NULL DEFAULT '',
    "automaticReminders" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyDataRequestSettings_pkey"
        PRIMARY KEY ("companyId"),

    CONSTRAINT "CompanyDataRequestSettings_companyId_fkey"
        FOREIGN KEY ("companyId")
        REFERENCES public."Company"("id")
        ON DELETE CASCADE
        ON UPDATE CASCADE
);

ALTER TABLE public."CompanyDataRequestSettings"
    ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."CompanyDataRequestSettings"
    FROM PUBLIC;

COMMIT;
