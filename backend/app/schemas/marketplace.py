from datetime import datetime

from pydantic import BaseModel, Field

from app.schemas.marketplace_shared import ProviderCategory


class ProviderProfileCreate(BaseModel):
    business_name: str = Field(min_length=2, max_length=180)
    category: ProviderCategory
    description: str | None = Field(default=None, max_length=2000)
    city: str | None = Field(default=None, max_length=120)
    address: str | None = Field(default=None, max_length=240)
    phone: str | None = Field(default=None, max_length=60)
    email: str | None = Field(default=None, max_length=180)
    website: str | None = Field(default=None, max_length=240)
    instagram: str | None = Field(default=None, max_length=120)
    price_from: float | None = Field(default=None, ge=0)
    service_area: str | None = Field(default=None, max_length=240)


class ProviderProfileUpdate(BaseModel):
    business_name: str | None = Field(default=None, min_length=2, max_length=180)
    category: ProviderCategory | None = None
    description: str | None = Field(default=None, max_length=2000)
    city: str | None = Field(default=None, max_length=120)
    address: str | None = Field(default=None, max_length=240)
    phone: str | None = Field(default=None, max_length=60)
    email: str | None = Field(default=None, max_length=180)
    website: str | None = Field(default=None, max_length=240)
    instagram: str | None = Field(default=None, max_length=120)
    price_from: float | None = Field(default=None, ge=0)
    service_area: str | None = Field(default=None, max_length=240)
    is_active: bool | None = None


class ProviderProfileResponse(BaseModel):
    id: str
    owner_id: str
    business_name: str
    category: str
    description: str | None = None
    city: str | None = None
    address: str | None = None
    phone: str | None = None
    email: str | None = None
    website: str | None = None
    instagram: str | None = None
    price_from: float | None = None
    service_area: str | None = None
    is_active: bool = True
    created_at: datetime | None = None
    updated_at: datetime | None = None

    model_config = {'from_attributes': True}


class ProviderListingCreate(BaseModel):
    name: str = Field(min_length=2, max_length=180)
    description: str | None = Field(default=None, max_length=2000)
    price: float | None = Field(default=None, ge=0)
    price_unit: str = Field(default='TND', max_length=40)
    image_url: str | None = Field(default=None, max_length=500)
    is_available: bool = True
    details: str | None = Field(default=None, max_length=2000)


class ProviderListingUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=180)
    description: str | None = Field(default=None, max_length=2000)
    price: float | None = Field(default=None, ge=0)
    price_unit: str | None = Field(default=None, max_length=40)
    image_url: str | None = Field(default=None, max_length=500)
    is_available: bool | None = None
    details: str | None = Field(default=None, max_length=2000)


class ProviderListingResponse(BaseModel):
    id: str
    profile_id: str
    name: str
    description: str | None = None
    price: float | None = None
    price_unit: str = 'TND'
    image_url: str | None = None
    is_available: bool = True
    details: str | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None

    model_config = {'from_attributes': True}

