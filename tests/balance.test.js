import { test } from "node:test";
import assert from "node:assert/strict";

import { getBalanceAdjustments, signedAmount } from "../lib/balance.js";

test("signedAmount: expenses reduce the balance, income increases it", () => {
  assert.equal(signedAmount("EXPENSE", 25), -25);
  assert.equal(signedAmount("INCOME", 25), 25);
});

test("same account, amount changed: only the difference is applied", () => {
  const result = getBalanceAdjustments(
    { accountId: "a", type: "EXPENSE", amount: 50 },
    { accountId: "a", type: "EXPENSE", amount: 80 }
  );
  assert.deepEqual(result, { a: -30 });
});

test("same account, expense changed to income", () => {
  const result = getBalanceAdjustments(
    { accountId: "a", type: "EXPENSE", amount: 40 },
    { accountId: "a", type: "INCOME", amount: 40 }
  );
  assert.deepEqual(result, { a: 80 });
});

test("same account, nothing changed: no balance updates", () => {
  const result = getBalanceAdjustments(
    { accountId: "a", type: "INCOME", amount: 100 },
    { accountId: "a", type: "INCOME", amount: 100 }
  );
  assert.deepEqual(result, {});
});

test("expense moved to another account: old account refunded, new account charged", () => {
  const result = getBalanceAdjustments(
    { accountId: "old", type: "EXPENSE", amount: 60 },
    { accountId: "new", type: "EXPENSE", amount: 60 }
  );
  assert.deepEqual(result, { old: 60, new: -60 });
});

test("income moved to another account with a new amount", () => {
  const result = getBalanceAdjustments(
    { accountId: "old", type: "INCOME", amount: 1000 },
    { accountId: "new", type: "INCOME", amount: 1200 }
  );
  assert.deepEqual(result, { old: -1000, new: 1200 });
});

test("moved and changed type: both sides use their own type", () => {
  const result = getBalanceAdjustments(
    { accountId: "old", type: "INCOME", amount: 30 },
    { accountId: "new", type: "EXPENSE", amount: 45 }
  );
  assert.deepEqual(result, { old: -30, new: -45 });
});

test("decimal amounts are rounded to cents (no floating-point drift)", () => {
  const result = getBalanceAdjustments(
    { accountId: "a", type: "EXPENSE", amount: 0.1 },
    { accountId: "a", type: "EXPENSE", amount: 0.3 }
  );
  assert.deepEqual(result, { a: -0.2 });
});
