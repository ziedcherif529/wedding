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

def _ensure_supplier_offer_columns():
    from sqlalchemy import text
    stmts = [
        "ALTER TABLE supplier_offers ADD COLUMN IF NOT EXISTS availability_mode VARCHAR DEFAULT 'none'",
        "ALTER TABLE supplier_offers ADD COLUMN IF NOT EXISTS daily_capacity INTEGER",
    ]
    sqlite_stmts = [
        "ALTER TABLE supplier_offers ADD COLUMN availability_mode VARCHAR DEFAULT 'none'",
        "ALTER TABLE supplier_offers ADD COLUMN daily_capacity INTEGER",
    ]
    with engine.begin() as conn:
        for stmt, sqlite_stmt in zip(stmts, sqlite_stmts):
            try:
                if engine.dialect.name == 'sqlite':
                    conn.execute(text(sqlite_stmt))
                else:
                    conn.execute(text(stmt))
            except Exception:
                pass

try:
    _ensure_supplier_offer_columns()
except Exception:
    pass


def _ensure_offer_booking_columns():
    from sqlalchemy import text
    if engine.dialect.name == 'sqlite':
        with engine.begin() as conn:
            info = conn.execute(text('PRAGMA table_info(offer_bookings)')).mappings().all()
            if not info:
                return
            booking_date = next((row for row in info if row['name'] == 'booking_date'), None)
            if not booking_date or not booking_date['notnull']:
                return
            conn.execute(text('PRAGMA foreign_keys=off'))
            conn.execute(text('ALTER TABLE offer_bookings RENAME TO offer_bookings_old'))
            conn.execute(text('''
                CREATE TABLE offer_bookings (
                    id VARCHAR NOT NULL,
                    offer_id VARCHAR NOT NULL,
                    supplier_id VARCHAR NOT NULL,
                    booking_date DATE,
                    quantity INTEGER NOT NULL,
                    customer_name VARCHAR,
                    customer_phone VARCHAR,
                    note TEXT,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    PRIMARY KEY (id),
                    FOREIGN KEY(offer_id) REFERENCES supplier_offers (id),
                    FOREIGN KEY(supplier_id) REFERENCES supplier_profiles (id)
                )
            '''))
            conn.execute(text('''
                INSERT INTO offer_bookings (id, offer_id, supplier_id, booking_date, quantity, customer_name, customer_phone, note, created_at)
                SELECT id, offer_id, supplier_id, booking_date, quantity, customer_name, customer_phone, note, created_at FROM offer_bookings_old
            '''))
            conn.execute(text('DROP TABLE offer_bookings_old'))
            conn.execute(text('CREATE INDEX IF NOT EXISTS ix_offer_bookings_id ON offer_bookings (id)'))
            conn.execute(text('CREATE INDEX IF NOT EXISTS ix_offer_bookings_offer_id ON offer_bookings (offer_id)'))
            conn.execute(text('CREATE INDEX IF NOT EXISTS ix_offer_bookings_supplier_id ON offer_bookings (supplier_id)'))
            conn.execute(text('CREATE INDEX IF NOT EXISTS ix_offer_bookings_booking_date ON offer_bookings (booking_date)'))
            conn.execute(text('PRAGMA foreign_keys=on'))
    else:
        with engine.begin() as conn:
            try:
                conn.execute(text('ALTER TABLE offer_bookings ALTER COLUMN booking_date DROP NOT NULL'))
            except Exception:
                pass


try:
    _ensure_offer_booking_columns()
except Exception:
    pass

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

