"""Add provider marketplace profiles and listings.

Revision ID: 20261119_01
Revises: 20261115_01
"""
from alembic import op
import sqlalchemy as sa

revision = '20261119_01'
down_revision = '20261115_01'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'provider_profiles',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('owner_id', sa.String(), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('business_name', sa.String(), nullable=False, index=True),
        sa.Column('category', sa.String(), nullable=False, index=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('city', sa.String(), nullable=True, index=True),
        sa.Column('address', sa.String(), nullable=True),
        sa.Column('phone', sa.String(), nullable=True),
        sa.Column('email', sa.String(), nullable=True),
        sa.Column('website', sa.String(), nullable=True),
        sa.Column('instagram', sa.String(), nullable=True),
        sa.Column('price_from', sa.Numeric(12, 3), nullable=True),
        sa.Column('service_area', sa.String(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_table(
        'provider_listings',
        sa.Column('id', sa.String(), primary_key=True),
        sa.Column('profile_id', sa.String(), sa.ForeignKey('provider_profiles.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('name', sa.String(), nullable=False, index=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('price', sa.Numeric(12, 3), nullable=True),
        sa.Column('price_unit', sa.String(), nullable=False, server_default='TND'),
        sa.Column('image_url', sa.String(), nullable=True),
        sa.Column('is_available', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('details', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )


def downgrade() -> None:
    op.drop_table('provider_listings')
    op.drop_table('provider_profiles')
