import base64
import csv
import io
import secrets
import uuid
from datetime import date, timedelta

from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.database import get_db
from app.core.security import get_current_user, hash_password
from app.models.supplier import OfferBlockedDate, OfferBooking, OfferImage, SupplierCategory, SupplierOffer, SupplierProfile
from app.models.user import User
from app.models.workspace import Workspace
from app.models.refresh_token import RefreshToken
from app.schemas.supplier import (
    BookingStatusUpdate,
    OfferAvailabilityDay,
    OfferBlockedDatesPayload,
    OfferBookingCreate,
    OfferBookingResponse,
    OfferBookingView,
    OfferImageResponse,
    SupplierAccountResponse,
    SupplierAdminUpdate,
    SupplierCategoryCreate,
    SupplierCreateRequest,
    SupplierOfferCreate,
    SupplierOfferResponse,
    SupplierOfferUpdate,
    SupplierProfileResponse,
    SupplierPublicResponse,
)

ALLOWED_IMAGE_TYPES = {'image/jpeg', 'image/png', 'image/webp', 'image/gif'}
MAX_IMAGE_BYTES = 2 * 1024 * 1024
MAX_IMAGES_PER_OFFER = 6

router = APIRouter(tags=['suppliers'])

DEFAULT_SUPPLIER_CATEGORIES = [
    'Maquillage',
    'Bijoux & or',
    'Salle / espace',
    'Serveurs',
    'Hlou & sale',
    'Photo & video',
    'Decoration',
    'Fleuriste',
    'Hammam & soins',
    'Centres de remise en forme',
    'Location de robes',
    'Troupe musicale / DJ',
    'Autre',
]

CATEGORY_RENAMES = {
    'Coiffure & maquillage': 'Maquillage',
    'Bijouteries': 'Bijoux & or',
    'Espaces & salles de f\u00eates': 'Salle / espace',
    'Salle des f\u00eates': 'Salle / espace',
    'Salle des f\u00c3\u00aat': 'Salle / espace',
    'P\u00e2tisserie & sal\u00e9': 'Hlou & sale',
    'Traiteur': 'Hlou & sale',
    'Hlou & sal\u00e9': 'Hlou & sale',
    'Hlou & sal\u00c3\u00a9': 'Hlou & sale',
    'Hlou & sal?': 'Hlou & sale',
    'Photographes & vid\u00e9astes': 'Photo & video',
    'Photo & vid\u00e9o': 'Photo & video',
    'Photo & vid\u00c3\u00a9o': 'Photo & video',
    'Photo & vid?o': 'Photo & video',
    'D\u00e9coration': 'Decoration',
    'D\u00c3\u00a9coration': 'Decoration',
    'D?coration': 'Decoration',
}


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != 'ADMIN':
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Admin access required')
    return current_user


def require_supplier(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != 'SUPPLIER':
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Supplier access required')
    return current_user


def get_my_profile(db: Session, user: User) -> SupplierProfile:
    profile = db.query(SupplierProfile).filter(SupplierProfile.user_id == user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail='Supplier profile not found')
    return profile


def _offer_view(db: Session, offer: SupplierOffer) -> dict:
    supplier = offer.supplier
    images = sorted(offer.images, key=lambda i: (i.created_at, i.id))
    blocked = sorted(offer.blocked_dates, key=lambda b: b.blocked_date)
    return {
        'id': offer.id,
        'supplier_id': offer.supplier_id,
        'title': offer.title,
        'description': offer.description,
        'price_per_person': offer.price_per_person,
        'min_guests': offer.min_guests,
        'max_guests': offer.max_guests,
        'is_active': offer.is_active,
        'availability_mode': offer.availability_mode,
        'daily_capacity': offer.daily_capacity,
        'supplier_name': supplier.company_name if supplier else None,
        'supplier_category': supplier.category if supplier else None,
        'supplier_city': supplier.city if supplier else None,
        'supplier_phone': supplier.phone if supplier else None,
        'supplier_whatsapp': supplier.whatsapp if supplier else None,
        'deposit_percent': supplier.deposit_percent if supplier else None,
        'cancellation_policy': supplier.cancellation_policy if supplier else None,
        'min_notice_days': supplier.min_notice_days if supplier else None,
        'images': [OfferImageResponse(id=img.id, url=f'/api/v1/offer-images/{img.id}').model_dump() for img in images],
        'blocked_dates': [b.blocked_date for b in blocked],
    }


def _blocked_dates(db: Session, offer_id: str) -> set[date]:
    return {row[0] for row in db.query(OfferBlockedDate.blocked_date).filter(OfferBlockedDate.offer_id == offer_id).all()}


def ensure_categories(db: Session) -> list[str]:
    changed = False
    for old_name, new_name in CATEGORY_RENAMES.items():
        old_category = db.query(SupplierCategory).filter(SupplierCategory.name == old_name).first()
        if not old_category:
            continue
        new_category = db.query(SupplierCategory).filter(SupplierCategory.name == new_name).first()
        db.query(SupplierProfile).filter(SupplierProfile.category == old_name).update(
            {SupplierProfile.category: new_name}, synchronize_session=False
        )
        if new_category:
            db.delete(old_category)
        else:
            old_category.name = new_name
        db.commit()
        changed = True

    existing = {c.name for c in db.query(SupplierCategory).all()}
    for name in DEFAULT_SUPPLIER_CATEGORIES:
        if name not in existing:
            db.add(SupplierCategory(id=str(uuid.uuid4()), name=name))
            changed = True
    if changed:
        db.commit()
    names = [c.name for c in db.query(SupplierCategory).order_by(SupplierCategory.name.asc()).all()]
    return names


@router.get('/suppliers/categories')
def list_categories(response: Response, db: Session = Depends(get_db)):
    result = ensure_categories(db)
    response.headers['Cache-Control'] = 'public, max-age=60'
    return result


@router.post('/admin/suppliers/categories', status_code=status.HTTP_201_CREATED)
def admin_create_category(payload: SupplierCategoryCreate, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    name = payload.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail='Category name is required')
    exists = db.query(SupplierCategory).filter(SupplierCategory.name.ilike(name)).first()
    if exists:
        raise HTTPException(status_code=400, detail='Category already exists')
    cat = SupplierCategory(id=str(uuid.uuid4()), name=name)
    db.add(cat)
    db.commit()
    return {'id': cat.id, 'name': cat.name}


@router.delete('/admin/suppliers/categories/{category_id}')
def admin_delete_category(category_id: str, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    cat = db.query(SupplierCategory).filter(SupplierCategory.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail='Category not found')
    in_use = db.query(SupplierProfile).filter(SupplierProfile.category == cat.name).first()
    if in_use:
        raise HTTPException(status_code=400, detail='Category is used by a supplier')
    db.delete(cat)
    db.commit()
    return {'message': 'Category deleted'}


@router.get('/suppliers', response_model=list[SupplierPublicResponse])
def list_suppliers(response: Response, category: str | None = None, db: Session = Depends(get_db)):
    q = (db.query(SupplierProfile)
         .options(
             selectinload(SupplierProfile.offers).selectinload(SupplierOffer.images),
             selectinload(SupplierProfile.offers).selectinload(SupplierOffer.blocked_dates),
             selectinload(SupplierProfile.offers).joinedload(SupplierOffer.supplier),
         )
         .filter(SupplierProfile.is_active == True))  # noqa: E712
    if category:
        q = q.filter(SupplierProfile.category == category)
    suppliers = q.order_by(SupplierProfile.category.asc(), SupplierProfile.company_name.asc()).all()
    result = []
    for s in suppliers:
        active_offers = [o for o in s.offers if o.is_active]
        result.append(SupplierPublicResponse(
            id=s.id, user_id=s.user_id, company_name=s.company_name, category=s.category,
            phone=s.phone, city=s.city, description=s.description, is_active=s.is_active,
            whatsapp=s.whatsapp, service_cities=s.service_cities, min_notice_days=s.min_notice_days,
            deposit_percent=s.deposit_percent, cancellation_policy=s.cancellation_policy,
            offers=[SupplierOfferResponse.model_validate(_offer_view(db, o)) for o in active_offers],
        ))
    response.headers['Cache-Control'] = 'public, max-age=60'
    return result


@router.post('/suppliers/recommendations')
def recommend_suppliers(payload: dict, db: Session = Depends(get_db)):
    budget = float(payload.get('budget') or 0)
    guests = int(payload.get('guests') or 1)
    if guests < 1:
        guests = 1
    if budget <= 0:
        raise HTTPException(status_code=400, detail='Budget must be greater than 0')

    suppliers = (db.query(SupplierProfile)
                 .options(
                     selectinload(SupplierProfile.offers).selectinload(SupplierOffer.images),
                     selectinload(SupplierProfile.offers).selectinload(SupplierOffer.blocked_dates),
                     selectinload(SupplierProfile.offers).joinedload(SupplierOffer.supplier),
                 )
                 .filter(SupplierProfile.is_active == True).all())  # noqa: E712
    recommendations = []
    for s in suppliers:
        for o in s.offers:
            if not o.is_active:
                continue
            min_g = o.min_guests or 1
            max_g = o.max_guests
            if guests < min_g:
                continue
            if max_g is not None and guests > max_g:
                continue
            total = float(o.price_per_person or 0) * guests
            if total <= budget:
                recommendations.append({
                    'supplier_id': s.id,
                    'company_name': s.company_name,
                    'category': s.category,
                    'city': s.city,
                    'offer_id': o.id,
                    'offer_title': o.title,
                    'offer_description': o.description,
                    'price_per_person': float(o.price_per_person or 0),
                    'min_guests': min_g,
                    'max_guests': max_g,
                    'guests': guests,
                    'estimated_total': round(total, 3),
                    'remaining_budget': round(budget - total, 3),
                })
    recommendations.sort(key=lambda x: (x['category'], x['estimated_total']))
    by_category: dict[str, list] = {}
    for r in recommendations:
        by_category.setdefault(r['category'], []).append(r)

    # Build coherent packs from different categories/providers (cheapest -> premium).
    categories = list(by_category.keys())
    cheapest_by_cat = [by_category[c][0] for c in categories if by_category.get(c)]
    cheapest_by_cat.sort(key=lambda x: x['estimated_total'])

    def make_pack(name: str, desc: str, items: list[dict]):
        total = round(sum(i['estimated_total'] for i in items), 3)
        return {
            'name': name,
            'description': desc,
            'total': total,
            'remaining_budget': round(budget - total, 3),
            'categories_count': len({i['category'] for i in items}),
            'items': items,
        }

    packs = []
    if cheapest_by_cat:
        essentials = []
        running = 0.0
        for item in cheapest_by_cat:
            if running + item['estimated_total'] <= budget:
                essentials.append(item)
                running += item['estimated_total']
        if essentials:
            packs.append(make_pack(
                'Pack Essentiel',
                'Le plus malin: les services indispensables au meilleur prix.',
                essentials,
            ))

        balanced = []
        running = 0.0
        for cat in categories:
            options = by_category[cat]
            pick = options[min(len(options) - 1, len(options) // 2)]
            if running + pick['estimated_total'] <= budget:
                balanced.append(pick)
                running += pick['estimated_total']
        # fill remaining budget with cheapest missing categories
        used = {i['offer_id'] for i in balanced}
        for item in cheapest_by_cat:
            if item['offer_id'] in used:
                continue
            if running + item['estimated_total'] <= budget:
                balanced.append(item)
                running += item['estimated_total']
                used.add(item['offer_id'])
        if balanced and (not packs or {i['offer_id'] for i in balanced} != {i['offer_id'] for i in packs[0]['items']}):
            packs.append(make_pack(
                'Pack Equilibre',
                'Le meilleur rapport qualite/prix: un choix coherent dans plusieurs categories.',
                balanced,
            ))

        premium = []
        running = 0.0
        for cat in categories:
            options = by_category[cat]
            # pick most expensive option that still fits in remaining budget, prefer diversity
            pick = None
            for candidate in reversed(options):
                if running + candidate['estimated_total'] <= budget:
                    pick = candidate
                    break
            if pick:
                premium.append(pick)
                running += pick['estimated_total']
        if premium and all({i['offer_id'] for i in premium} != {i['offer_id'] for i in p['items']} for p in packs):
            packs.append(make_pack(
                'Pack Premium',
                'Le maximum possible avec votre budget, en gardant une selection coherente.',
                premium,
            ))

        # Ensure at least one pack exists
        if not packs and cheapest_by_cat:
            packs.append(make_pack('Pack Essentiel', 'Selection adaptee a votre budget.', [cheapest_by_cat[0]]))

    return {
        'budget': budget,
        'guests': guests,
        'total_matches': len(recommendations),
        'by_category': by_category,
        'matches': recommendations,
        'packs': packs,
    }


@router.post('/admin/suppliers', response_model=SupplierAccountResponse, status_code=status.HTTP_201_CREATED)
def admin_create_supplier(payload: SupplierCreateRequest, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    if db.query(User).filter(User.email == payload.email.lower()).first():
        raise HTTPException(status_code=400, detail='Email already registered')
    ensure_categories(db)
    user = User(
        id=str(uuid.uuid4()),
        full_name=payload.full_name,
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        role='SUPPLIER',
        is_verified=True,
    )
    db.add(user)
    db.flush()
    db.add(Workspace(id=str(uuid.uuid4()), name=f'{payload.company_name} workspace', slug='supplier', owner_id=user.id))
    profile = SupplierProfile(
        id=str(uuid.uuid4()),
        user_id=user.id,
        company_name=payload.company_name,
        category=payload.category,
        phone=payload.phone,
        city=payload.city,
        description=payload.description,
        is_active=True,
        whatsapp=payload.whatsapp,
        service_cities=payload.service_cities,
        min_notice_days=payload.min_notice_days,
        deposit_percent=payload.deposit_percent,
        cancellation_policy=payload.cancellation_policy,
    )
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return SupplierAccountResponse(
        user_id=user.id, email=user.email, full_name=user.full_name, role=user.role,
        supplier=SupplierProfileResponse.model_validate(profile),
    )


@router.get('/admin/suppliers', response_model=list[SupplierAccountResponse])
def admin_list_suppliers(db: Session = Depends(get_db), _: User = Depends(require_admin)):
    profiles = db.query(SupplierProfile).join(User, User.id == SupplierProfile.user_id).order_by(SupplierProfile.created_at.desc()).all()
    result = []
    for p in profiles:
        u = db.query(User).filter(User.id == p.user_id).first()
        if not u:
            continue
        result.append(SupplierAccountResponse(
            user_id=u.id, email=u.email, full_name=u.full_name, role=u.role,
            supplier=SupplierProfileResponse.model_validate(p),
        ))
    return result


@router.put('/admin/suppliers/{supplier_id}', response_model=SupplierAccountResponse)
def admin_update_supplier(supplier_id: str, payload: SupplierAdminUpdate, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    profile = db.query(SupplierProfile).filter(SupplierProfile.id == supplier_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail='Supplier not found')
    user = db.query(User).filter(User.id == profile.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail='User not found')
    data = payload.model_dump(exclude_unset=True)
    if 'email' in data and data['email']:
        email = data['email'].lower()
        exists = db.query(User).filter(User.email == email, User.id != user.id).first()
        if exists:
            raise HTTPException(status_code=400, detail='Email already registered')
        user.email = email
    if 'full_name' in data and data['full_name'] is not None:
        user.full_name = data['full_name']
    if 'password' in data and data['password']:
        user.password_hash = hash_password(data['password'])
    for field in ['company_name', 'category', 'phone', 'city', 'description', 'is_active', 'whatsapp', 'service_cities', 'min_notice_days', 'deposit_percent', 'cancellation_policy']:
        if field in data and data[field] is not None:
            setattr(profile, field, data[field])
    db.commit(); db.refresh(profile); db.refresh(user)
    return SupplierAccountResponse(user_id=user.id, email=user.email, full_name=user.full_name, role=user.role, supplier=SupplierProfileResponse.model_validate(profile))


@router.delete('/admin/suppliers/{supplier_id}')
def admin_delete_supplier(supplier_id: str, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    profile = db.query(SupplierProfile).filter(SupplierProfile.id == supplier_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail='Supplier not found')
    user = db.query(User).filter(User.id == profile.user_id).first()
    db.query(OfferBooking).filter(OfferBooking.supplier_id == profile.id).delete(synchronize_session=False)
    offer_ids = [o.id for o in db.query(SupplierOffer.id).filter(SupplierOffer.supplier_id == profile.id).all()]
    if offer_ids:
        db.query(OfferImage).filter(OfferImage.offer_id.in_(offer_ids)).delete(synchronize_session=False)
        db.query(OfferBlockedDate).filter(OfferBlockedDate.offer_id.in_(offer_ids)).delete(synchronize_session=False)
        db.query(SupplierOffer).filter(SupplierOffer.id.in_(offer_ids)).delete(synchronize_session=False)
    db.delete(profile)
    if user:
        db.query(RefreshToken).filter(RefreshToken.user_id == user.id).delete(synchronize_session=False)
        db.query(Workspace).filter(Workspace.owner_id == user.id).delete(synchronize_session=False)
        db.delete(user)
    db.commit()
    return {'message': 'Supplier deleted'}


@router.get('/supplier/me', response_model=SupplierPublicResponse)
def supplier_me(db: Session = Depends(get_db), current_user: User = Depends(require_supplier)):
    profile = get_my_profile(db, current_user)
    offers = db.query(SupplierOffer).filter(SupplierOffer.supplier_id == profile.id).order_by(SupplierOffer.created_at.desc()).all()
    return SupplierPublicResponse(
        id=profile.id, user_id=profile.user_id, company_name=profile.company_name, category=profile.category,
        phone=profile.phone, city=profile.city, description=profile.description, is_active=profile.is_active,
        whatsapp=profile.whatsapp, service_cities=profile.service_cities, min_notice_days=profile.min_notice_days,
        deposit_percent=profile.deposit_percent, cancellation_policy=profile.cancellation_policy,
        offers=[SupplierOfferResponse.model_validate(_offer_view(db, o)) for o in offers],
    )


@router.put('/supplier/me', response_model=SupplierProfileResponse)
def supplier_update_me(payload: dict, db: Session = Depends(get_db), current_user: User = Depends(require_supplier)):
    profile = get_my_profile(db, current_user)
    for field in ['company_name', 'category', 'phone', 'city', 'description', 'whatsapp', 'service_cities', 'min_notice_days', 'deposit_percent', 'cancellation_policy', 'is_active']:
        if field in payload and payload[field] is not None:
            setattr(profile, field, payload[field])
    db.commit()
    db.refresh(profile)
    return SupplierProfileResponse.model_validate(profile)


@router.get('/supplier/offers', response_model=list[SupplierOfferResponse])
def supplier_list_offers(db: Session = Depends(get_db), current_user: User = Depends(require_supplier)):
    profile = get_my_profile(db, current_user)
    offers = db.query(SupplierOffer).options(joinedload(SupplierOffer.supplier), selectinload(SupplierOffer.images), selectinload(SupplierOffer.blocked_dates)).filter(SupplierOffer.supplier_id == profile.id).order_by(SupplierOffer.created_at.desc()).all()
    return [SupplierOfferResponse.model_validate(_offer_view(db, o)) for o in offers]


@router.post('/supplier/offers', response_model=SupplierOfferResponse, status_code=status.HTTP_201_CREATED)
def supplier_create_offer(payload: SupplierOfferCreate, db: Session = Depends(get_db), current_user: User = Depends(require_supplier)):
    profile = get_my_profile(db, current_user)
    if payload.max_guests is not None and payload.max_guests < payload.min_guests:
        raise HTTPException(status_code=400, detail='max_guests must be >= min_guests')
    if payload.availability_mode == 'stock' and (payload.daily_capacity is None or payload.daily_capacity < 1):
        raise HTTPException(status_code=400, detail='daily_capacity is required for stock mode')
    if payload.availability_mode == 'none':
        payload = payload.model_copy(update={'daily_capacity': None})
    offer = SupplierOffer(id=str(uuid.uuid4()), supplier_id=profile.id, **payload.model_dump())
    db.add(offer)
    db.commit()
    db.refresh(offer)
    offer = db.query(SupplierOffer).options(joinedload(SupplierOffer.supplier), selectinload(SupplierOffer.images), selectinload(SupplierOffer.blocked_dates)).filter(SupplierOffer.id == offer.id).first()
    return SupplierOfferResponse.model_validate(_offer_view(db, offer))


@router.put('/supplier/offers/{offer_id}', response_model=SupplierOfferResponse)
def supplier_update_offer(offer_id: str, payload: SupplierOfferUpdate, db: Session = Depends(get_db), current_user: User = Depends(require_supplier)):
    profile = get_my_profile(db, current_user)
    offer = db.query(SupplierOffer).filter(SupplierOffer.id == offer_id, SupplierOffer.supplier_id == profile.id).first()
    if not offer:
        raise HTTPException(status_code=404, detail='Offer not found')
    data = payload.model_dump()
    if data.get('max_guests') is not None and data['max_guests'] < data.get('min_guests', 1):
        raise HTTPException(status_code=400, detail='max_guests must be >= min_guests')
    if data.get('availability_mode') == 'stock' and (data.get('daily_capacity') is None or data.get('daily_capacity') < 1):
        raise HTTPException(status_code=400, detail='daily_capacity is required for stock mode')
    if data.get('availability_mode') == 'none':
        data['daily_capacity'] = None
    for k, v in data.items():
        setattr(offer, k, v)
    db.commit()
    db.refresh(offer)
    offer = db.query(SupplierOffer).options(joinedload(SupplierOffer.supplier), selectinload(SupplierOffer.images), selectinload(SupplierOffer.blocked_dates)).filter(SupplierOffer.id == offer.id).first()
    return SupplierOfferResponse.model_validate(_offer_view(db, offer))


@router.delete('/supplier/offers/{offer_id}')
def supplier_delete_offer(offer_id: str, db: Session = Depends(get_db), current_user: User = Depends(require_supplier)):
    profile = get_my_profile(db, current_user)
    offer = db.query(SupplierOffer).filter(SupplierOffer.id == offer_id, SupplierOffer.supplier_id == profile.id).first()
    if not offer:
        raise HTTPException(status_code=404, detail='Offer not found')
    db.delete(offer)
    db.commit()
    return {'message': 'Offer deleted'}


@router.get('/suppliers/offers/{offer_id}', response_model=SupplierOfferResponse)
def public_offer_detail(offer_id: str, db: Session = Depends(get_db)):
    offer = db.query(SupplierOffer).options(joinedload(SupplierOffer.supplier), selectinload(SupplierOffer.images), selectinload(SupplierOffer.blocked_dates)).filter(SupplierOffer.id == offer_id, SupplierOffer.is_active == True).first()  # noqa: E712
    if not offer:
        raise HTTPException(status_code=404, detail='Offer not found')
    return SupplierOfferResponse.model_validate(_offer_view(db, offer))


@router.get('/offer-images/{image_id}')
def serve_offer_image(image_id: str, db: Session = Depends(get_db)):
    img = db.query(OfferImage).filter(OfferImage.id == image_id).first()
    if not img:
        raise HTTPException(status_code=404, detail='Image not found')
    return Response(content=base64.b64decode(img.data), media_type=img.content_type, headers={'Cache-Control': 'public, max-age=86400'})


@router.post('/supplier/offers/{offer_id}/images', response_model=list[OfferImageResponse], status_code=status.HTTP_201_CREATED)
def upload_offer_images(offer_id: str, files: list[UploadFile] = File(...), db: Session = Depends(get_db), current_user: User = Depends(require_supplier)):
    profile = get_my_profile(db, current_user)
    offer = db.query(SupplierOffer).filter(SupplierOffer.id == offer_id, SupplierOffer.supplier_id == profile.id).first()
    if not offer:
        raise HTTPException(status_code=404, detail='Offer not found')
    existing = db.query(OfferImage).filter(OfferImage.offer_id == offer_id).count()
    if existing + len(files) > MAX_IMAGES_PER_OFFER:
        raise HTTPException(status_code=400, detail=f'Maximum {MAX_IMAGES_PER_OFFER} images per offer')
    created = []
    for upload in files:
        content_type = (upload.content_type or '').split(';')[0].strip().lower()
        if content_type not in ALLOWED_IMAGE_TYPES:
            raise HTTPException(status_code=400, detail='Only JPEG, PNG, WEBP or GIF images are allowed')
        content = upload.file.read(MAX_IMAGE_BYTES + 1)
        if len(content) > MAX_IMAGE_BYTES:
            raise HTTPException(status_code=400, detail='Each image must be smaller than 2 MB')
        if not content:
            raise HTTPException(status_code=400, detail='Empty image')
        img = OfferImage(id=str(uuid.uuid4()), offer_id=offer_id, content_type=content_type, data=base64.b64encode(content).decode('ascii'))
        db.add(img)
        created.append(OfferImageResponse(id=img.id, url=f'/api/v1/offer-images/{img.id}'))
    db.commit()
    return created


@router.delete('/supplier/offers/{offer_id}/images/{image_id}')
def delete_offer_image(offer_id: str, image_id: str, db: Session = Depends(get_db), current_user: User = Depends(require_supplier)):
    profile = get_my_profile(db, current_user)
    offer = db.query(SupplierOffer).filter(SupplierOffer.id == offer_id, SupplierOffer.supplier_id == profile.id).first()
    if not offer:
        raise HTTPException(status_code=404, detail='Offer not found')
    img = db.query(OfferImage).filter(OfferImage.id == image_id, OfferImage.offer_id == offer_id).first()
    if not img:
        raise HTTPException(status_code=404, detail='Image not found')
    db.delete(img)
    db.commit()
    return {'message': 'Image deleted'}


@router.post('/supplier/offers/{offer_id}/blocked-dates', response_model=list[date])
def add_blocked_dates(offer_id: str, payload: OfferBlockedDatesPayload, db: Session = Depends(get_db), current_user: User = Depends(require_supplier)):
    profile = get_my_profile(db, current_user)
    offer = db.query(SupplierOffer).filter(SupplierOffer.id == offer_id, SupplierOffer.supplier_id == profile.id).first()
    if not offer:
        raise HTTPException(status_code=404, detail='Offer not found')
    existing = _blocked_dates(db, offer_id)
    for day in sorted(set(payload.dates)):
        if day not in existing:
            db.add(OfferBlockedDate(id=str(uuid.uuid4()), offer_id=offer_id, blocked_date=day))
            existing.add(day)
    db.commit()
    return sorted(existing)


@router.delete('/supplier/offers/{offer_id}/blocked-dates', response_model=list[date])
def remove_blocked_dates(offer_id: str, payload: OfferBlockedDatesPayload, db: Session = Depends(get_db), current_user: User = Depends(require_supplier)):
    profile = get_my_profile(db, current_user)
    offer = db.query(SupplierOffer).filter(SupplierOffer.id == offer_id, SupplierOffer.supplier_id == profile.id).first()
    if not offer:
        raise HTTPException(status_code=404, detail='Offer not found')
    targets = set(payload.dates)
    rows = db.query(OfferBlockedDate).filter(OfferBlockedDate.offer_id == offer_id, OfferBlockedDate.blocked_date.in_(targets)).all()
    for row in rows:
        db.delete(row)
    db.commit()
    return sorted(_blocked_dates(db, offer_id))


BOOKING_STATUSES = {'new', 'confirmed', 'refused', 'completed', 'cancelled'}
ACTIVE_BOOKING_STATUSES = {'new', 'confirmed', 'completed'}


def _new_tracking_code() -> str:
    return 'EW-' + secrets.token_hex(4).upper()


def _booking_sum(db: Session, offer_id: str, day: date) -> int:
    total = db.query(func.coalesce(func.sum(OfferBooking.quantity), 0)).filter(
        OfferBooking.offer_id == offer_id,
        OfferBooking.booking_date == day,
        OfferBooking.status.in_(ACTIVE_BOOKING_STATUSES),
    ).scalar()
    return int(total or 0)


def _booking_view(row: OfferBooking) -> dict:
    offer = row.offer
    supplier = offer.supplier if offer else None
    return {
        'id': row.id,
        'offer_id': row.offer_id,
        'supplier_id': row.supplier_id,
        'booking_date': row.booking_date,
        'quantity': row.quantity,
        'customer_name': row.customer_name,
        'customer_phone': row.customer_phone,
        'note': row.note,
        'status': row.status or 'new',
        'tracking_code': row.tracking_code,
        'supplier_note': row.supplier_note,
        'created_at': row.created_at,
        'updated_at': row.updated_at,
        'offer_title': offer.title if offer else None,
        'supplier_name': supplier.company_name if supplier else None,
        'supplier_category': supplier.category if supplier else None,
        'supplier_phone': supplier.phone if supplier else None,
        'supplier_whatsapp': (supplier.whatsapp or supplier.phone) if supplier else None,
    }


@router.get('/admin/orders', response_model=list[OfferBookingView])
def admin_orders(db: Session = Depends(get_db), _: User = Depends(require_admin)):
    rows = db.query(OfferBooking).options(joinedload(OfferBooking.offer).joinedload(SupplierOffer.supplier)).order_by(OfferBooking.created_at.desc()).all()
    return [_booking_view(row) for row in rows]


@router.get('/admin/orders/export')
def admin_orders_export(db: Session = Depends(get_db), _: User = Depends(require_admin)):
    rows = db.query(OfferBooking).options(joinedload(OfferBooking.offer).joinedload(SupplierOffer.supplier)).order_by(OfferBooking.created_at.desc()).all()
    items = [_booking_view(r) for r in rows]
    out = io.StringIO()
    w = csv.DictWriter(out, fieldnames=['created_at','tracking_code','status','customer_name','customer_phone','supplier_name','supplier_category','offer_title','booking_date','quantity','supplier_note','note'])
    w.writeheader()
    for r in items:
        w.writerow({k: r.get(k) for k in w.fieldnames})
    return Response(content=out.getvalue(), media_type='text/csv; charset=utf-8', headers={'Content-Disposition': 'attachment; filename="orders.csv"'})


@router.patch('/admin/orders/{booking_id}/status', response_model=OfferBookingView)
def admin_update_order_status(booking_id: str, payload: BookingStatusUpdate, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    row = db.query(OfferBooking).options(joinedload(OfferBooking.offer).joinedload(SupplierOffer.supplier)).filter(OfferBooking.id == booking_id).first()
    if not row:
        raise HTTPException(status_code=404, detail='Booking not found')
    row.status = payload.status
    if payload.supplier_note is not None:
        row.supplier_note = payload.supplier_note
    db.commit(); db.refresh(row)
    return _booking_view(row)


@router.get('/orders/track')
def track_order(code: str, phone: str, db: Session = Depends(get_db)):
    row = db.query(OfferBooking).options(joinedload(OfferBooking.offer).joinedload(SupplierOffer.supplier)).filter(OfferBooking.tracking_code == code.strip().upper()).first()
    if not row or (row.customer_phone or '').strip() != phone.strip():
        raise HTTPException(status_code=404, detail='Commande introuvable')
    return _booking_view(row)


@router.get('/suppliers/offers/{offer_id}/availability', response_model=list[OfferAvailabilityDay])
def offer_availability(offer_id: str, start: date, end: date, db: Session = Depends(get_db)):
    offer = db.query(SupplierOffer).options(joinedload(SupplierOffer.supplier)).filter(SupplierOffer.id == offer_id, SupplierOffer.is_active == True).first()  # noqa: E712
    if not offer:
        raise HTTPException(status_code=404, detail='Offer not found')
    if end < start:
        raise HTTPException(status_code=400, detail='end must be >= start')
    if (end - start).days > 62:
        raise HTTPException(status_code=400, detail='Date range too large')
    today = date.today()
    min_notice = int(offer.supplier.min_notice_days or 0) if offer.supplier else 0
    earliest = today + timedelta(days=max(min_notice, 0))
    min_qty = max(int(offer.min_guests or 1), 1)
    blocked = _blocked_dates(db, offer_id)
    request_rows = db.query(OfferBooking.booking_date, func.count(OfferBooking.id)).filter(
        OfferBooking.offer_id == offer_id,
        OfferBooking.booking_date.is_not(None),
        OfferBooking.booking_date >= start,
        OfferBooking.booking_date <= end,
        OfferBooking.status.in_(ACTIVE_BOOKING_STATUSES),
    ).group_by(OfferBooking.booking_date).all()
    request_counts = {d: int(c or 0) for d, c in request_rows}
    days = []
    cur = start
    while cur <= end:
        booked = _booking_sum(db, offer_id, cur)
        is_blocked = cur in blocked
        cap = offer.daily_capacity
        remaining = 0 if is_blocked else (None if cap is None else max(cap - booked, 0))
        available = cur >= earliest and not is_blocked and (offer.availability_mode == 'none' or (remaining is None or remaining >= min_qty))
        days.append(OfferAvailabilityDay(date=cur, booked_quantity=booked, remaining_quantity=remaining, is_available=available, requested_count=request_counts.get(cur, 0)))
        cur += timedelta(days=1)
    return days


@router.post('/suppliers/offers/{offer_id}/bookings', response_model=OfferBookingResponse, status_code=status.HTTP_201_CREATED)
def create_offer_booking(offer_id: str, payload: OfferBookingCreate, db: Session = Depends(get_db)):
    offer = db.query(SupplierOffer).options(joinedload(SupplierOffer.supplier), selectinload(SupplierOffer.images), selectinload(SupplierOffer.blocked_dates)).filter(SupplierOffer.id == offer_id, SupplierOffer.is_active == True).first()  # noqa: E712
    if not offer:
        raise HTTPException(status_code=404, detail='Offer not found')
    min_guests = max(int(offer.min_guests or 1), 1)
    if payload.quantity < min_guests:
        raise HTTPException(status_code=400, detail=f'Quantité minimale : {min_guests}')
    if offer.max_guests and payload.quantity > int(offer.max_guests):
        raise HTTPException(status_code=400, detail=f'Quantité maximale : {int(offer.max_guests)}')
    if offer.availability_mode in ('calendar', 'stock'):
        if not payload.booking_date:
            raise HTTPException(status_code=400, detail='La date de réservation est requise pour cette offre')
        if payload.booking_date < date.today():
            raise HTTPException(status_code=400, detail='Cette date est déjà passée')
        min_notice = offer.supplier.min_notice_days if offer.supplier else None
        if min_notice and payload.booking_date < (date.today() + timedelta(days=int(min_notice))):
            raise HTTPException(status_code=400, detail=f'Réservation possible au moins {min_notice} jour(s) à l\'avance')
        if payload.booking_date in _blocked_dates(db, offer_id):
            raise HTTPException(status_code=400, detail='Cette date est indisponible')
        booked = _booking_sum(db, offer_id, payload.booking_date)
        cap = offer.daily_capacity
        if cap is not None and booked + payload.quantity > cap:
            remaining = max(cap - booked, 0)
            raise HTTPException(status_code=400, detail=f'Not enough availability for this date. Remaining: {remaining}')
    recent = db.query(OfferBooking).filter(
        OfferBooking.offer_id == offer.id,
        OfferBooking.customer_phone == payload.customer_phone,
        OfferBooking.booking_date == payload.booking_date,
        OfferBooking.quantity == payload.quantity,
        OfferBooking.status == 'new',
    ).order_by(OfferBooking.created_at.desc()).first()
    if recent:
        return OfferBookingResponse.model_validate(recent)
    tracking = _new_tracking_code()
    while db.query(OfferBooking).filter(OfferBooking.tracking_code == tracking).first():
        tracking = _new_tracking_code()
    booking = OfferBooking(
        id=str(uuid.uuid4()),
        offer_id=offer.id,
        supplier_id=offer.supplier_id,
        booking_date=payload.booking_date,
        quantity=payload.quantity,
        customer_name=payload.customer_name,
        customer_phone=payload.customer_phone,
        note=payload.note,
        status='new',
        tracking_code=tracking,
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return OfferBookingResponse.model_validate(booking)


@router.get('/supplier/offers/{offer_id}/bookings', response_model=list[OfferBookingView])
def supplier_offer_bookings(offer_id: str, db: Session = Depends(get_db), current_user: User = Depends(require_supplier)):
    profile = get_my_profile(db, current_user)
    offer = db.query(SupplierOffer).filter(SupplierOffer.id == offer_id, SupplierOffer.supplier_id == profile.id).first()
    if not offer:
        raise HTTPException(status_code=404, detail='Offer not found')
    rows = db.query(OfferBooking).options(joinedload(OfferBooking.offer).joinedload(SupplierOffer.supplier)).filter(OfferBooking.offer_id == offer_id).order_by(OfferBooking.booking_date.asc(), OfferBooking.created_at.asc()).all()
    return [_booking_view(row) for row in rows]


@router.get('/supplier/bookings', response_model=list[OfferBookingView])
def supplier_all_bookings(db: Session = Depends(get_db), current_user: User = Depends(require_supplier)):
    profile = get_my_profile(db, current_user)
    rows = db.query(OfferBooking).options(joinedload(OfferBooking.offer).joinedload(SupplierOffer.supplier)).filter(OfferBooking.supplier_id == profile.id).order_by(OfferBooking.created_at.desc()).all()
    return [_booking_view(row) for row in rows]


@router.patch('/supplier/bookings/{booking_id}/status', response_model=OfferBookingView)
def supplier_update_booking_status(booking_id: str, payload: BookingStatusUpdate, db: Session = Depends(get_db), current_user: User = Depends(require_supplier)):
    profile = get_my_profile(db, current_user)
    row = db.query(OfferBooking).options(joinedload(OfferBooking.offer).joinedload(SupplierOffer.supplier)).filter(OfferBooking.id == booking_id, OfferBooking.supplier_id == profile.id).first()
    if not row:
        raise HTTPException(status_code=404, detail='Booking not found')
    row.status = payload.status
    if payload.supplier_note is not None:
        row.supplier_note = payload.supplier_note
    db.commit(); db.refresh(row)
    return _booking_view(row)


@router.get('/supplier/stats')
def supplier_stats(db: Session = Depends(get_db), current_user: User = Depends(require_supplier)):
    profile = get_my_profile(db, current_user)
    rows = db.query(OfferBooking).filter(OfferBooking.supplier_id == profile.id).all()
    by_status = {}
    for r in rows:
        by_status[r.status or 'new'] = by_status.get(r.status or 'new', 0) + 1
    return {'total': len(rows), 'by_status': by_status, 'offers': db.query(SupplierOffer).filter(SupplierOffer.supplier_id == profile.id).count()}


@router.delete('/supplier/bookings/{booking_id}')
def supplier_delete_booking(booking_id: str, db: Session = Depends(get_db), current_user: User = Depends(require_supplier)):
    profile = get_my_profile(db, current_user)
    row = db.query(OfferBooking).filter(OfferBooking.id == booking_id, OfferBooking.supplier_id == profile.id).first()
    if not row:
        raise HTTPException(status_code=404, detail='Booking not found')
    db.delete(row)
    db.commit()
    return {'message': 'Booking deleted'}
