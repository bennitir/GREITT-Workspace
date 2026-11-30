/** A reviewed bank expense uses the existing classification's canonical source.
 * Receipt IDs are supporting evidence, never additional amounts or postings. */
export const HOUSEHOLD_PAYMENT_METHODS = ['UNKNOWN', 'CARD', 'BANK_TRANSFER', 'CASH'] as const;
export type HouseholdPaymentMethod = typeof HOUSEHOLD_PAYMENT_METHODS[number];
export type HouseholdExpenseInput = {
  accountId: number;
  paymentMethod: HouseholdPaymentMethod;
  reason?: string;
  receiptId?: number | null;
};
export type HouseholdExpense = {
  version: 'household-expense-v1';
  accountId: number;
  accountNumber: string;
  accountName: string;
  paymentMethod: HouseholdPaymentMethod;
  receiptIds: number[];
  amount: string;
};

/** Read the exact absolute expense amount from a negative bank movement. */
export function householdExpenseAmount(raw: string): string | null {
  const match = /^-(\d+)(?:\.(\d+))?$/.exec(raw);
  if (!match) return null;
  const whole = match[1].replace(/^0+(?=\d)/, '');
  const fraction = (match[2] ?? '').replace(/0+$/, '');
  if (fraction.length > 2 || (whole === '0' && !fraction)) return null;
  return whole + (fraction ? '.' + fraction : '');
}

export function hasHouseholdExpenseMetadata(metadata: unknown): boolean {
  return !!metadata && typeof metadata === 'object' && !Array.isArray(metadata) &&
    Object.prototype.hasOwnProperty.call(metadata, 'householdExpense');
}

export function householdExpenseFromMetadata(metadata: unknown): HouseholdExpense | null {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) return null;
  const raw = (metadata as Record<string, unknown>).householdExpense;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>;
  if (value.version !== 'household-expense-v1' ||
      !Number.isSafeInteger(value.accountId) || Number(value.accountId) <= 0 ||
      typeof value.accountNumber !== 'string' || typeof value.accountName !== 'string' ||
      !HOUSEHOLD_PAYMENT_METHODS.includes(value.paymentMethod as HouseholdPaymentMethod) ||
      typeof value.amount !== 'string' || householdExpenseAmount('-' + value.amount) !== value.amount ||
      !Array.isArray(value.receiptIds) || value.receiptIds.some(id => !Number.isSafeInteger(id) || id <= 0)) return null;
  return { version: 'household-expense-v1', accountId: Number(value.accountId),
    accountNumber: value.accountNumber, accountName: value.accountName,
    paymentMethod: value.paymentMethod as HouseholdPaymentMethod,
    receiptIds: [...new Set(value.receiptIds as number[])], amount: value.amount };
}
