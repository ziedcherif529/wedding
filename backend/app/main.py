from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import get_settings
from app.core.database import Base, engine

settings = get_settings()
app = FastAPI(title=settings.APP_NAME, version='0.1.0', docs_url='/docs', redoc_url='/redoc')

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in settings.CORS_ORIGINS.split(',') if origin.strip()],
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)

Base.metadata.create_all(bind=engine)

try:
    import uuid
    from sqlalchemy.orm import Session
    from app.models.user import User
    from app.models.workspace import Workspace
    from app.core.security import hash_password

    db = Session(bind=engine)
    admin_email = settings.ADMIN_EMAIL.strip()
    admin_password = settings.ADMIN_PASSWORD
    if not admin_email or not admin_password:
        db.close()
    else:
        old_admin = db.query(User).filter(User.email == 'admin@smartlife.tn').first()
        if old_admin and not db.query(User).filter(User.email == admin_email).first():
            old_admin.email = admin_email
            old_admin.full_name = 'e-wed Admin'
            db.commit()
        if not db.query(User).filter(User.email == admin_email).first():
            admin = User(
                id=str(uuid.uuid4()),
                full_name='e-wed Admin',
                email=admin_email,
                password_hash=hash_password(admin_password),
                role='ADMIN',
                is_verified=True,
            )
            db.add(admin)
            db.flush()
            db.add(Workspace(id=str(uuid.uuid4()), name='e-wed admin workspace', slug='admin', owner_id=admin.id))
            db.commit()
        db.close()
except Exception:
    pass

app.include_router(api_router)


@app.get('/')
def root():
    return {'app': settings.APP_NAME, 'status': 'running'}

