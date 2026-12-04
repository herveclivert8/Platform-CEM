import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import {
  mapDonationReceipt,
  type CardDonationInput,
  type CashDonationInput,
  type DonationReceipt,
  type DonationReceiptDto,
  type MobileMoneyDeclarationInput,
  type PaymentOptions,
  type PaymentOptionsDto,
} from "../types/donation";

/** Payment methods offered to donors: card (if a provider is active) and configured Mobile Money accounts. */
export function usePaymentOptions() {
  return useQuery<PaymentOptions>({
    queryKey: ["payment-options"],
    queryFn: async () => {
      const { data } = await api.get<PaymentOptionsDto>("/donations/payment-options");
      const bank = data.bank_transfer;
      return {
        card: data.card,
        mobileMoney: data.mobile_money,
        bankTransfer: bank
          ? { holder: bank.holder, bankName: bank.bank_name, accountNumber: bank.account_number, iban: bank.iban, swift: bank.swift }
          : null,
      };
    },
    staleTime: 60_000,
  });
}

/** Pays a donation by card (token from the browser, never the card number). */
export function useCardDonation() {
  return useMutation<DonationReceipt, unknown, CardDonationInput>({
    mutationFn: async (input) => {
      const { data } = await api.post<DonationReceiptDto>("/donations/card", {
        branch_id: input.branchId ?? null,
        currency: input.currency,
        amount: input.amount,
        donor_email: input.donorEmail,
        donor_name: input.donorName || null,
        payment_token: input.paymentToken,
      });
      return mapDonationReceipt(data);
    },
  });
}

/** Announces a cash donation the donor will hand over at a branch (pending until received). */
export function useDeclareCashDonation() {
  return useMutation<DonationReceipt, unknown, CashDonationInput>({
    mutationFn: async (input) => {
      const { data } = await api.post<DonationReceiptDto>("/donations/cash", {
        branch_id: input.branchId,
        currency: input.currency,
        amount: input.amount,
        donor_email: input.donorEmail,
        donor_name: input.donorName || null,
        donor_phone: input.donorPhone || null,
        website: input.website || null,
      });
      return mapDonationReceipt(data);
    },
  });
}

/** Declares a Mobile Money payment the donor already made from their phone. */
export function useDeclareMobileMoneyDonation() {
  return useMutation<DonationReceipt, unknown, MobileMoneyDeclarationInput>({
    mutationFn: async (input) => {
      const { data } = await api.post<DonationReceiptDto>("/donations/mobile-money", {
        branch_id: input.branchId ?? null,
        operator: input.operator,
        sender_phone: input.senderPhone,
        transaction_reference: input.transactionReference,
        amount: input.amount,
        donor_email: input.donorEmail,
        donor_name: input.donorName || null,
        website: input.website || null,
      });
      return mapDonationReceipt(data);
    },
  });
}
