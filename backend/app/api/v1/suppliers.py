import base64
import csv
import io
import secrets
import uuid
from datetime import date, datetime, timedelta, timezone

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
    SupplierCategoryOut,
    SupplierCategoryUpdate,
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
        'pricing_mode': offer.pricing_mode or 'per_person',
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


def _category_out(cat: SupplierCategory) -> dict:
    version = cat.updated_at.isoformat() if cat.updated_at else ''
    return {
        'id': cat.id,
        'name': cat.name,
        'pricing_mode': cat.pricing_mode if cat.pricing_mode in ('per_person', 'flat') else 'per_person',
        'logo_url': f'/api/v1/suppliers/categories/{cat.id}/logo?v={version}' if cat.logo_data else None,
    }


def _pricing_modes_map(db: Session) -> dict[str, str]:
    return {c.name: (c.pricing_mode if c.pricing_mode in ('per_person', 'flat') else 'per_person') for c in db.query(SupplierCategory).all()}


def _effective_pricing_mode(db: Session, category_name: str | None, cat_modes: dict[str, str] | None = None) -> str:
    modes = cat_modes if cat_modes is not None else _pricing_modes_map(db)
    mode = modes.get(category_name or '', 'per_person')
    return mode if mode in ('per_person', 'flat') else 'per_person'


def _sync_category_offers(db: Session, category_name: str, pricing_mode: str, supplier_id: str | None = None) -> None:
    q = db.query(SupplierOffer).join(SupplierProfile, SupplierProfile.id == SupplierOffer.supplier_id)
    if supplier_id is not None:
        q = q.filter(SupplierOffer.supplier_id == supplier_id)
    else:
        q = q.filter(SupplierProfile.category == category_name)
    for offer in q.all():
        offer.pricing_mode = pricing_mode
        if pricing_mode == 'flat':
            offer.min_guests = 1
            offer.max_guests = None


@router.get('/suppliers/categories', response_model=list[SupplierCategoryOut])
def list_categories(response: Response, db: Session = Depends(get_db)):
    cats = db.query(SupplierCategory).order_by(SupplierCategory.name.asc()).all()
    response.headers['Cache-Control'] = 'public, max-age=30'
    return [_category_out(c) for c in cats]


@router.get('/suppliers/categories/{category_id}/logo')
def serve_category_logo(category_id: str, db: Session = Depends(get_db)):
    cat = db.query(SupplierCategory).filter(SupplierCategory.id == category_id).first()
    if not cat or not cat.logo_data:
        raise HTTPException(status_code=404, detail='Logo not found')
    return Response(
        content=base64.b64decode(cat.logo_data),
        media_type=cat.logo_content_type or 'image/png',
        headers={'Cache-Control': 'public, max-age=3600'},
    )


@router.post('/admin/suppliers/categories', response_model=SupplierCategoryOut, status_code=status.HTTP_201_CREATED)
def admin_create_category(payload: SupplierCategoryCreate, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    name = payload.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail='Le nom de la catégorie est requis')
    exists = db.query(SupplierCategory).filter(SupplierCategory.name.ilike(name)).first()
    if exists:
        raise HTTPException(status_code=400, detail='Cette catégorie existe déjà')
    now = datetime.now(timezone.utc)
    cat = SupplierCategory(id=str(uuid.uuid4()), name=name, pricing_mode=payload.pricing_mode, created_at=now, updated_at=now)
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return _category_out(cat)


@router.put('/admin/suppliers/categories/{category_id}', response_model=SupplierCategoryOut)
def admin_update_category(category_id: str, payload: SupplierCategoryUpdate, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    cat = db.query(SupplierCategory).filter(SupplierCategory.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail='Category not found')
    changed = False
    if payload.name is not None:
        new_name = payload.name.strip()
        if not new_name:
            raise HTTPException(status_code=400, detail='Le nom de la catégorie est requis')
        dup = db.query(SupplierCategory).filter(SupplierCategory.name.ilike(new_name), SupplierCategory.id != cat.id).first()
        if dup:
            raise HTTPException(status_code=400, detail='Cette catégorie existe déjà')
        old_name = cat.name
        if new_name != old_name:
            cat.name = new_name
            db.query(SupplierProfile).filter(SupplierProfile.category == old_name).update(
                {SupplierProfile.category: new_name}, synchronize_session=False
            )
            changed = True
    if payload.pricing_mode is not None and payload.pricing_mode != cat.pricing_mode:
        cat.pricing_mode = payload.pricing_mode
        changed = True
    if changed:
        _sync_category_offers(db, cat.name, cat.pricing_mode or 'per_person')
        cat.updated_at = datetime.now(timezone.utc)
        db.commit()
    db.refresh(cat)
    return _category_out(cat)


@router.post('/admin/suppliers/categories/{category_id}/logo', response_model=SupplierCategoryOut)
def admin_upload_category_logo(category_id: str, file: UploadFile = File(...), db: Session = Depends(get_db), _: User = Depends(require_admin)):
    cat = db.query(SupplierCategory).filter(SupplierCategory.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail='Category not found')
    content_type = (file.content_type or '').split(';')[0].strip().lower()
    if content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=400, detail='Only JPEG, PNG, WEBP or GIF images are allowed')
    content = file.file.read(MAX_IMAGE_BYTES + 1)
    if len(content) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=400, detail='Each image must be smaller than 2 MB')
    if not content:
        raise HTTPException(status_code=400, detail='Empty image')
    cat.logo_content_type = content_type
    cat.logo_data = base64.b64encode(content).decode('ascii')
    cat.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(cat)
    return _category_out(cat)


@router.delete('/admin/suppliers/categories/{category_id}/logo', response_model=SupplierCategoryOut)
def admin_delete_category_logo(category_id: str, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    cat = db.query(SupplierCategory).filter(SupplierCategory.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail='Category not found')
    cat.logo_content_type = None
    cat.logo_data = None
    cat.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(cat)
    return _category_out(cat)


@router.delete('/admin/suppliers/categories/{category_id}')
def admin_delete_category(category_id: str, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    cat = db.query(SupplierCategory).filter(SupplierCategory.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail='Category not found')
    in_use = db.query(SupplierProfile).filter(SupplierProfile.category == cat.name).first()
    if in_use:
        raise HTTPException(status_code=400, detail='Cette catégorie contient encore des prestataires. Supprimez-les ou changez leur catégorie avant de la supprimer.')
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


def _pack_summary(name: str, tag: str, description: str, items: list[dict], budget: float, guests: int, target_cats: list[str]) -> dict:
    total = round(sum(i['estimated_total'] for i in items), 3)
    covered = {i['category'] for i in items}
    missing = [c for c in target_cats if c not in covered]
    return {
        'name': name,
        'tag': tag,
        'description': description,
        'total': total,
        'per_person_cost': round(total / max(guests, 1), 3),
        'remaining_budget': round(budget - total, 3),
        'categories_count': len(covered),
        'selected_count': len(target_cats),
        'is_complete': not missing,
        'missing_categories': missing,
        'items': items,
    }


@router.post('/suppliers/recommendations')
def recommend_suppliers(payload: dict, db: Session = Depends(get_db)):
    budget = float(payload.get('budget') or 0)
    guests = int(payload.get('guests') or 1)
    if guests < 1:
        guests = 1
    if budget <= 0:
        raise HTTPException(status_code=400, detail='Budget must be greater than 0')

    raw_cats = payload.get('categories')
    requested_cats: list[str] = []
    if isinstance(raw_cats, list):
        seen_cats: set[str] = set()
        for c in raw_cats:
            name = str(c or '').strip()
            if name and name not in seen_cats:
                seen_cats.add(name)
                requested_cats.append(name)

    cat_modes = _pricing_modes_map(db)
    cat_order = [c.name for c in db.query(SupplierCategory).order_by(SupplierCategory.name.asc()).all()]

    suppliers = (db.query(SupplierProfile)
                 .options(
                     selectinload(SupplierProfile.offers).selectinload(SupplierOffer.images),
                     selectinload(SupplierProfile.offers).selectinload(SupplierOffer.blocked_dates),
                     selectinload(SupplierProfile.offers).joinedload(SupplierOffer.supplier),
                 )
                 .filter(SupplierProfile.is_active == True).all())  # noqa: E712

    guest_compatible: dict[str, list[dict]] = {}
    for s in suppliers:
        mode = cat_modes.get(s.category, 'per_person')
        for o in s.offers:
            if not o.is_active:
                continue
            price = round(float(o.price_per_person or 0), 3)
            if mode == 'flat':
                total = price
                min_g = 1
                max_g = None
                qty_for_client = 1
            else:
                min_g = o.min_guests or 1
                max_g = o.max_guests
                if guests < min_g or (max_g is not None and guests > max_g):
                    continue
                total = round(price * guests, 3)
                qty_for_client = guests
            item = {
                'supplier_id': s.id,
                'company_name': s.company_name,
                'category': s.category,
                'city': s.city,
                'offer_id': o.id,
                'offer_title': o.title,
                'offer_description': o.description,
                'price_per_person': price,
                'pricing_mode': mode,
                'min_guests': min_g,
                'max_guests': max_g,
                'guests': qty_for_client,
                'estimated_total': total,
                'per_person_equiv': round(total / guests, 3),
                'remaining_budget': round(budget - total, 3),
                'availability_mode': o.availability_mode or 'none',
                'daily_capacity': o.daily_capacity,
                'images': [OfferImageResponse(id=img.id, url=f'/api/v1/offer-images/{img.id}').model_dump() for img in sorted(o.images, key=lambda i: (i.created_at, i.id))],
                'blocked_dates': [b.blocked_date.isoformat() for b in sorted(o.blocked_dates, key=lambda b: b.blocked_date)],
            }
            guest_compatible.setdefault(s.category, []).append(item)

    for cat in guest_compatible:
        guest_compatible[cat].sort(key=lambda x: (x['estimated_total'], x['offer_id']))

    target_cats = requested_cats if requested_cats else (cat_order if cat_order else sorted(guest_compatible.keys()))
    active_target_cats = [c for c in target_cats if guest_compatible.get(c)]

    min_complete_budget: float | None = None
    unavailable_categories = [c for c in target_cats if not guest_compatible.get(c)]
    if active_target_cats and not unavailable_categories:
        min_complete_budget = round(sum(guest_compatible[c][0]['estimated_total'] for c in active_target_cats), 3)

    budget_pools = {c: [it for it in guest_compatible[c] if it['estimated_total'] <= budget + 1e-6] for c in active_target_cats}
    coverable_cats = [c for c in active_target_cats if budget_pools[c]]

    def combo_key(items: list[dict]) -> tuple[str, ...]:
        return tuple(sorted(i['offer_id'] for i in items))

    complete_raw: list[tuple[float, tuple[str, ...], list[dict]]] = []
    seen_complete: set[tuple[str, ...]] = set()
    total_combinations = 0
    combinations_capped = False

    if coverable_cats and len(coverable_cats) == len(target_cats):
        ordered_cats = sorted(coverable_cats, key=lambda c: (len(budget_pools[c]), c))
        suffix_min = [0.0] * (len(ordered_cats) + 1)
        for idx in range(len(ordered_cats) - 1, -1, -1):
            suffix_min[idx] = suffix_min[idx + 1] + budget_pools[ordered_cats[idx]][0]['estimated_total']
        max_visits = 30000
        max_stored = 5000
        visits = 0

        def dfs(pos: int, running: float, chosen: list[dict]) -> None:
            nonlocal visits, total_combinations, combinations_capped
            if combinations_capped:
                return
            visits += 1
            if visits > max_visits:
                combinations_capped = True
                return
            if running + suffix_min[pos] > budget + 1e-6:
                return
            if pos == len(ordered_cats):
                total_combinations += 1
                items_copy = list(chosen)
                key = combo_key(items_copy)
                if key not in seen_complete:
                    seen_complete.add(key)
                    if len(complete_raw) < max_stored:
                        complete_raw.append((round(running, 3), key, items_copy))
                return
            for it in budget_pools[ordered_cats[pos]]:
                nt = running + it['estimated_total']
                if nt > budget + 1e-6:
                    break
                chosen.append(it)
                dfs(pos + 1, nt, chosen)
                chosen.pop()
                if combinations_capped:
                    return

        dfs(0, 0.0, [])
        if len(complete_raw) < total_combinations and not combinations_capped:
            combinations_capped = True

    complete_raw.sort(key=lambda x: (x[0], x[1]))
    complete_items_list = [entry[2] for entry in complete_raw]

    packs: list[dict] = []
    packs_keys: set[tuple[str, ...]] = set()

    def add_pack(pack: dict) -> None:
        k = combo_key(pack['items'])
        if k in packs_keys:
            return
        packs_keys.add(k)
        packs.append(pack)

    combinations_views: list[dict] = []
    if complete_items_list:
        cheapest = complete_items_list[0]
        add_pack(_pack_summary('Pack Essentiel', 'Le moins cher', 'La combinaison complète la moins chère qui contient tous vos choix.', cheapest, budget, guests, target_cats))

        target_spend = budget * 0.85
        ranked_balance = sorted(complete_items_list, key=lambda items: (abs(sum(i['estimated_total'] for i in items) - target_spend), sum(i['estimated_total'] for i in items)))
        balanced_pick = next((it for it in ranked_balance if combo_key(it) not in packs_keys), ranked_balance[0])
        add_pack(_pack_summary('Pack Équilibre', 'Meilleur équilibre', 'Une répartition équilibrée qui profite au mieux de votre enveloppe.', balanced_pick, budget, guests, target_cats))

        premium_items = _greedy_premium(budget_pools, active_target_cats, budget)
        if premium_items and len(packs) < 3:
            add_pack(_pack_summary('Pack Premium', 'Le plus complet', 'Le maximum de prestations avec votre budget sans rien sacrifier.', premium_items, budget, guests, target_cats))
        for items in complete_items_list:
            if len(packs) >= 3:
                break
            add_pack(_pack_summary('Combinaison complète', 'Complet', 'Contient toutes les catégories que vous avez choisies.', items, budget, guests, target_cats))

        for idx, items in enumerate(complete_items_list[:50], start=1):
            combinations_views.append(_pack_summary(f'Combinaison {idx}', 'Complet', 'Contient toutes les catégories que vous avez choisies.', items, budget, guests, target_cats))
    else:
        partial_candidates: dict[tuple[str, ...], list[dict]] = {}
        orders = [
            sorted(active_target_cats, key=lambda c: guest_compatible[c][0]['estimated_total']),
            list(active_target_cats),
            sorted(active_target_cats, key=lambda c: -guest_compatible[c][0]['estimated_total']),
        ]
        variants: list[list[dict]] = []
        for order_idx, order in enumerate(orders):
            for k in range(0, 4):
                chosen: list[dict] = []
                running = 0.0
                for cat in order:
                    pool = budget_pools.get(cat) or []
                    pool_sorted = pool[k:] + pool[:k] if pool else []
                    for it in pool_sorted:
                        if running + it['estimated_total'] <= budget + 1e-6:
                            chosen.append(it)
                            running += it['estimated_total']
                            break
                if chosen:
                    key = combo_key(chosen)
                    if key not in partial_candidates:
                        partial_candidates[key] = chosen
        partial_list = sorted(partial_candidates.values(), key=lambda items: (-len({i['category'] for i in items}), round(sum(i['estimated_total'] for i in items), 3)))
        for idx, items in enumerate(partial_list[:50], start=1):
            view = _pack_summary(
                f'Sélection partielle {idx}' if idx > 3 else ('Sélection conseillée' if idx == 1 else f'Alternative {idx - 1}'),
                f"{len({i['category'] for i in items})}/{len(target_cats)} choix" if target_cats else f"{len({i['category'] for i in items})} catégories",
                'Ces combinaisons respectent votre budget mais ne couvrent pas toutes les catégories choisies.',
                items,
                budget,
                guests,
                target_cats,
            )
            combinations_views.append(view)
            if len(packs) < 3:
                add_pack(view)

    display_cats = requested_cats if requested_cats else sorted(guest_compatible.keys())
    matches: list[dict] = []
    by_category: dict[str, list] = {}
    for cat in display_cats:
        fits = [it for it in guest_compatible.get(cat, []) if it['estimated_total'] <= budget + 1e-6]
        if fits:
            by_category[cat] = fits
            matches.extend(fits)
    matches.sort(key=lambda x: (x['category'], x['estimated_total']))

    return {
        'budget': budget,
        'guests': guests,
        'total_matches': len(matches),
        'by_category': by_category,
        'matches': matches,
        'packs': packs,
        'combinations': combinations_views,
        'total_combinations': total_combinations if complete_items_list else 0,
        'combinations_capped': combinations_capped,
        'selected_categories': target_cats,
        'min_complete_budget': min_complete_budget,
        'unavailable_categories': unavailable_categories,
        'all_selected_available': not unavailable_categories,
    }


def _greedy_premium(budget_pools: dict[str, list[dict]], cats: list[str], budget: float) -> list[dict]:
    active = [c for c in cats if budget_pools.get(c)]
    if not active:
        return []
    chosen = {c: budget_pools[c][0] for c in active}
    total = sum(i['estimated_total'] for i in chosen.values())
    improved = True
    while improved:
        improved = False
        best_gain = 0.0
        best_swap: tuple[str, dict] | None = None
        for c in active:
            cur = chosen[c]['estimated_total']
            for candidate in budget_pools[c]:
                gain = candidate['estimated_total'] - cur
                if gain > best_gain and total + gain <= budget + 1e-6:
                    best_gain = gain
                    best_swap = (c, candidate)
        if best_swap is not None:
            chosen[best_swap[0]] = best_swap[1]
            total += best_gain
            improved = True
    ordered = [chosen[c] for c in active]
    ordered.sort(key=lambda i: i['category'])
    return ordered


@router.post('/admin/suppliers', response_model=SupplierAccountResponse, status_code=status.HTTP_201_CREATED)
def admin_create_supplier(payload: SupplierCreateRequest, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    if db.query(User).filter(User.email == payload.email.lower()).first():
        raise HTTPException(status_code=400, detail='Email already registered')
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
        category=payload.category.strip(),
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
            setattr(profile, field, data[field].strip() if field == 'category' else data[field])
    if 'category' in data and data['category']:
        mode = _effective_pricing_mode(db, profile.category)
        _sync_category_offers(db, profile.category, mode, supplier_id=profile.id)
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
            setattr(profile, field, payload[field].strip() if field == 'category' else payload[field])
    if 'category' in payload and payload['category']:
        mode = _effective_pricing_mode(db, profile.category)
        _sync_category_offers(db, profile.category, mode, supplier_id=profile.id)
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
    mode = _effective_pricing_mode(db, profile.category)
    offer_data = payload.model_dump()
    if mode == 'flat':
        offer_data['min_guests'] = 1
        offer_data['max_guests'] = None
    elif offer_data['max_guests'] is not None and offer_data['max_guests'] < offer_data['min_guests']:
        raise HTTPException(status_code=400, detail='max_guests must be >= min_guests')
    if offer_data['availability_mode'] == 'stock' and (offer_data['daily_capacity'] is None or offer_data['daily_capacity'] < 1):
        raise HTTPException(status_code=400, detail='daily_capacity is required for stock mode')
    if offer_data['availability_mode'] == 'none':
        offer_data['daily_capacity'] = None
    offer = SupplierOffer(id=str(uuid.uuid4()), supplier_id=profile.id, pricing_mode=mode, **offer_data)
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
    mode = _effective_pricing_mode(db, profile.category)
    data = payload.model_dump()
    if mode == 'flat':
        data['min_guests'] = 1
        data['max_guests'] = None
    elif data.get('max_guests') is not None and data['max_guests'] < data.get('min_guests', 1):
        raise HTTPException(status_code=400, detail='max_guests must be >= min_guests')
    data['pricing_mode'] = mode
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
    is_flat = (offer.pricing_mode or 'per_person') == 'flat'
    min_qty = 1 if is_flat else max(int(offer.min_guests or 1), 1)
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
    is_flat = (offer.pricing_mode or 'per_person') == 'flat'
    qty = 1 if is_flat else payload.quantity
    min_guests = max(int(offer.min_guests or 1), 1)
    if not is_flat and qty < min_guests:
        raise HTTPException(status_code=400, detail=f'Quantité minimale : {min_guests}')
    if not is_flat and offer.max_guests and qty > int(offer.max_guests):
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
        if cap is not None and booked + qty > cap:
            remaining = max(cap - booked, 0)
            raise HTTPException(status_code=400, detail=f'Not enough availability for this date. Remaining: {remaining}')
    recent = db.query(OfferBooking).filter(
        OfferBooking.offer_id == offer.id,
        OfferBooking.customer_phone == payload.customer_phone,
        OfferBooking.booking_date == payload.booking_date,
        OfferBooking.quantity == qty,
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
        quantity=qty,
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
