"""add users.theme palette preference

Revision ID: 20261207_0002
Revises: 64d080ab898b
Create Date: 2026-12-07 12:00:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = '20261207_0002'
down_revision: str | None = '64d080ab898b'
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column('users', sa.Column('theme', sa.JSON(), nullable=True))


def downgrade() -> None:
    op.drop_column('users', 'theme')
