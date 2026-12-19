from pydantic import BaseModel, EmailStr, Field


class SupplierOfferBase(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    description: str | None = None
    price_per_person: float = Field(ge=0)
    min_guests: int = Field(default=1, ge=1)
    max_guests: int | None = Field(default=None, ge=1)
    is_active: bool = True


class SupplierOfferCreate(SupplierOfferBase):
    pass


class SupplierOfferUpdate(SupplierOfferBase):
    pass


class SupplierOfferResponse(SupplierOfferBase):
    id: str
    supplier_id: str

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
