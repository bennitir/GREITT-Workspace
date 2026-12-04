"use client";
import { useState } from "react";
import { changeAccountingRule, getDocumentAccountingRules, learnExistingReviewedDocumentRules } from "@/app/actions/accountingRuleActions";
import { ruleRecord } from "@/lib/receipts/confirmed-rules";
type Rule = Awaited<ReturnType<typeof getDocumentAccountingRules>>[number];
const labels: Record<string, string> = { COST_ACCOUNT: "Kostnaðarreikningur", EXPENSE_ACCOUNT: "Kostnaðarreikningur (eldra mynstur)",
  FINANCE_EXPENSE_ACCOUNT: "Fjármagnsgjald", VAT_TREATMENT: "VSK-meðferð", VAT_DEDUCTION: "Frádráttarhlutfall", SETTLEMENT_ACCOUNT: "Greiðslumótreikningur" };
function describe(value: unknown) {
  const v = ruleRecord(value);
  return [v.account ?? v.accountNumber, v.percent != null ? `${v.percent}% frádráttur` : null,
    v.rate != null ? `${v.rate}% VSK` : null,
    v.nonDeductibleAccount ? `ófrádráttarbær VSK á ${v.nonDeductibleAccount}` : null].filter(Boolean).join(" · ");
}
function ReuseDetails({ value }: { value: string }) {
  const data = ruleRecord(JSON.parse(value));
  const decisions = Array.isArray(data.decisions) ? data.decisions.map(ruleRecord) : [];
  const sources = Array.isArray(data.recurringSources) ? data.recurringSources.map(ruleRecord) : [];
  return <div className="my-2 text-sm">
    <p>{data.method === "CONFIRMED_DECISIONS" ? "Tillaga úr aðskildum reglum bókara." : data.method === "EXACT_TEMPLATE" ? "Endurnýtt bókunarsnið með sömu fjárhæðum." : "Tillaga að reikningslyklum."}</p>
    <p>{data.vatStatus === "RULE_APPLIED" ? "VSK og frádráttarhlutfall reiknuð samkvæmt staðfestri reglu." : "VSK-meðferð bíður yfirferðar bókara."}</p>
    {decisions.map((d, i) => <p key={i}>{labels[String(d.role)] ?? String(d.role)}: {describe(d.value)} · regla #{String(d.id)}, atvik #{String(d.evidenceId)}, notandi {String(d.userId ?? "óskráður")}
      {d.sourceReceiptId && d.sourceDocumentId ? <> · <a className="underline" href={`/fylgiskjol/${d.sourceReceiptId}?document=${d.sourceDocumentId}`}>Skoða heimild</a></> : null}</p>)}
    {sources.map((s, i) => <p key={i}>Heimild: {String(s.receiptNumber ?? "án reikningsnúmers")}
      {s.receiptId && s.documentId ? <> · <a className="underline" href={`/fylgiskjol/${s.receiptId}?document=${s.documentId}`}>#{String(s.receiptId)} / {String(s.documentId)}</a></> : null}</p>)}
  </div>;
}

export default function AccountingRuleDetails({ documentId, reviewed, provenance }: { documentId: number; reviewed: boolean; provenance: string | null }) {
  const [rules, setRules] = useState<Rule[] | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function run(action: () => Promise<unknown>) {
    setBusy(true); setMessage("");
    try { await action(); setRules(await getDocumentAccountingRules(documentId)); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Aðgerð mistókst."); }
    finally { setBusy(false); }
  }
  return <details className="my-3 rounded border p-3">
    <summary>Þekking bókara og uppruni tillögu</summary>
    <p className="my-2 text-sm">Reglur gefa tillögur. Bókari staðfestir lokaákvörðun. Breyting á reglu breytir ekki eldri bókunum.</p>
    {provenance && <ReuseDetails value={provenance} />}
    <button type="button" disabled={busy} onClick={() => run(async () => {})} className="my-2 rounded border px-3 py-1">Sækja viðeigandi reglur</button>
    {reviewed && <button type="button" disabled={busy} className="ml-2 rounded border px-3 py-1" onClick={() => run(async () => {
      const result = await learnExistingReviewedDocumentRules(documentId);
      setMessage(`${result.count} ákvarðanir skráðar úr varðveittri yfirferð. Ófullnægjandi eða afturkallaðar reglur eru ekki virkjaðar.`);
    })}>Læra reglur úr þessari yfirferð</button>}
    <p role="status">{message}</p>
    {rules?.length === 0 && <p>Engar varðveittar reglur fundust fyrir þessar vörulínur.</p>}
    {rules?.map(rule => <form key={`${rule.id}:${rule.updatedAt}`} className="my-3 space-y-2 rounded border p-3" onSubmit={event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const action = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "REVOKE" ? "REVOKE" : "CORRECT";
      void run(() => changeAccountingRule({ id: rule.id, updatedAt: rule.updatedAt, action,
        account: String(data.get("account") ?? ""), percent: Number(data.get("percent")),
        nonDeductibleAccount: String(data.get("nonDeductibleAccount") ?? ""), reason: String(data.get("reason") ?? "") }));
    }}>
      <p><strong>#{rule.id} · {labels[rule.role] ?? rule.role}</strong> · {rule.status}</p>
      <p className="break-all text-xs">Forsendur: {rule.key}</p>
      {rule.legacy && <p className="text-sm">Eldra mynstur. Upprunagögn varðveitt; ekki sjálfvirkt leiðrétt.</p>}
      {rule.needsLineReview && <p className="text-amber-900">Línutenging þarfnast yfirferðar. Mynstrið er ekki notað sjálfvirkt þótt eldri staða þess sé ACTIVE.</p>}
      {rule.role === "VAT_DEDUCTION" ? <>
        <label className="block">Frádráttarhlutfall (%) <input name="percent" type="number" min="0" max="100" step="0.01" defaultValue={String(rule.value.percent ?? "")} className="border p-1" /></label>
        <label className="block">Reikningur ófrádráttarbærs VSK <input name="nonDeductibleAccount" defaultValue={String(rule.value.nonDeductibleAccount ?? "")} className="border p-1" /></label>
      </> : <label className="block">Reikningslykill <input name="account" defaultValue={String(rule.value.account ?? "")} className="border p-1" /></label>}
      {rule.value.rate != null && <p>VSK-hlutfall: {String(rule.value.rate)}%</p>}
      <label className="block">Ástæða breytingar <input name="reason" required maxLength={1000} className="border p-1" /></label>
      <button disabled={busy} type="submit" value="CORRECT" className="mr-2 rounded border p-2">Staðfesta leiðréttingu reglu</button>
      <button disabled={busy || rule.status === "REVOKED"} type="submit" value="REVOKE" className="rounded border p-2">Afturkalla reglu</button>
      <details><summary>Kennsluatvik (nýjustu 20)</summary>{rule.evidence.map(e => <div key={e.id} className="my-2 border-t text-sm">
        <p>Atvik #{e.id} · {e.action === "DERIVED_FROM_BOOKED" ? "Regla dregin af varðveittri lokabókun" : e.action} · notandi {e.userId ?? "óskráður"} · skráð {e.createdAt}</p>
        {e.receiptId && e.documentId && <a className="underline" href={`/fylgiskjol/${e.receiptId}?document=${e.documentId}`}>Skoða heimild #{e.receiptId} / {e.documentId}</a>}
        <p>{describe(ruleRecord(JSON.parse(e.data)).value ?? JSON.parse(e.data))}</p>
        {ruleRecord(JSON.parse(e.data)).reason ? <p>Ástæða: {String(ruleRecord(JSON.parse(e.data)).reason)}</p> : null}
        {(() => {
          const sources = ruleRecord(JSON.parse(e.data)).historicalSources;
          return Array.isArray(sources) ? sources.map((raw, i) => {
            const s = ruleRecord(raw);
            return <p key={i}>Bókunaratburður #{String(s.bookAuditId)} · notandi {String(s.userId)} · bókað {String(s.approvedAt)}
              {s.vatAuditId != null ? ` · VSK-staðfesting #${s.vatAuditId}` : ""} · <a className="underline" href={`/fylgiskjol/${s.receiptId}?document=${s.documentId}`}>Skoða heimild</a></p>;
          }) : null;
        })()}
      </div>)}</details>
    </form>)}
  </details>;
}
