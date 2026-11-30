"use client";

import { formatNumber } from "@/app/banki/_lib/formatting/numbers";

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { HouseholdExpense, HouseholdExpenseInput } from '@/lib/financial-reconciliation/household-expense';
import type { VisualDocumentHit } from '../../_lib/visual-reconciliation';
import { confirmHouseholdExpenseAction, clearHouseholdExpenseAction, attachHouseholdExpenseReceiptAction } from './household-expense-actions';
import { searchVisualDocuments } from './document-search-actions';

export type HouseholdExpenseCategory = { id: number; number: string; name: string };
export type HouseholdExpenseReview = {
  canConfirm: boolean;
  canEdit: boolean;
  categories: HouseholdExpenseCategory[];
  saved: { bankTransactionId: number; expense: HouseholdExpense; confirmedAt: string }[];
};

const labels = {
  is: { title: 'Heimilisútgjöld', help: 'Veldu fyrirliggjandi útgjaldaflokk og staðfestu. Bankafærslan er frumgagnið; fylgiskjal má bæta við síðar. Engin VSK-meðferð eða sjálfvirk bókun.',
    category: 'Útgjaldaflokkur', choose: 'Veldu flokk', method: 'Greiðslumáti', UNKNOWN: 'Óþekktur', CARD: 'Kort', BANK_TRANSFER: 'Bankamillifærsla', CASH: 'Reiðufé',
    confirm: 'Staðfesta heimilisútgjöld', correct: 'Staðfesta leiðréttingu', undo: 'Afturkalla staðfestingu', reason: 'Ástæða leiðréttingar eða afturköllunar (8–500 stafir)',
    saved: 'Heimilisútgjöld staðfest', savedHelp: 'Ein staðfest útgjaldaflokkun er tengd bankafærslunni. Að bæta fylgiskjali við stofnar ekki önnur útgjöld.',
    search: 'Leita að fylgiskjali', searchHelp: 'Leitaðu eftir heiti, númeri eða fjárhæð í fyrirliggjandi skjalasafni.', attach: 'Bæta við þessa færslu', receipts: 'Tengd fylgiskjöl',
    noHits: 'Engin fylgiskjöl fundust.', noCategories: 'Enginn virkur útgjaldaflokkur er skráður. Skráðu flokk í reikningslyklum fyrirtækisins.',
    busy: 'Vista…', done: 'Aðgerð skráð. Uppfæri yfirlit…', failed: 'Aðgerð tókst ekki. Endurhlaðið yfirlitið og athugið stöðuna áður en reynt er aftur.',
    readOnly: 'Vistun heimilisútgjalda er ekki tiltæk í þessu umhverfi eða með þessum aðgangi.',
    modeRequired: 'Ný staðfesting krefst þess að „Aðeins einkafjármál / heimili“ sé valið í fyrirtækjastillingum.',
  },
  en: { title: 'Household expenses', help: 'Choose an existing expense category and confirm. The bank entry is the original evidence; a receipt can be added later. No VAT treatment or automatic posting.',
    category: 'Expense category', choose: 'Choose a category', method: 'Payment method', UNKNOWN: 'Unknown', CARD: 'Card', BANK_TRANSFER: 'Bank transfer', CASH: 'Cash',
    confirm: 'Confirm household expense', correct: 'Confirm correction', undo: 'Undo confirmation', reason: 'Reason for correction or undo (8–500 characters)',
    saved: 'Household expense confirmed', savedHelp: 'One confirmed expense classification is linked to this bank entry. Adding a receipt does not create another expense.',
    search: 'Find a receipt', searchHelp: 'Search existing documents by name, number or amount.', attach: 'Attach to this entry', receipts: 'Linked receipts',
    noHits: 'No receipts found.', noCategories: 'No active expense category exists. Add one in the company chart of accounts.',
    busy: 'Saving…', done: 'Action recorded. Refreshing…', failed: 'The action could not be completed. Reload and check its status before retrying.',
    readOnly: 'Household expense writes are unavailable in this environment or with this access.',
    modeRequired: 'New confirmations require Personal / household only in company settings.',
  },
} as const;

export default function HouseholdExpensePanel({ language, bankAccountId, bankTransactionId, review }: {
  language: string; bankAccountId: number; bankTransactionId: number; review: HouseholdExpenseReview;
}) {
  const t = language === 'is' ? labels.is : labels.en;
  const saved = review.saved.find(row => row.bankTransactionId === bankTransactionId)?.expense;
  const [accountId, setAccountId] = useState(saved?.accountId ? String(saved.accountId) : '');
  const [method, setMethod] = useState<HouseholdExpenseInput['paymentMethod']>(saved?.paymentMethod ?? 'UNKNOWN');
  const [reason, setReason] = useState('');
  const [query, setQuery] = useState('');
  const [documents, setDocuments] = useState<VisualDocumentHit[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const validReason = reason.trim().length >= 8 && reason.trim().length <= 500;
  const selectedCategory = review.categories.some(category => category.id === Number(accountId));

  function write(kind: 'confirm' | 'clear' | 'attach', receiptId?: number) {
    if (pending || !review.canEdit || (kind === 'confirm' && (!review.canConfirm || !selectedCategory || (saved && !validReason))) ||
        (kind === 'clear' && (!saved || !validReason)) || (kind === 'attach' && (!review.canConfirm || !saved || !receiptId))) return;
    setMessage(null);
    startTransition(async () => {
      try {
        const response = kind === 'confirm'
          ? await confirmHouseholdExpenseAction(bankAccountId, bankTransactionId, { accountId: Number(accountId), paymentMethod: method, reason: reason.trim() })
          : kind === 'clear' ? await clearHouseholdExpenseAction(bankAccountId, bankTransactionId, reason.trim())
          : await attachHouseholdExpenseReceiptAction(bankAccountId, bankTransactionId, receiptId!);
        if (!response.ok) { setMessage(t.failed); return; }
        setMessage(t.done); router.refresh();
      } catch { setMessage(t.failed); }
    });
  }

  function search() {
    if (pending || !saved || query.trim().length < 2) return;
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await searchVisualDocuments(bankAccountId, query.trim());
        if (!result.ok) { setMessage(t.failed); return; }
        setDocuments(result.documents);
      } catch { setMessage(t.failed); }
    });
  }

  return <section className="mt-3 rounded-lg border border-teal-300 bg-teal-50 p-3 text-sm" data-testid="household-expense-review">
    <h4 className="font-semibold">{t.title}</h4>
    <p className="mt-1 text-xs">{t.help}</p>
    {saved && <div className="mt-3 rounded border border-emerald-300 bg-white p-3" data-testid="household-expense-saved">
      <strong>{t.saved}</strong>
      <p>{saved.accountNumber} · {saved.accountName} · {(language === 'is' ? formatNumber(Number(saved.amount)) : new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 }).format(Number(saved.amount)))} {language === 'is' ? 'kr.' : 'ISK'}</p>
      <p>{t.method}: {t[saved.paymentMethod]}</p>
      <p className="mt-1 text-xs">{t.savedHelp}</p>
      {saved.receiptIds.length > 0 && <p className="mt-2">{t.receipts}: {saved.receiptIds.map(id => <Link key={id} href={`/fylgiskjol/${id}`} className="mr-3 underline">#{id}</Link>)}</p>}
    </div>}
    {!review.canEdit && <p className="mt-2 text-amber-900">{t.readOnly}</p>}
    {!review.canConfirm && <p className="mt-2 text-amber-900">{t.modeRequired}</p>}
    {review.canConfirm && <>
      <label className="mt-3 block font-medium">{t.category}
        <select value={accountId} onChange={event => setAccountId(event.target.value)} disabled={pending || !review.canEdit}
          className="mt-1 block w-full rounded border bg-white p-2">
          <option value="">{t.choose}</option>
          {saved && !review.categories.some(category => category.id === saved.accountId) && <option value={saved.accountId} disabled>{saved.accountNumber} · {saved.accountName}</option>}
          {review.categories.map(category => <option key={category.id} value={category.id}>{category.number} · {category.name}</option>)}
        </select>
      </label>
      {review.categories.length === 0 && <p className="mt-1 text-amber-900">{t.noCategories}</p>}
      <label className="mt-3 block font-medium">{t.method}
        <select value={method} onChange={event => setMethod(event.target.value as HouseholdExpenseInput['paymentMethod'])} disabled={pending || !review.canEdit}
          className="mt-1 block w-full rounded border bg-white p-2">
          {(['UNKNOWN', 'CARD', 'BANK_TRANSFER', 'CASH'] as const).map(value => <option key={value} value={value}>{t[value]}</option>)}
        </select>
      </label>
    </>}
    {saved && review.canEdit && <label className="mt-3 block font-medium">{t.reason}
      <textarea value={reason} onChange={event => setReason(event.target.value)} maxLength={500} rows={2} disabled={pending}
        className="mt-1 block w-full rounded border bg-white p-2" />
    </label>}
    {review.canConfirm && review.canEdit && <button type="button" onClick={() => write('confirm')}
      disabled={pending || !selectedCategory || (!!saved && !validReason)} className="mt-3 rounded bg-teal-800 px-3 py-2 font-semibold text-white disabled:opacity-50">{pending ? t.busy : saved ? t.correct : t.confirm}</button>}
    {saved && review.canEdit && <>
      <button type="button" onClick={() => write('clear')} disabled={pending || !validReason}
        className="ml-2 mt-3 rounded border border-amber-800 bg-white px-3 py-2 font-semibold text-amber-950 disabled:opacity-50">{t.undo}</button>
      <label className="mt-4 block font-medium">{t.search}
        <input type="search" value={query} onChange={event => setQuery(event.target.value)} disabled={pending} className="mt-1 block w-full rounded border bg-white p-2" />
      </label>
      <p className="mt-1 text-xs">{t.searchHelp}</p>
      <button type="button" onClick={search} disabled={pending || query.trim().length < 2} className="mt-2 rounded border bg-white px-3 py-2 disabled:opacity-50">{t.search}</button>
      {documents?.length === 0 && <p className="mt-2">{t.noHits}</p>}
      {documents && <ul className="mt-2 space-y-2">{documents.map(document => <li key={`${document.receiptId}:${document.documentId}`} className="rounded border bg-white p-2">
        <Link href={`/fylgiskjol/${document.receiptId}`} className="underline">{document.title || `#${document.receiptId}`}</Link>
        <span> · {document.amount ?? '—'} ISK</span>
        <button type="button" onClick={() => write('attach', document.receiptId)} disabled={pending || !review.canConfirm || saved.receiptIds.includes(document.receiptId)}
          className="ml-2 rounded border px-2 py-1 font-semibold disabled:opacity-50">{t.attach}</button>
      </li>)}</ul>}
    </>}
    {message && <p role="status" className="mt-3 rounded border bg-white p-2">{message}</p>}
  </section>;
}
