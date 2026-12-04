"""branches: tarifs d'adhésion par antenne

Frais d'inscription et cotisation mensuelle de chaque antenne, en MGA, EUR et USD. Ils
remplacent les montants fixes du code : les antennes existantes reçoivent ces mêmes montants,
que leur admin ou le Super Admin peut ensuite changer.

Revision ID: 0047
Revises: 0046
Create Date: 2026-12-04

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0047"
down_revision: Union[str, None] = "0046"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

FEES = {
    "registration_fee_mga": "50000",
    "registration_fee_eur": "10",
    "registration_fee_usd": "12",
    "monthly_fee_mga": "10000",
    "monthly_fee_eur": "2",
    "monthly_fee_usd": "3",
}


def upgrade() -> None:
    for column, default in FEES.items():
        op.add_column(
            "branches", sa.Column(column, sa.Numeric(12, 2), nullable=False, server_default=default)
        )


def downgrade() -> None:
    for column in FEES:
        op.drop_column("branches", column)
