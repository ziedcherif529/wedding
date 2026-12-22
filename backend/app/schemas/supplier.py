from datetime import date, datetime
from pydantic import BaseModel, EmailStr, Field, field_validator


class SupplierOfferBase(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    description: str | None = None
    price_per_person: float = Field(ge=0)
    min_guests: int = Field(default=1, ge=1)
    max_guests: int | None = Field(default=None, ge=1)
    is_active: bool = True
    availability_mode: str = Field(default='none')
    daily_capacity: int | None = Field(default=None, ge=1)

    @field_validator('availability_mode')
    @classmethod
    def validate_availability_mode(cls, v: str) -> str:
        allowed = {'none', 'calendar', 'stock'}
        if v not in allowed:
            raise ValueError('availability_mode must be none, calendar, or stock')
        return v


class SupplierOfferCreate(SupplierOfferBase):
    pass


class SupplierOfferUpdate(SupplierOfferBase):
    pass


class OfferImageResponse(BaseModel):
    id: str
    url: str


class SupplierOfferResponse(SupplierOfferBase):
    id: str
    supplier_id: str
    supplier_name: str | None = None
    supplier_category: str | None = None
    supplier_city: str | None = None
    images: list[OfferImageResponse] = []
    blocked_dates: list[date] = []

    model_config = {'from_attributes': True}


class SupplierProfileResponse(BaseModel):
    id: str
    user_id: str
    company_name: str
    category: str
    phone: str | None = None
    city: str | None = None
    description: str | None = None
    is_active: bool = True

    model_config = {'from_attributes': True}


class SupplierPublicResponse(SupplierProfileResponse):
    offers: list[SupplierOfferResponse] = []


class SupplierCreateRequest(BaseModel):
    full_name: str = Field(min_length=1, max_length=160)
    email: EmailStr
    password: str = Field(min_length=6)
    company_name: str = Field(min_length=1, max_length=160)
    category: str = Field(min_length=1, max_length=80)
    phone: str | None = None
    city: str | None = None
    description: str | None = None


class SupplierCategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=80)


class SupplierAccountResponse(BaseModel):
    user_id: str
    email: str
    full_name: str
    role: str
    supplier: SupplierProfileResponse


class OfferBookingCreate(BaseModel):
    booking_date: date | None = None
    quantity: int = Field(default=1, ge=1)
    customer_name: str = Field(min_length=1, max_length=160)
    customer_phone: str = Field(min_length=3, max_length=60)
    note: str | None = None


class OfferBookingResponse(BaseModel):
    id: str
    offer_id: str
    supplier_id: str
    booking_date: date | None = None
    quantity: int
    customer_name: str | None = None
    customer_phone: str | None = None
    note: str | None = None

    model_config = {'from_attributes': True}


class OfferBookingView(OfferBookingResponse):
    offer_title: str | None = None
    supplier_name: str | None = None
    supplier_category: str | None = None
    created_at: datetime | None = None


class OfferAvailabilityDay(BaseModel):
    date: date
    booked_quantity: int
    remaining_quantity: int | None = None
    is_available: bool = True


class OfferBlockedDatesPayload(BaseModel):
    dates: list[date] = Field(min_length=1, max_length=62)
