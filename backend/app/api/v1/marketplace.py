from datetime import datetime, timezone
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.marketplace import ProviderListing, ProviderProfile
from app.models.user import User
from app.schemas.marketplace import (
    ProviderListingCreate,
    ProviderListingResponse,
    ProviderListingUpdate,
    ProviderProfileCreate,
    ProviderProfileResponse,
    ProviderProfileUpdate,
)

router = APIRouter(prefix='/marketplace', tags=['marketplace'])

VALID_CATEGORIES = {
    'CATERING',
    'DECORATION',
    'PHOTOGRAPHY',
    'VIDEOGRAPHY',
    'MUSIC',
    'VENUE',
    'HAUTE_COUTURE',
    'DRESS_RENTAL',
    'WAITER',
    'BEAUTY',
    'RENTAL',
    'OTHER',
}


def _require_provider(user: User) -> None:
    if user.role not in {'PROVIDER', 'ADMIN'}:
        raise HTTPException(status_code=403, detail='Provider account required')


def _profile_response(profile: ProviderProfile) -> ProviderProfileResponse:
    return ProviderProfileResponse.model_validate(profile)


def _listing_response(listing: ProviderListing) -> ProviderListingResponse:
    return ProviderListingResponse.model_validate(listing)


@router.get('/categories')
def categories():
    return sorted(VALID_CATEGORIES)


@router.get('/providers', response_model=list[ProviderProfileResponse])
def list_providers(
    category: str | None = None,
    city: str | None = None,
    search: str | None = None,
    db: Session = Depends(get_db),
):
    query = db.query(ProviderProfile).filter(ProviderProfile.is_active.is_(True))
    if category:
        query = query.filter(ProviderProfile.category == category.upper())
    if city:
        query = query.filter(ProviderProfile.city.ilike(f'%{city}%'))
    if search:
        term = f'%{search}%'
        query = query.filter(
            (ProviderProfile.business_name.ilike(term))
            | (ProviderProfile.description.ilike(term))
        )
    return [_profile_response(profile) for profile in query.order_by(ProviderProfile.business_name).all()]


@router.get('/providers/me', response_model=ProviderProfileResponse)
def my_profile(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_provider(current_user)
    profile = db.query(ProviderProfile).filter(ProviderProfile.owner_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail='Provider profile not found')
    return _profile_response(profile)


@router.post('/providers', response_model=ProviderProfileResponse, status_code=201)
def create_profile(
    payload: ProviderProfileCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_provider(current_user)
    if db.query(ProviderProfile).filter(ProviderProfile.owner_id == current_user.id).first():
        raise HTTPException(status_code=409, detail='Provider profile already exists')
    category = payload.category.upper()
    if category not in VALID_CATEGORIES:
        raise HTTPException(status_code=400, detail='Invalid category')
    profile = ProviderProfile(
        id=str(uuid.uuid4()),
        owner_id=current_user.id,
        category=category,
        **payload.model_dump(exclude={'category'}),
    )
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return _profile_response(profile)


@router.patch('/providers/me', response_model=ProviderProfileResponse)
def update_profile(
    payload: ProviderProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_provider(current_user)
    profile = db.query(ProviderProfile).filter(ProviderProfile.owner_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail='Provider profile not found')
    data = payload.model_dump(exclude_unset=True)
    if 'category' in data:
        data['category'] = data['category'].upper()
        if data['category'] not in VALID_CATEGORIES:
            raise HTTPException(status_code=400, detail='Invalid category')
    for key, value in data.items():
        setattr(profile, key, value)
    profile.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(profile)
    return _profile_response(profile)


@router.get('/listings', response_model=list[ProviderListingResponse])
def list_listings(
    category: str | None = None,
    city: str | None = None,
    search: str | None = None,
    db: Session = Depends(get_db),
):
    query = db.query(ProviderListing).join(ProviderProfile).filter(ProviderListing.is_available.is_(True))
    if category:
        query = query.filter(ProviderProfile.category == category.upper())
    if city:
        query = query.filter(ProviderProfile.city.ilike(f'%{city}%'))
    if search:
        term = f'%{search}%'
        query = query.filter(
            (ProviderListing.name.ilike(term))
            | (ProviderListing.description.ilike(term))
            | (ProviderProfile.business_name.ilike(term))
        )
    return [_listing_response(item) for item in query.order_by(ProviderListing.name).all()]


@router.get('/listings/me', response_model=list[ProviderListingResponse])
def my_listings(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _require_provider(current_user)
    profile = db.query(ProviderProfile).filter(ProviderProfile.owner_id == current_user.id).first()
    if not profile:
        return []
    items = db.query(ProviderListing).filter(ProviderListing.profile_id == profile.id).order_by(ProviderListing.name).all()
    return [_listing_response(item) for item in items]


@router.post('/listings', response_model=ProviderListingResponse, status_code=201)
def create_listing(
    payload: ProviderListingCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_provider(current_user)
    profile = db.query(ProviderProfile).filter(ProviderProfile.owner_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=409, detail='Create a provider profile first')
    listing = ProviderListing(
        id=str(uuid.uuid4()),
        profile_id=profile.id,
        **payload.model_dump(),
    )
    db.add(listing)
    db.commit()
    db.refresh(listing)
    return _listing_response(listing)


@router.patch('/listings/{listing_id}', response_model=ProviderListingResponse)
def update_listing(
    listing_id: str,
    payload: ProviderListingUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_provider(current_user)
    profile = db.query(ProviderProfile).filter(ProviderProfile.owner_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail='Provider profile not found')
    listing = db.query(ProviderListing).filter(
        ProviderListing.id == listing_id,
        ProviderListing.profile_id == profile.id,
    ).first()
    if not listing:
        raise HTTPException(status_code=404, detail='Listing not found')
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(listing, key, value)
    listing.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(listing)
    return _listing_response(listing)


@router.delete('/listings/{listing_id}', status_code=204)
def delete_listing(
    listing_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _require_provider(current_user)
    profile = db.query(ProviderProfile).filter(ProviderProfile.owner_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail='Provider profile not found')
    listing = db.query(ProviderListing).filter(
        ProviderListing.id == listing_id,
        ProviderListing.profile_id == profile.id,
    ).first()
    if not listing:
        raise HTTPException(status_code=404, detail='Listing not found')
    db.delete(listing)
    db.commit()
    return None
