import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isAxiosError } from "axios";
import { AlertCircle, MapPin, Phone, User } from "lucide-react";
import { Button } from "../ui/Button";
import { HoneypotField } from "../ui/HoneypotField";
import { Field, Spinner } from "./donationUi";
import { fieldClass } from "./donationConstants";
import { useDeclareCashDonation } from "../../hooks/useDonations";
import { useBranch, useBranches } from "../../hooks/useBranches";
import { formatAmount, type Currency, type DonationReceipt } from "../../types/donation";

interface CashStepProps {
  amount: number;
  currency: Currency;
  /** Branch the donation goes to; without one (donation to the association), the donor picks where to bring the cash. */
  branchId?: number;
  onSuccess: (receipt: DonationReceipt, branchName: string) => void;
}

/**
 * Cash donation: the donor announces it and hands the money over at a branch. The donation stays
 * "to verify" until that branch's admin confirms the cash was received (thank-you email then).
 */
export function CashStep({ amount, currency, branchId, onSuccess }: CashStepProps) {
  const { t } = useTranslation();
  const { data: branches } = useBranches();
  const [chosenId, setChosenId] = useState("");
  const targetId = branchId ?? (chosenId ? Number(chosenId) : undefined);
  const { data: branch } = useBranch(targetId);

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const declare = useDeclareCashDonation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!targetId) return;
    try {
      const receipt = await declare.mutateAsync({
        branchId: targetId,
        currency,
        amount,
        donorEmail: email,
        donorName: name.trim(),
        donorPhone: phone.trim(),
        website,
      });
      onSuccess(receipt, branch?.cityName ?? "");
    } catch (err) {
      const status = isAxiosError(err) ? err.response?.status : undefined;
      setSubmitError(t(status === 429 ? "donation.cash_error_too_many" : "donation.error"));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="relative space-y-6">
      <HoneypotField value={website} onChange={setWebsite} />

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          {t("donation.cash_where_title", { amount: formatAmount(amount, currency) })}
        </h3>

        {branchId === undefined && (
          <Field label={t("donation.cash_branch")} htmlFor="cash-branch">
            <select
              id="cash-branch"
              required
              value={chosenId}
              onChange={(e) => setChosenId(e.target.value)}
              className={fieldClass}
            >
              <option value="">{t("donation.cash_branch_placeholder")}</option>
              {branches?.items.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.cityName} — {b.country}
                </option>
              ))}
            </select>
          </Field>
        )}

        {branch && (
          <dl className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800/60">
            <dt className="sr-only">{t("donation.cash_branch")}</dt>
            <dd className="font-semibold text-slate-900 dark:text-white">CEM — {branch.cityName}</dd>
            {branch.address && <Detail icon={MapPin}>{branch.address}</Detail>}
            {branch.contactName && <Detail icon={User}>{branch.contactName}</Detail>}
            {branch.contactPhone && (
              <Detail icon={Phone}>
                <a href={`tel:${branch.contactPhone.replace(/\s/g, "")}`} className="font-mono hover:underline">
                  {branch.contactPhone}
                </a>
              </Detail>
            )}
            {!branch.address && !branch.contactPhone && (
              <p className="text-xs text-slate-500 dark:text-slate-400">{t("donation.cash_no_details")}</p>
            )}
          </dl>
        )}

        <p className="text-xs text-slate-500 dark:text-slate-400">{t("donation.cash_how")}</p>
      </section>

      <section className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={t("donation.email_label")} htmlFor="cash-email" hint={t("donation.cash_email_hint")}>
            <input
              id="cash-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("auth.email_placeholder")}
              className={fieldClass}
            />
          </Field>
          <Field label={t("donation.name_label")} htmlFor="cash-name" optional>
            <input id="cash-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={fieldClass} />
          </Field>
        </div>
        <Field label={t("donation.cash_phone")} htmlFor="cash-phone" optional>
          <input
            id="cash-phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            maxLength={30}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="034 12 345 67"
            className={fieldClass}
          />
        </Field>
      </section>

      {submitError && (
        <div role="alert" className="flex gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>{submitError}</span>
        </div>
      )}

      <Button type="submit" variant="secondary" size="lg" className="w-full justify-center" disabled={declare.isPending || !targetId}>
        {declare.isPending ? (
          <>
            <Spinner className="h-4 w-4" /> {t("donation.processing")}
          </>
        ) : (
          t("donation.cash_submit")
        )}
      </Button>
    </form>
  );
}

function Detail({ icon: Icon, children }: { icon: typeof MapPin; children: React.ReactNode }) {
  return (
    <dd className="flex items-start gap-2 text-slate-600 dark:text-slate-300">
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden />
      <span>{children}</span>
    </dd>
  );
}
