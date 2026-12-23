from sqlalchemy import Boolean, Column, DateTime, ForeignKey, JSON, String, func

from app.core.database import Base


class OrderInvitation(Base):
    __tablename__ = 'order_invitations'

    id = Column(String, primary_key=True, index=True)
    booking_id = Column(String, ForeignKey('offer_bookings.id', ondelete='CASCADE'), nullable=False, unique=True, index=True)
    tracking_code = Column(String, nullable=False, index=True)
    config = Column(JSON, nullable=False, default=dict)
    rsvps = Column(JSON, nullable=False, default=list)
    is_published = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
