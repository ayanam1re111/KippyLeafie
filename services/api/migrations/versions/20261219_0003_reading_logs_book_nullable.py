"""keep reading logs when a book is deleted

Revision ID: 20261219_0003
Revises: 20261207_0002
Create Date: 2026-12-19 00:00:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = '20261219_0003'
down_revision: str | None = '20261207_0002'
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.drop_constraint('reading_logs_book_id_fkey', 'reading_logs', type_='foreignkey')
    op.alter_column('reading_logs', 'book_id', existing_type=sa.Uuid(), nullable=True)
    op.create_foreign_key(
        'reading_logs_book_id_fkey',
        'reading_logs',
        'books',
        ['book_id'],
        ['id'],
        ondelete='SET NULL',
    )


def downgrade() -> None:
    op.execute('DELETE FROM reading_logs WHERE book_id IS NULL')
    op.drop_constraint('reading_logs_book_id_fkey', 'reading_logs', type_='foreignkey')
    op.alter_column('reading_logs', 'book_id', existing_type=sa.Uuid(), nullable=False)
    op.create_foreign_key(
        'reading_logs_book_id_fkey',
        'reading_logs',
        'books',
        ['book_id'],
        ['id'],
        ondelete='CASCADE',
    )
