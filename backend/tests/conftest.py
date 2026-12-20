import os
import sys
import uuid
from pathlib import Path

import pytest
from sqlalchemy.orm import Session

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

os.environ['APP_ENV'] = 'testing'
os.environ['DATABASE_URL'] = 'sqlite:///./test_smartlife.db'
os.environ['JWT_SECRET_KEY'] = 'smartlife-test-secret-key-32-characters-long'
os.environ['ADMIN_EMAIL'] = 'qa-admin@e-wed.tn'
os.environ['ADMIN_PASSWORD'] = 'QaAdmin123!'

db_path = ROOT / 'test_smartlife.db'
if db_path.exists():
    db_path.unlink()


@pytest.fixture(autouse=True)
def fresh_database():
    from app.core.database import Base, engine
    from app.core.security import hash_password
    from app.models.user import User
    from app.models.workspace import Workspace

    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db = Session(bind=engine)
    admin = User(
        id=str(uuid.uuid4()),
        full_name='QA Admin',
        email='qa-admin@e-wed.tn',
        password_hash=hash_password('QaAdmin123!'),
        role='ADMIN',
        is_verified=True,
    )
    db.add(admin)
    db.flush()
    db.add(Workspace(id=str(uuid.uuid4()), name='QA admin workspace', slug='qa-admin', owner_id=admin.id))
    db.add(User(
        id=str(uuid.uuid4()),
        full_name='Alice Example',
        email='alice@example.com',
        password_hash=hash_password('secret123'),
        role='USER',
        is_verified=True,
    ))
    db.commit()
    db.close()
    yield
