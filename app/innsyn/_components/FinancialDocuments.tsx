import Link from "next/link";
import { getCompanyAccess } from "@/lib/core/access-control";
import { formatNumber } from "@/lib/locale";
import { prisma } from "@/lib/prisma";
import { formatReadingDate } from "@/lib/receipts/reading/core";

const assets = ["ASSET", "PROPERTY", "VEHICLE", "LOAN"];

// Source observations only. Never sum snapshots or feed them to booked expenses.
export async function FinancialDocuments({ companyId }: { companyId: number }) {
  const access = await getCompanyAccess(companyId);
  if (!access.allowed) return null;
  const entity = { companyId, status: "ACTIVE", entityType: { in: assets } };
  const documents = await prisma.aiDetectedDocument.findMany({
    where: {
      receipt: { companyId }, duplicateMarkedAt: null,
      OR: [
        { disposition: "INSIGHT_ONLY" },
        { disposition: null, OR: [
          { insightFacts: { some: { companyId, factType: "LOAN_BALANCE" } } },
          { entityLinks: { some: { entity } } },
        ] },
      ],
    },
    orderBy: { id: "desc" }, take: 30,
    select: {
      id: true, receiptId: true, merchantName: true, disposition: true, totalAmount: true,
      date: true, receiptNumber: true,
      entityLinks: { where: { entity }, select: { entity: { select: { name: true } } } },
      insightFacts: {
        where: { companyId, factType: { in: ["LOAN_BALANCE", "LOAN_DUE_DATE", "LOAN_INSTALLMENT_REFERENCE"] } },
        select: { factType: true, label: true, numberValue: true, dateValue: true, textValue: true },
      },
    },
  });
  if (!documents.length) return null;
  return (
    <section id="fjarmal-skjal" className="mt-6 rounded-2xl border bg-white p-5">
      <h2 className="text-xl font-bold">Eignir og skuldir · gögn úr fylgiskjölum</h2>
      <p className="mt-1 text-sm text-slate-600">
        Síðustu 30 skjöl um eignir og skuldir eða varðveitt fyrir Innsýn.
        Staða samkvæmt hverju skjali. Fjárhæð á seðli staðfestir ekki greiðslu.
      </p>
      <ul className="mt-3 divide-y">
        {documents.map(d => {
          const balance = d.insightFacts.find(f => f.factType === "LOAN_BALANCE");
          const due = d.insightFacts.find(f => f.factType === "LOAN_DUE_DATE")?.dateValue;
          const sequence = d.insightFacts.find(f => f.factType === "LOAN_INSTALLMENT_REFERENCE")?.textValue;
          return (
            <li key={d.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
              <div>
                <Link className="font-semibold text-indigo-800 underline" href={`/fylgiskjol/${d.receiptId}?document=${d.id}`}>
                  #{d.receiptId} · {d.merchantName || "Fylgiskjal"} {d.receiptNumber}
                </Link>
                <p>{[...new Set(d.entityLinks.map(l => l.entity.name)), sequence,
                  due ? "Gjalddagi " + formatReadingDate(due) : formatReadingDate(d.date),
                  d.disposition === "INSIGHT_ONLY" && "Varðveitt án bókunar"].filter(Boolean).join(" · ")}</p>
              </div>
              <div className="text-right tabular-nums">
                {balance?.numberValue != null && <p className="font-semibold">{balance.label} {formatNumber(Number(balance.numberValue))} kr.</p>}
                {d.totalAmount != null && <p>Fjárhæð skjals {formatNumber(d.totalAmount)} kr.</p>}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
