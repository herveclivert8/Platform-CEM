import { useTranslation } from "react-i18next";
import { CURRENCY_SYMBOLS, DONATION_CURRENCIES, type Currency } from "../../types/donation";
import type { MembershipPaymentKind } from "../../types/membership";
import { FEE_KINDS, type FeesDraft } from "../../lib/branchFees";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-4 pr-10 text-sm tabular-nums text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

/**
 * Registration fee and monthly fee of a branch, in each currency. Edited by the Super Admin
 * (BranchEditPage) and by the branch admin (MyBranchPage); applies to the next payments only.
 */
export function BranchFeesFields({ value, onChange }: { value: FeesDraft; onChange: (value: FeesDraft) => void }) {
  const { t } = useTranslation();
  const set = (kind: MembershipPaymentKind, currency: Currency, amount: string) =>
    onChange({ ...value, [kind]: { ...value[kind], [currency]: amount } });

  return (
    <fieldset className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
      <legend className="px-1 text-sm font-semibold text-slate-900 dark:text-white">{t("admin.branch_fees.title")}</legend>
      <p className="text-xs text-slate-500 dark:text-slate-400">{t("admin.branch_fees.hint")}</p>
      {FEE_KINDS.map((kind) => (
        <div key={kind}>
          <p className="mb-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">{t(`admin.branch_fees.${kind}`)}</p>
          <div className="grid grid-cols-3 gap-2">
            {DONATION_CURRENCIES.map((c) => (
              <label key={c} className="relative block">
                <span className="sr-only">{`${t(`admin.branch_fees.${kind}`)} (${c})`}</span>
                <input
                  type="number"
                  required
                  inputMode="decimal"
                  // Ariary: no decimals
                  min={c === "MGA" ? 1 : 0.01}
                  step={c === "MGA" ? 1 : 0.01}
                  value={value[kind][c]}
                  onChange={(e) => set(kind, c, e.target.value)}
                  className={inputClass}
                />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-medium text-slate-400">
                  {CURRENCY_SYMBOLS[c]}
                </span>
              </label>
            ))}
          </div>
        </div>
      ))}
    </fieldset>
  );
}
