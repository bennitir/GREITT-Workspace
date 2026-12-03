import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../app/generated/prisma/client";
import { assertSafeVercelPreviewEnvironment } from "./core/preview-environment";
import { prismaPgConnectionOptions } from "./core/verified-database-tls";
import { cookies } from "next/headers";
import { previewRlsEnabled } from "./core/preview-runtime";
import { previewScopedClient } from "./core/preview-scoped-client";

assertSafeVercelPreviewEnvironment();
const adapter = new PrismaPg(prismaPgConnectionOptions());

const globalForPrisma = globalThis as unknown as {
  prismaV11: PrismaClient | undefined;
};

const basePrisma =
  globalForPrisma.prismaV11 ??
  new PrismaClient({
    adapter,
    ...(previewRlsEnabled() ? { omit: { user: { passwordHash: true } } } : {}),
  });

globalForPrisma.prismaV11 = basePrisma;

export const prisma = previewRlsEnabled()
  ? previewScopedClient(basePrisma, async () => {
      const store = await cookies();
      const companyId = Number(store.get("activeCompanyId")?.value);
      return {
        sessionToken: store.get("sessionToken")?.value ?? "",
        companyId: Number.isSafeInteger(companyId) && companyId > 0 ? companyId : null,
      };
    })
  : basePrisma;
