"""Add category logos, pricing mode and offer pricing mode.

Revision ID: 20261230_01
Revises: 20261115_01
"""
from datetime import datetime, timezone

from alembic import op
from sqlalchemy import Column, DateTime, String, Text, func, inspect, text

revision = '20261230_01'
down_revision = '20261115_01'
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = inspect(bind)
    tables = set(inspector.get_table_names())

    if 'supplier_categories' in tables:
        existing = {c['name'] for c in inspector.get_columns('supplier_categories')}
        if 'pricing_mode' not in existing:
            op.add_column('supplier_categories', Column('pricing_mode', String(), nullable=False, server_default='per_person'))
        if 'logo_content_type' not in existing:
            op.add_column('supplier_categories', Column('logo_content_type', String(), nullable=True))
        if 'logo_data' not in existing:
            op.add_column('supplier_categories', Column('logo_data', Text(), nullable=True))
        if 'updated_at' not in existing:
            op.add_column('supplier_categories', Column('updated_at', DateTime(timezone=True), nullable=True, server_default=func.now()))
        op.execute(text("UPDATE supplier_categories SET pricing_mode = 'per_person' WHERE pricing_mode IS NULL"))
        if bind.dialect.name == 'postgresql':
            op.execute(text("UPDATE supplier_categories SET updated_at = NOW() WHERE updated_at IS NULL"))
        else:
            op.execute(text("UPDATE supplier_categories SET updated_at = :now WHERE updated_at IS NULL").bindparams(now=datetime.now(timezone.utc)))

    if 'supplier_offers' in tables:
        existing = {c['name'] for c in inspector.get_columns('supplier_offers')}
        if 'pricing_mode' not in existing:
            op.add_column('supplier_offers', Column('pricing_mode', String(), nullable=False, server_default='per_person'))
        op.execute(text("UPDATE supplier_offers SET pricing_mode = 'per_person' WHERE pricing_mode IS NULL"))


def downgrade() -> None:
    bind = op.get_bind()
    inspector = inspect(bind)
    tables = set(inspector.get_table_names())
    if 'supplier_offers' in tables:
        existing = {c['name'] for c in inspector.get_columns('supplier_offers')}
        if 'pricing_mode' in existing:
            op.drop_column('supplier_offers', 'pricing_mode')
    if 'supplier_categories' in tables:
        existing = {c['name'] for c in inspector.get_columns('supplier_categories')}
        for col in ('updated_at', 'logo_data', 'logo_content_type', 'pricing_mode'):
            if col in existing:
                op.drop_column('supplier_categories', col)
