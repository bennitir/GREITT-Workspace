import type { PrismaClient, Prisma } from "@/app/generated/prisma/client";

export type PreviewScope = { sessionToken: string; companyId: number | null };

/** No connection-global state: every operation, including interactive transactions,
 * sets both existing Preview GUCs on that transaction's own connection. */
export function previewScopedClient(
  client: PrismaClient,
  scope: () => Promise<PreviewScope>,
): PrismaClient {
  async function transaction<T>(
    work: (tx: Prisma.TransactionClient) => Promise<T>,
    options?: { maxWait?: number; timeout?: number; isolationLevel?: Prisma.TransactionIsolationLevel },
  ) {
    const context = await scope();
    return client.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT
        set_config('gloggt.preview_session_token', ${context.sessionToken}, true),
        set_config('gloggt.preview_company_id', ${context.companyId?.toString() ?? ""}, true)`;
      return work(tx);
    }, options);
  }

  // The public type stays Prisma's generated API. Deferred operations are always
  // awaited on the scoped transaction; array transactions cannot preserve this.
  const delegates = new Map<PropertyKey, object>();
  return new Proxy(client, {
    get(target, property) {
      if (property === "$transaction") return (work: unknown, options: Parameters<typeof transaction>[1]) => {
        if (typeof work !== "function") throw new Error("Preview requires an interactive scoped transaction.");
        return transaction(work as (tx: Prisma.TransactionClient) => Promise<unknown>, options);
      };
      if (["$queryRaw", "$executeRaw", "$queryRawUnsafe", "$executeRawUnsafe"].includes(String(property))) {
        return (...args: unknown[]) => transaction(async tx => Reflect.apply(Reflect.get(tx, property), tx, args));
      }
      const value = Reflect.get(target, property);
      if (typeof property === "string" && !property.startsWith("$") && value && typeof value === "object") {
        if (!delegates.has(property)) delegates.set(property, new Proxy(value, {
          get(_delegate, method) {
            return (...args: unknown[]) => transaction(async tx => {
              const delegate = Reflect.get(tx, property);
              return Reflect.apply(Reflect.get(delegate, method), delegate, args);
            });
          },
        }));
        return delegates.get(property);
      }
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}
