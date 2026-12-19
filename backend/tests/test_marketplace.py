from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def _register_provider(email: str):
    response = client.post('/api/v1/auth/register', json={
        'full_name': 'Provider Owner',
        'email': email,
        'password': 'secret123',
        'role': 'PROVIDER',
    })
    assert response.status_code == 201, response.text
    assert response.json()['role'] == 'PROVIDER'
    login = client.post('/api/v1/auth/login', json={'email': email, 'password': 'secret123'})
    assert login.status_code == 200, login.text
    return {'Authorization': f"Bearer {login.json()['access_token']}"}


def test_provider_profile_and_listings_crud():
    headers = _register_provider('provider@example.com')

    profile = client.post('/api/v1/marketplace/providers', headers=headers, json={
        'business_name': 'Espace Noces',
        'category': 'VENUE',
        'city': 'Tunis',
        'phone': '+216 12 345 678',
        'description': 'Salle de fêtes et espaces de réception',
        'price_from': 1500,
    })
    assert profile.status_code == 201, profile.text
    profile_id = profile.json()['id']

    listing = client.post('/api/v1/marketplace/listings', headers=headers, json={
        'name': 'Grande salle',
        'description': '300 places, décoration incluse',
        'price': 1500,
    })
    assert listing.status_code == 201, listing.text
    listing_id = listing.json()['id']

    public = client.get('/api/v1/marketplace/listings?category=VENUE&city=Tunis')
    assert public.status_code == 200, public.text
    assert any(item['id'] == listing_id for item in public.json())

    providers = client.get('/api/v1/marketplace/providers?search=espace')
    assert providers.status_code == 200, providers.text
    assert any(item['id'] == profile_id for item in providers.json())

    updated = client.patch(f'/api/v1/marketplace/listings/{listing_id}', headers=headers, json={'price': 1800})
    assert updated.status_code == 200, updated.text
    assert updated.json()['price'] == 1800

    deleted = client.delete(f'/api/v1/marketplace/listings/{listing_id}', headers=headers)
    assert deleted.status_code == 204, deleted.text


def test_provider_marketplace_requires_provider_role():
    client.post('/api/v1/auth/register', json={
        'full_name': 'Regular User',
        'email': 'regular@example.com',
        'password': 'secret123',
    })
    login = client.post('/api/v1/auth/login', json={'email': 'regular@example.com', 'password': 'secret123'})
    headers = {'Authorization': f"Bearer {login.json()['access_token']}"}

    response = client.post('/api/v1/marketplace/providers', headers=headers, json={
        'business_name': 'Not allowed',
        'category': 'OTHER',
    })
    assert response.status_code == 403, response.text
