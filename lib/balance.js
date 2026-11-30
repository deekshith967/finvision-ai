// Pure helpers for account balance math, kept free of imports so they can be
// unit-tested with `node --test`.

const round2 = (value) => Math.round(value * 100) / 100;

/** Effect of a transaction on its account's balance: expenses are negative. */
export function signedAmount(type, amount) {
  return type === "EXPENSE" ? -Number(amount) : Number(amount);
}

/**
 * Balance changes needed when a transaction is edited.
 *
 * Reverses the original transaction on its original account and applies the
 * updated transaction on its (possibly different) account. Returns a map of
 * accountId -> amount to increment by. Accounts with no net change are left out.
 *
 * @param {{ accountId: string, type: "INCOME" | "EXPENSE", amount: number }} original
 * @param {{ accountId: string, type: "INCOME" | "EXPENSE", amount: number }} updated
 * @returns {Record<string, number>}
 */
export function getBalanceAdjustments(original, updated) {
  const adjustments = {};

  adjustments[original.accountId] = -signedAmount(original.type, original.amount);
  adjustments[updated.accountId] =
    (adjustments[updated.accountId] || 0) +
    signedAmount(updated.type, updated.amount);

  for (const [accountId, change] of Object.entries(adjustments)) {
    const rounded = round2(change);
    if (rounded === 0) delete adjustments[accountId];
    else adjustments[accountId] = rounded;
  }

  return adjustments;
}
