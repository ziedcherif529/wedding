from datetime import datetime, timedelta, timezone
import uuid

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.config import get_settings
from app.core.security import create_access_token, create_refresh_token, get_current_user, verify_password

settings = get_settings()
from app.models.refresh_token import RefreshToken
from app.models.user import User
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse, UserResponse

router = APIRouter(prefix='/auth', tags=['auth'])


@router.post('/register', response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Customer registration is disabled')


@router.post('/login', response_model=TokenResponse)
def login(payload: LoginRequest, response: Response, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail='Incorrect email or password')
    if user.role not in ('ADMIN', 'SUPPLIER'):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Espace réservé aux administrateurs et prestataires')
    access_token = create_access_token(user.email)
    refresh_token = create_refresh_token(user.email)
    db.add(RefreshToken(id=str(uuid.uuid4()), user_id=user.id, token_hash=refresh_token, expires_at=datetime.now(timezone.utc) + timedelta(days=7)))
    db.commit()
    is_prod = settings.APP_ENV == 'production'
    response.set_cookie(key='refresh_token', value=refresh_token, httponly=True, samesite='none' if is_prod else 'lax', secure=is_prod)
    return TokenResponse(access_token=access_token, refresh_token=refresh_token, user=UserResponse.model_validate(user))


@router.post('/refresh', response_model=TokenResponse)
def refresh(payload: dict | None = None, db: Session = Depends(get_db)):
    raw = None
    if payload:
        raw = payload.get('refresh_token')
    if not raw:
        raise HTTPException(status_code=400, detail='Refresh token required')
    from app.core.security import decode_token

    payload_data = decode_token(raw)
    email = payload_data.get('sub')
    db_user = db.query(User).filter(User.email == email).first()
    if not db_user:
        raise HTTPException(status_code=401, detail='Invalid refresh token')
    access_token = create_access_token(email)
    return TokenResponse(access_token=access_token, refresh_token=raw)


@router.post('/logout')
def logout(response: Response):
    response.delete_cookie('refresh_token')
    return {'message': 'Logged out successfully'}


@router.get('/me', response_model=UserResponse)
def me(current_user: User = Depends(get_current_user)):
    return current_user
