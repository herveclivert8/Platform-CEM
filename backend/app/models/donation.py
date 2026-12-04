"""
Modèle Donation
Don, éventuellement fléché vers une antenne. Modes de paiement :

- CARD : payé en ligne via le prestataire de carte (app/services/payments.py) ; le don n'est
  créé qu'une fois le paiement accepté, donc directement CONFIRMED.
- MOBILE_MONEY : payé hors du site (MVola, Orange Money, Airtel Money). Le donateur déclare
  son paiement (numéro émetteur + référence reçue par SMS) ; le don est PENDING jusqu'à ce qu'un
  admin retrouve la transaction dans l'historique du compte et le confirme (ou le rejette).

- CASH : espèces. Soit annoncées en ligne par le donateur, qui choisit l'antenne où il les remettra
  (PENDING jusqu'à ce que l'admin de l'antenne confirme les avoir reçues), soit enregistrées
  directement par un admin à la réception (confirmées d'office).

Enregistrés par un admin, confirmés d'office : IN_KIND (matériel) et BANK_TRANSFER
(virement reçu sur le compte bancaire affiché aux donateurs ; les plus anciens dons par virement
datent d'avant la carte et Mobile Money).
"""

import enum
from datetime import datetime

from sqlalchemy import DateTime, Enum, ForeignKey, Numeric, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class DonationStatus(str, enum.Enum):
    PENDING = "PENDING"  # "À vérifier"
    CONFIRMED = "CONFIRMED"
    REJECTED = "REJECTED"


class PaymentMethod(str, enum.Enum):
    CARD = "CARD"
    MOBILE_MONEY = "MOBILE_MONEY"
    BANK_TRANSFER = "BANK_TRANSFER"  # Virement reçu sur le compte bancaire, enregistré par un admin
    CASH = "CASH"  # Espèces : annoncées par le donateur ou enregistrées par un admin
    IN_KIND = "IN_KIND"  # Don matériel : pas de montant (amount = 0), voir in_kind_description


class MobileOperator(str, enum.Enum):
    MVOLA = "MVOLA"
    ORANGE_MONEY = "ORANGE_MONEY"
    AIRTEL_MONEY = "AIRTEL_MONEY"


MOBILE_OPERATOR_LABELS = {
    MobileOperator.MVOLA: "MVola",
    MobileOperator.ORANGE_MONEY: "Orange Money",
    MobileOperator.AIRTEL_MONEY: "Airtel Money",
}

# Devise par défaut de chaque mode de paiement. Mobile Money : toujours en ariary ;
# carte : le donateur choisit (voir CARD_CURRENCY_LIMITS dans schemas/donation.py).
CURRENCY_BY_METHOD = {
    PaymentMethod.CARD: "EUR",
    PaymentMethod.MOBILE_MONEY: "MGA",
    PaymentMethod.BANK_TRANSFER: "EUR",
    PaymentMethod.CASH: "MGA",
    PaymentMethod.IN_KIND: "MGA",
}

# Dons comptés dans les totaux en argent (tableau de bord, page Transparence) : pas le matériel
MONETARY_METHODS = tuple(m for m in PaymentMethod if m != PaymentMethod.IN_KIND)


class Donation(Base):
    __tablename__ = "donations"

    id: Mapped[int] = mapped_column(primary_key=True)
    branch_id: Mapped[int | None] = mapped_column(
        ForeignKey("branches.id", ondelete="SET NULL"), nullable=True, index=True
    )
    amount: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    # Montant annoncé par le donateur, conservé si l'admin corrige `amount` au montant réellement reçu
    declared_amount: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="EUR")

    donor_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    # Peut manquer pour un don enregistré à la main par un admin
    donor_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    # Mobile Money : numéro qui a envoyé l'argent (normalisé, ex: 0341234567)
    donor_phone: Mapped[str | None] = mapped_column(String(30), nullable=True)

    payment_method: Mapped[PaymentMethod] = mapped_column(
        Enum(PaymentMethod, name="payment_method", values_callable=lambda e: [m.value for m in e]),
        nullable=False,
    )
    mobile_operator: Mapped[str | None] = mapped_column(String(20), nullable=True)
    # Don matériel : ce qui a été reçu (« 50 cahiers, 20 stylos »)
    in_kind_description: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Mobile Money : référence reçue par SMS (unique par opérateur) ; carte : id du paiement chez le prestataire
    transaction_reference: Mapped[str | None] = mapped_column(String(64), nullable=True)

    status: Mapped[DonationStatus] = mapped_column(
        Enum(DonationStatus, name="donation_status", values_callable=lambda e: [m.value for m in e]),
        default=DonationStatus.PENDING,
        nullable=False,
        index=True,
    )
    rejection_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    status_updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    thank_you_email_sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    branch: Mapped["Branch | None"] = relationship()
