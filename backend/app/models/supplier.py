from sqlalchemy import Boolean, Column, Date, DateTime, ForeignKey, Integer, Numeric, String, Text, UniqueConstraint, func
from sqlalchemy.orm import relationship

from app.core.database import Base

MONEY = Numeric(15, 3)


class SupplierCategory(Base):
    __tablename__ = 'supplier_categories'

    id = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False, unique=True, index=True)
    pricing_mode = Column(String, nullable=False, default='per_person', server_default='per_person')
    logo_content_type = Column(String, nullable=True)
    logo_data = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class SupplierProfile(Base):
    __tablename__ = 'supplier_profiles'

    id = Column(String, primary_key=True, index=True)
    user_id = Column(String, ForeignKey('users.id'), nullable=False, unique=True, index=True)
    company_name = Column(String, nullable=False)
    category = Column(String, nullable=False, index=True)
    phone = Column(String, nullable=True)
    city = Column(String, nullable=True)
    description = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    whatsapp = Column(String, nullable=True)
    service_cities = Column(String, nullable=True)
    min_notice_days = Column(Integer, nullable=True)
    deposit_percent = Column(Integer, nullable=True)
    cancellation_policy = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    user = relationship('User')
    offers = relationship('SupplierOffer', back_populates='supplier', cascade='all, delete-orphan')


class SupplierOffer(Base):
    __tablename__ = 'supplier_offers'

    id = Column(String, primary_key=True, index=True)
    supplier_id = Column(String, ForeignKey('supplier_profiles.id'), nullable=False, index=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    price_per_person = Column(MONEY, nullable=False, default=0)
    pricing_mode = Column(String, nullable=False, default='per_person', server_default='per_person')
    min_guests = Column(Integer, default=1, nullable=False)
    max_guests = Column(Integer, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    availability_mode = Column(String, nullable=False, default='none')  # none|calendar|stock
    daily_capacity = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    supplier = relationship('SupplierProfile', back_populates='offers')
    bookings = relationship('OfferBooking', back_populates='offer', cascade='all, delete-orphan')
    images = relationship('OfferImage', back_populates='offer', cascade='all, delete-orphan')
    blocked_dates = relationship('OfferBlockedDate', back_populates='offer', cascade='all, delete-orphan')


class OfferImage(Base):
    __tablename__ = 'offer_images'

    id = Column(String, primary_key=True, index=True)
    offer_id = Column(String, ForeignKey('supplier_offers.id'), nullable=False, index=True)
    content_type = Column(String, nullable=False)
    data = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    offer = relationship('SupplierOffer', back_populates='images')


class OfferBlockedDate(Base):
    __tablename__ = 'offer_blocked_dates'

    id = Column(String, primary_key=True, index=True)
    offer_id = Column(String, ForeignKey('supplier_offers.id'), nullable=False, index=True)
    blocked_date = Column(Date, nullable=False)
    __table_args__ = (UniqueConstraint('offer_id', 'blocked_date', name='uq_offer_blocked_date'),)

    offer = relationship('SupplierOffer', back_populates='blocked_dates')


class OfferBooking(Base):
    __tablename__ = 'offer_bookings'

    id = Column(String, primary_key=True, index=True)
    offer_id = Column(String, ForeignKey('supplier_offers.id'), nullable=False, index=True)
    supplier_id = Column(String, ForeignKey('supplier_profiles.id'), nullable=False, index=True)
    booking_date = Column(Date, nullable=True, index=True)
    quantity = Column(Integer, nullable=False, default=1)
    customer_name = Column(String, nullable=True)
    customer_phone = Column(String, nullable=True)
    note = Column(Text, nullable=True)
    status = Column(String, nullable=False, default='new', index=True)
    tracking_code = Column(String, nullable=False, unique=True, index=True)
    supplier_note = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    offer = relationship('SupplierOffer', back_populates='bookings')
