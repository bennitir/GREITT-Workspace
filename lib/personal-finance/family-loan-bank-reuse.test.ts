import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateFamilyLoanLedger,
  type FamilyLoanLedgerAccount,
  type FamilyLoanMovement,
} from './family-loan-ledger';

const loan: FamilyLoanLedgerAccount = {
  id: 2,
  companyId: 1,
  parentPersonId: 330,
  childPersonId: 331,
  title: 'A03 TEST',
  linkedInnsynLoanId: null,
  vehicleEntityId: null,
};

function movement(
  id: number,
  kind: FamilyLoanMovement['kind'],
  amountIsk: number,
  bankTransactionId: number | null = null,
  reversalOfId: number | null = null,
): FamilyLoanMovement {
  return {
    id, companyId: 1, loanId: 2, kind, amountIsk,
    effectiveDate: '2026-12-01',
    bankTransactionId, reversalOfId,
    note: 'Synthetic A03 test',
    createdByUserId: 1,
  };
}

const opening = movement(1, 'OPENING_BALANCE', 75000);
const repayment = movement(2, 'REPAYMENT', 20000, 501);
const reversal = movement(3, 'REVERSAL', 20000, null, 2);

function balance(movements: FamilyLoanMovement[]) {
  return calculateFamilyLoanLedger({
    companyId: 1, loans: [loan], movements,
  })[0].outstandingIsk;
}

test('Bank repayment reduces the family balance', () => {
  assert.equal(balance([opening, repayment]), 55000);
});

test('Duplicate active bank allocation is rejected', () => {
  assert.throws(() => balance([
    opening, repayment,
    movement(3, 'REPAYMENT', 20000, 501),
  ]), /FAMILY_LEDGER_BANK_DOUBLE_COUNT/);
});

test('Reversal restores the original balance', () => {
  assert.equal(balance([
    opening, repayment, reversal,
  ]), 75000);
});

test('Reversed bank allocation can be confirmed again', () => {
  assert.equal(balance([
    opening, repayment, reversal,
    movement(4, 'REPAYMENT', 20000, 501),
  ]), 55000);
});
