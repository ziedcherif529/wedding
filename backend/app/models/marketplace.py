from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Numeric, String, Text, func

from app.core.database import Base


class ProviderProfile(Base):
    __tablename__ = 'provider_profiles'

    id = Column(String, primary_key=True, index=True)
    owner_id = Column(String, ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    business_name = Column(String, nullable=False, index=True)
    category = Column(String, nullable=False, index=True)
    description = Column(Text, nullable=True)
    city = Column(String, nullable=True, index=True)
    address = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    email = Column(String, nullable=True)
    website = Column(String, nullable=True)
    instagram = Column(String, nullable=True)
    price_from = Column(Numeric(12, 3), nullable=True)
    service_area = Column(String, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class ProviderListing(Base):
    __tablename__ = 'provider_listings'

    id = Column(String, primary_key=True, index=True)
    profile_id = Column(String, ForeignKey('provider_profiles.id', ondelete='CASCADE'), nullable=False, index=True)
    name = Column(String, nullable=False, index=True)
    description = Column(Text, nullable=True)
    price = Column(Numeric(12, 3), nullable=True)
    price_unit = Column(String, default='TND', nullable=False)
    image_url = Column(String, nullable=True)
    is_available = Column(Boolean, default=True, nullable=False)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
