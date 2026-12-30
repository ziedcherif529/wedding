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
    pricing_mode: str = 'per_person'
    supplier_name: str | None = None
    supplier_category: str | None = None
    supplier_city: str | None = None
    supplier_phone: str | None = None
    supplier_whatsapp: str | None = None
    deposit_percent: int | None = None
    cancellation_policy: str | None = None
    min_notice_days: int | None = None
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
    whatsapp: str | None = None
    service_cities: str | None = None
    min_notice_days: int | None = None
    deposit_percent: int | None = None
    cancellation_policy: str | None = None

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
    whatsapp: str | None = None
    service_cities: str | None = None
    min_notice_days: int | None = Field(default=None, ge=0, le=365)
    deposit_percent: int | None = Field(default=None, ge=0, le=100)
    cancellation_policy: str | None = None


PRICING_MODES = {'per_person', 'flat'}


def _validate_pricing_mode(v: str | None) -> str | None:
    if v is None:
        return None
    clean = v.strip()
    if clean not in PRICING_MODES:
        raise ValueError("pricing_mode must be 'per_person' or 'flat'")
    return clean


class SupplierCategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    pricing_mode: str = 'per_person'

    @field_validator('pricing_mode')
    @classmethod
    def validate_pricing_mode(cls, v: str) -> str:
        return _validate_pricing_mode(v) or 'per_person'


class SupplierCategoryUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=80)
    pricing_mode: str | None = None

    @field_validator('pricing_mode')
    @classmethod
    def validate_pricing_mode(cls, v: str | None) -> str | None:
        return _validate_pricing_mode(v)


class SupplierCategoryOut(BaseModel):
    id: str
    name: str
    pricing_mode: str = 'per_person'
    logo_url: str | None = None


class SupplierAdminUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=1, max_length=160)
    email: EmailStr | None = None
    password: str | None = Field(default=None, min_length=6)
    company_name: str | None = Field(default=None, min_length=1, max_length=160)
    category: str | None = Field(default=None, min_length=1, max_length=80)
    phone: str | None = None
    city: str | None = None
    description: str | None = None
    is_active: bool | None = None
    whatsapp: str | None = None
    service_cities: str | None = None
    min_notice_days: int | None = Field(default=None, ge=0, le=365)
    deposit_percent: int | None = Field(default=None, ge=0, le=100)
    cancellation_policy: str | None = None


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

    @field_validator('customer_name')
    @classmethod
    def validate_customer_name(cls, v: str) -> str:
        clean = (v or '').strip()
        if not clean:
            raise ValueError('Le nom complet est requis')
        return clean

    @field_validator('customer_phone')
    @classmethod
    def validate_customer_phone(cls, v: str) -> str:
        import re
        clean = (v or '').strip()
        digits = re.sub(r'\D', '', clean)
        if len(digits) < 8 or len(digits) > 15:
            raise ValueError('Numéro de téléphone invalide (8 à 15 chiffres)')
        return clean


class OfferBookingResponse(BaseModel):
    id: str
    offer_id: str
    supplier_id: str
    booking_date: date | None = None
    quantity: int
    customer_name: str | None = None
    customer_phone: str | None = None
    note: str | None = None
    status: str = 'new'
    tracking_code: str
    supplier_note: str | None = None

    model_config = {'from_attributes': True}


class OfferBookingView(OfferBookingResponse):
    offer_title: str | None = None
    supplier_name: str | None = None
    supplier_category: str | None = None
    supplier_phone: str | None = None
    supplier_whatsapp: str | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None


class OfferAvailabilityDay(BaseModel):
    date: date
    booked_quantity: int
    remaining_quantity: int | None = None
    is_available: bool = True
    requested_count: int = 0


class OfferBlockedDatesPayload(BaseModel):
    dates: list[date] = Field(min_length=1, max_length=62)


class BookingStatusUpdate(BaseModel):
    status: str = Field(min_length=1, max_length=30)
    supplier_note: str | None = None

    @field_validator('status')
    @classmethod
    def validate_status(cls, v: str) -> str:
        allowed = {'new', 'confirmed', 'refused', 'completed', 'cancelled'}
        if v not in allowed:
            raise ValueError('status must be new, confirmed, refused, completed, or cancelled')
        return v
