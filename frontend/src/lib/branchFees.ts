import { DONATION_CURRENCIES, type Currency } from "../types/donation";
import type { MembershipFees, MembershipPaymentKind } from "../types/membership";
import type { BranchInput } from "../hooks/useAdminBranches";

export const FEE_KINDS: MembershipPaymentKind[] = ["REGISTRATION", "MONTHLY"];

/** Fees being edited, as typed in the inputs. */
export type FeesDraft = Record<MembershipPaymentKind, Record<Currency, string>>;

export function feesToDraft(fees: MembershipFees): FeesDraft {
  const draft = {} as FeesDraft;
  for (const kind of FEE_KINDS) {
    draft[kind] = {} as Record<Currency, string>;
    for (const c of DONATION_CURRENCIES) draft[kind][c] = String(fees[kind][c]);
  }
  return draft;
}

/** Fields of PUT /branches/:id, e.g. registration_fee_mga. */
export function draftToInput(draft: FeesDraft): Partial<BranchInput> {
  const input: Record<string, number> = {};
  for (const kind of FEE_KINDS) {
    for (const c of DONATION_CURRENCIES) input[`${kind.toLowerCase()}_fee_${c.toLowerCase()}`] = Number(draft[kind][c]);
  }
  return input as Partial<BranchInput>;
}
