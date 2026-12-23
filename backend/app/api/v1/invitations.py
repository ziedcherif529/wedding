import csv
import io
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.orm import Session, joinedload
from sqlalchemy.orm.attributes import flag_modified

from app.core.database import get_db
from app.models.invitation import OrderInvitation
from app.models.supplier import OfferBooking, SupplierOffer
from app.schemas.invitation import InvitationConfig, InvitationResponse, InvitationUpdate, RsvpCreate

router = APIRouter()

THEMES = {
    'disney', 'romantic', 'traditional', 'turkish', 'arabic', 'floral',
    'classic', 'botanical', 'gold', 'blush', 'midnight',
    'minimal', 'rustic', 'royal', 'modern',
}
MODELS = THEMES
FORMATS = {'card', 'video', 'website'}
FONTS = {'serif', 'script', 'sans', 'classic'}
FRAMES = {'double', 'simple', 'ornate', 'none'}
ORNAMENTS = {'flourish', 'stars', 'leaf', 'minimal'}

DEFAULT_PROGRAM = [
    {'time': '17:00', 'label': 'Accueil & cocktail'},
    {'time': '18:30', 'label': 'Cérémonie'},
    {'time': '20:00', 'label': 'Dîner & soirée'},
]


def default_invitation_config(booking: OfferBooking, offer: SupplierOffer | None = None) -> dict:
    d = booking.booking_date.isoformat() if booking.booking_date else ''
    name = (booking.customer_name or '').strip()
    return {
        'title': 'Notre mariage',
        'partner_one': name,
        'partner_two': '',
        'event_date': d,
        'event_time': '17:00',
        'venue': (offer.title if offer else '')[:200],
        'address': '',
        'dress_code': 'Tenue de soirée',
        'message': 'Nous avons le plaisir de vous inviter à célébrer notre union. Votre présence sera notre plus beau cadeau.',
        'theme': 'classic',
        'format': 'card',
        'model': 'classic',
        'font': 'serif',
        'frame': 'double',
        'ornament': 'flourish',
        'accent': '',
        'photo_data': '',
        'background_image_data': '',
        'music_data': '',
        'playful': False,
        'welcome_message': 'T7adher... hedhi invitation mta3 3ersi! 😄',
        'rsvp_contact': booking.customer_phone or '',
        'show_rsvp': True,
        'show_countdown': True,
        'program': list(DEFAULT_PROGRAM),
    }


def ensure_invitation(db: Session, booking: OfferBooking, offer: SupplierOffer | None = None) -> OrderInvitation:
    inv = db.query(OrderInvitation).filter(OrderInvitation.booking_id == booking.id).first()
    if inv:
        return inv
    inv = OrderInvitation(
        id=str(uuid.uuid4()),
        booking_id=booking.id,
        tracking_code=booking.tracking_code,
        config=default_invitation_config(booking, offer),
        rsvps=[],
        is_published=True,
    )
    db.add(inv)
    db.commit()
    db.refresh(inv)
    return inv


def _find_booking(db: Session, code: str, phone: str) -> OfferBooking:
    row = db.query(OfferBooking).options(
        joinedload(OfferBooking.offer).joinedload(SupplierOffer.supplier)
    ).filter(OfferBooking.tracking_code == code.strip().upper()).first()
    if not row or (row.customer_phone or '').strip() != phone.strip():
        raise HTTPException(status_code=404, detail='Commande introuvable')
    return row


def _merged_config(inv: OrderInvitation, booking: OfferBooking, offer: SupplierOffer | None) -> dict:
    base = default_invitation_config(booking, offer)
    saved = inv.config if isinstance(inv.config, dict) else {}
    base.update(saved)
    return base


def _rsvp_summary(rsvps: list[dict]) -> dict[str, int]:
    yes = sum(1 for r in rsvps if r.get('attending'))
    no = sum(1 for r in rsvps if not r.get('attending'))
    people = sum(int(r.get('guests') or 0) for r in rsvps if r.get('attending'))
    return {'yes': yes, 'no': no, 'attending_people': people, 'total': len(rsvps)}


def _response(inv: OrderInvitation, booking: OfferBooking, include_booking: bool = False) -> dict:
    offer = booking.offer if booking else None
    config = _merged_config(inv, booking, offer)
    rsvps = inv.rsvps if isinstance(inv.rsvps, list) else []
    data = {
        'code': booking.tracking_code,
        'config': config,
        'is_published': bool(inv.is_published),
        'rsvps': rsvps if include_booking else rsvps[-40:],
        'rsvp_summary': _rsvp_summary(rsvps),
        'updated_at': inv.updated_at.isoformat() if inv.updated_at else None,
    }
    if include_booking:
        data['booking'] = {
            'tracking_code': booking.tracking_code,
            'offer_title': offer.title if offer else None,
            'supplier_name': offer.supplier.company_name if offer and offer.supplier else None,
            'booking_date': booking.booking_date.isoformat() if booking.booking_date else None,
            'quantity': booking.quantity,
            'customer_name': booking.customer_name,
            'status': booking.status,
        }
    return data


def _validate_config(cfg: InvitationConfig) -> dict:
    data = cfg.model_dump()
    if data['theme'] not in THEMES:
        data['theme'] = 'classic'
    if data['format'] not in FORMATS:
        data['format'] = 'card'
    if data['model'] not in MODELS:
        data['model'] = data['theme'] if data['theme'] in MODELS else 'classic'
    if data['font'] not in FONTS:
        data['font'] = 'serif'
    if data['frame'] not in FRAMES:
        data['frame'] = 'double'
    if data['ornament'] not in ORNAMENTS:
        data['ornament'] = 'flourish'
    if data['photo_data'] and not data['photo_data'].startswith('data:image/'):
        data['photo_data'] = ''
    if len(data['photo_data']) > 4_000_000:
        raise HTTPException(status_code=400, detail='Photo trop volumineuse (max 3 Mo)')
    if data['background_image_data'] and not data['background_image_data'].startswith('data:image/'):
        data['background_image_data'] = ''
    if len(data['background_image_data']) > 4_000_000:
        raise HTTPException(status_code=400, detail='Image de fond trop volumineuse (max 3 Mo)')
    if data['music_data'] and not data['music_data'].startswith('data:audio/'):
        data['music_data'] = ''
    if len(data['music_data']) > 6_000_000:
        raise HTTPException(status_code=400, detail='Son trop volumineux (max 5 Mo)')
    data['program'] = [
        {'time': str(p.get('time', ''))[:30], 'label': str(p.get('label', ''))[:120]}
        for p in data['program'] if isinstance(p, dict) and (p.get('time') or p.get('label'))
    ][:12]
    for key, val in list(data.items()):
        if isinstance(val, str):
            data[key] = val.strip()
    return data


@router.get('/orders/invitation', response_model=InvitationResponse)
def get_order_invitation(code: str, phone: str, db: Session = Depends(get_db)):
    booking = _find_booking(db, code, phone)
    inv = ensure_invitation(db, booking, booking.offer)
    return _response(inv, booking, include_booking=True)


@router.put('/orders/invitation', response_model=InvitationResponse)
def save_order_invitation(payload: InvitationUpdate, code: str, phone: str, db: Session = Depends(get_db)):
    booking = _find_booking(db, code, phone)
    inv = ensure_invitation(db, booking, booking.offer)
    inv.config = _validate_config(payload.config)
    inv.is_published = payload.is_published
    db.commit()
    db.refresh(inv)
    return _response(inv, booking, include_booking=True)


@router.get('/orders/invitation/export')
def export_invitation_responses(code: str, phone: str, db: Session = Depends(get_db)):
    booking = _find_booking(db, code, phone)
    inv = ensure_invitation(db, booking, booking.offer)
    rsvps = inv.rsvps if isinstance(inv.rsvps, list) else []
    summary = _rsvp_summary(rsvps)
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(['Invitation', 'Code de suivi', 'Nom', 'Présence', 'Personnes', 'Message', 'Date de réponse'])
    for r in rsvps:
        writer.writerow([
            inv.config.get('title', 'Notre mariage') if isinstance(inv.config, dict) else 'Notre mariage',
            booking.tracking_code,
            r.get('name', ''),
            'Oui' if r.get('attending') else 'Non',
            int(r.get('guests') or 0) if r.get('attending') else 0,
            r.get('message', ''),
            r.get('created_at', ''),
        ])
    writer.writerow([])
    writer.writerow(['TOTAL', '', f"{summary['yes']} oui / {summary['no']} non", '', summary['attending_people'], '', ''])
    return Response(
        content='\ufeff' + buf.getvalue(),
        media_type='text/csv; charset=utf-8',
        headers={'Content-Disposition': f'attachment; filename="reponses-{booking.tracking_code}.csv"'},
    )


@router.get('/invitations/{code}', response_model=InvitationResponse)
def public_invitation(code: str, db: Session = Depends(get_db)):
    booking = db.query(OfferBooking).options(
        joinedload(OfferBooking.offer).joinedload(SupplierOffer.supplier)
    ).filter(OfferBooking.tracking_code == code.strip().upper()).first()
    if not booking:
        raise HTTPException(status_code=404, detail='Invitation introuvable')
    inv = db.query(OrderInvitation).filter(OrderInvitation.booking_id == booking.id).first()
    if not inv or not inv.is_published:
        raise HTTPException(status_code=404, detail='Invitation introuvable')
    return _response(inv, booking, include_booking=False)


@router.post('/invitations/{code}/rsvp', response_model=InvitationResponse)
def submit_rsvp(code: str, payload: RsvpCreate, db: Session = Depends(get_db)):
    booking = db.query(OfferBooking).filter(OfferBooking.tracking_code == code.strip().upper()).first()
    if not booking:
        raise HTTPException(status_code=404, detail='Invitation introuvable')
    inv = db.query(OrderInvitation).filter(OrderInvitation.booking_id == booking.id).first()
    if not inv or not inv.is_published:
        raise HTTPException(status_code=404, detail='Invitation introuvable')
    rsvps = inv.rsvps if isinstance(inv.rsvps, list) else []
    rsvps.append({
        'name': payload.name.strip(),
        'attending': payload.attending,
        'guests': payload.guests if payload.attending else 0,
        'message': payload.message.strip(),
        'created_at': datetime.now(timezone.utc).isoformat(),
    })
    inv.rsvps = list(rsvps[-500:])
    flag_modified(inv, 'rsvps')
    db.commit()
    db.refresh(inv)
    return _response(inv, booking, include_booking=False)
