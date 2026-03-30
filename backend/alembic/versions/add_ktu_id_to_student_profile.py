"""add ktu_id to student profile

Revision ID: g6h7i8j9k0l1
Revises: f1e2d3c4b5a6
Create Date: 2026-03-22 00:00:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'g6h7i8j9k0l1'
down_revision: Union[str, Sequence[str], None] = 'f1e2d3c4b5a6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add ktu_id column to student_profiles table."""
    op.add_column('student_profiles', sa.Column('ktu_id', sa.String(), nullable=True))


def downgrade() -> None:
    """Remove ktu_id column from student_profiles table."""
    op.drop_column('student_profiles', 'ktu_id')
