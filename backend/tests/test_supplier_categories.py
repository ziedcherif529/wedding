import base64

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

PNG_1X1 = base64.b64decode(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
)


def admin_headers() -> dict:
    login = client.post('/api/v1/auth/login', json={'email': 'qa-admin@e-wed.tn', 'password': 'QaAdmin123!'})
    assert login.status_code == 200, login.text
    return {'Authorization': f"Bearer {login.json()['access_token']}"}


def create_category(h: dict, name: str, mode: str = 'per_person') -> dict:
    r = client.post('/api/v1/admin/suppliers/categories', json={'name': name, 'pricing_mode': mode}, headers=h)
    assert r.status_code == 201, r.text
    return r.json()


def create_supplier(h: dict, company: str, category: str, email: str, password: str = 'suppass123') -> dict:
    r = client.post('/api/v1/admin/suppliers', json={
        'full_name': company,
        'email': email,
        'password': password,
        'company_name': company,
        'category': category,
        'city': 'Tunis',
    }, headers=h)
    assert r.status_code == 201, r.text
    body = r.json()
    login = client.post('/api/v1/auth/login', json={'email': email, 'password': password})
    assert login.status_code == 200, login.text
    body['headers'] = {'Authorization': f"Bearer {login.json()['access_token']}"}
    return body


def create_offer(sh: dict, title: str, price: float, min_guests: int = 1, max_guests: int | None = None) -> dict:
    r = client.post('/api/v1/supplier/offers', json={
        'title': title,
        'price_per_person': price,
        'min_guests': min_guests,
        'max_guests': max_guests,
        'availability_mode': 'none',
    }, headers=sh)
    assert r.status_code == 201, r.text
    return r.json()


def test_no_auto_seed_and_category_crud_permissions():
    assert client.get('/api/v1/suppliers/categories').json() == []
    assert client.get('/api/v1/suppliers').json() == []

    h = admin_headers()
    sup = create_supplier(h, 'Supplier Non Admin', 'Salle', 'nonadmin@test.tn')
    uh = sup['headers']
    assert client.post('/api/v1/admin/suppliers/categories', json={'name': 'Salle'}, headers=uh).status_code == 403
    assert client.post('/api/v1/admin/suppliers/categories', json={'name': 'Salle'}).status_code in (401, 403)

    c1 = create_category(h, 'Salle', 'flat')
    assert c1['pricing_mode'] == 'flat'
    assert c1['logo_url'] is None
    c2 = create_category(h, 'Traiteur')
    assert c2['pricing_mode'] == 'per_person'

    assert client.get('/api/v1/suppliers/categories').json() != []
    # Re-GET must never re-seed defaults
    names = {c['name'] for c in client.get('/api/v1/suppliers/categories').json()}
    assert names == {'Salle', 'Traiteur'}

    assert client.post('/api/v1/admin/suppliers/categories', json={'name': 'salle'}, headers=h).status_code == 400
    assert client.post('/api/v1/admin/suppliers/categories', json={'name': 'Robe', 'pricing_mode': 'weird'}, headers=h).status_code == 422


def test_logo_upload_replace_delete_and_rename_sync():
    h = admin_headers()
    cat = create_category(h, 'Salle & Jardin', 'flat')
    cid = cat['id']

    r = client.post(
        f'/api/v1/admin/suppliers/categories/{cid}/logo',
        files={'file': ('logo.png', PNG_1X1, 'image/png')},
        headers=h,
    )
    assert r.status_code == 200, r.text
    url1 = r.json()['logo_url']
    assert url1 and f'/api/v1/suppliers/categories/{cid}/logo?v=' in url1

    pub = client.get(url1)
    assert pub.status_code == 200
    assert pub.headers['content-type'].startswith('image/png')
    assert pub.content == PNG_1X1

    listed = client.get('/api/v1/suppliers/categories').json()
    assert listed[0]['logo_url'] == url1

    bad = client.post(
        f'/api/v1/admin/suppliers/categories/{cid}/logo',
        files={'file': ('x.txt', b'hello', 'text/plain')},
        headers=h,
    )
    assert bad.status_code == 400

    r2 = client.post(
        f'/api/v1/admin/suppliers/categories/{cid}/logo',
        files={'file': ('logo2.png', PNG_1X1 + b'extra', 'image/png')},
        headers=h,
    )
    url2 = r2.json()['logo_url']
    assert url2 != url1
    assert client.get(url2).content == PNG_1X1 + b'extra'

    sup = create_supplier(h, 'Domaine Test', 'Salle & Jardin', 'domaine@test.tn')
    offer = create_offer(sup['headers'], 'Forfait Bronze', 5000, min_guests=50, max_guests=300)
    assert offer['pricing_mode'] == 'flat'
    assert offer['min_guests'] == 1 and offer['max_guests'] is None

    # Rename category updates supplier profile + offers stay synced
    upd = client.put(f'/api/v1/admin/suppliers/categories/{cid}', json={'name': 'Salles royales'}, headers=h)
    assert upd.status_code == 200, upd.text
    me = client.get('/api/v1/supplier/me', headers=sup['headers']).json()
    assert me['category'] == 'Salles royales'
    offers = client.get('/api/v1/supplier/offers', headers=sup['headers']).json()
    assert offers[0]['pricing_mode'] == 'flat'

    # Switch pricing mode to per_person syncs offers
    upd2 = client.put(f'/api/v1/admin/suppliers/categories/{cid}', json={'pricing_mode': 'per_person'}, headers=h)
    assert upd2.status_code == 200
    assert upd2.json()['pricing_mode'] == 'per_person'
    offers2 = client.get('/api/v1/supplier/offers', headers=sup['headers']).json()
    assert offers2[0]['pricing_mode'] == 'per_person'

    # Delete blocked while supplier uses it
    blocked_del = client.delete(f'/api/v1/admin/suppliers/categories/{cid}', headers=h)
    assert blocked_del.status_code == 400

    # Delete logo clears it
    dlogo = client.delete(f'/api/v1/admin/suppliers/categories/{cid}/logo', headers=h)
    assert dlogo.status_code == 200 and dlogo.json()['logo_url'] is None
    assert client.get(url2).status_code == 404

    # Deleting supplier then category works and nothing re-seeds
    assert client.delete(f"/api/v1/admin/suppliers/{sup['supplier']['id']}", headers=h).status_code == 200
    assert client.delete(f'/api/v1/admin/suppliers/categories/{cid}', headers=h).status_code == 200
    assert client.get('/api/v1/suppliers/categories').json() == []


def test_flat_booking_quantity_and_per_person_minimum():
    h = admin_headers()
    create_category(h, 'DJ', 'flat')
    create_category(h, 'Photo', 'per_person')
    dj_sup = create_supplier(h, 'DJ Flat', 'DJ', 'dj@test.tn')
    ph_sup = create_supplier(h, 'Photo Perso', 'Photo', 'ph@test.tn')

    dj_offer = create_offer(dj_sup['headers'], 'Soirée Premium', 1800, min_guests=200)
    ph_offer = create_offer(ph_sup['headers'], 'Pack Photo', 50, min_guests=100, max_guests=500)

    assert dj_offer['pricing_mode'] == 'flat'
    assert ph_offer['pricing_mode'] == 'per_person'

    pub_dj = client.get('/api/v1/suppliers').json()
    assert pub_dj[0]['offers'][0]['pricing_mode'] in ('flat', 'per_person')

    # per_person below min_guests -> 400
    low = client.post(f"/api/v1/suppliers/offers/{ph_offer['id']}/bookings", json={
        'quantity': 50, 'customer_name': 'Sarra Ben Ali', 'customer_phone': '+216 20 123 456',
    })
    assert low.status_code == 400

    # flat booking with arbitrary quantity is stored as 1 forfait
    flat_bk = client.post(f"/api/v1/suppliers/offers/{dj_offer['id']}/bookings", json={
        'quantity': 150, 'customer_name': 'Sarra Ben Ali', 'customer_phone': '+216 20 123 456',
    })
    assert flat_bk.status_code == 201, flat_bk.text
    assert flat_bk.json()['quantity'] == 1


def test_budget_combinations_all_selected_categories_and_fallback():
    h = admin_headers()
    create_category(h, 'Salle', 'flat')
    create_category(h, 'Traiteur', 'per_person')
    create_category(h, 'DJ', 'flat')

    salle1 = create_supplier(h, 'Salle A', 'Salle', 'sallea@test.tn')
    create_offer(salle1['headers'], 'Salle Gold', 8000)
    create_offer(salle1['headers'], 'Salle Silver', 6000)

    traiteur1 = create_supplier(h, 'Traiteur A', 'Traiteur', 'traiteura@test.tn')
    create_offer(traiteur1['headers'], 'Menu 60', 60, min_guests=50, max_guests=500)
    create_offer(traiteur1['headers'], 'Menu 40', 40, min_guests=50, max_guests=500)

    dj1 = create_supplier(h, 'DJ A', 'DJ', 'dja@test.tn')
    create_offer(dj1['headers'], 'DJ Pack 2000', 2000)
    create_offer(dj1['headers'], 'DJ Pack 3500', 3500)

    # Budget 20 000 for 200 guests with Salle + Traiteur + DJ:
    # cheapest per cat: 6000 + 40*200 (8000) + 2000 = 16000
    r = client.post('/api/v1/suppliers/recommendations', json={
        'budget': 20000, 'guests': 200, 'categories': ['Salle', 'Traiteur', 'DJ'],
    })
    assert r.status_code == 200, r.text
    data = r.json()
    assert data['min_complete_budget'] == 16000
    assert set(data['selected_categories']) == {'Salle', 'Traiteur', 'DJ'}
    assert data['total_combinations'] >= 1
    assert len(data['combinations']) >= 1
    assert data['packs'][0]['name'] == 'Pack Essentiel'
    assert data['packs'][0]['is_complete'] is True

    for pack in data['packs'] + data['combinations']:
        cats = {it['category'] for it in pack['items']}
        assert cats == {'Salle', 'Traiteur', 'DJ'}, pack
        expected = sum((it['price_per_person'] if it['pricing_mode'] == 'flat' else it['price_per_person'] * 200) for it in pack['items'])
        assert abs(pack['total'] - expected) < 0.01
        assert pack['total'] <= 20000
        assert abs(pack['per_person_cost'] - round(pack['total'] / 200, 3)) < 0.01

    # Default empty categories -> all categories
    r_all = client.post('/api/v1/suppliers/recommendations', json={'budget': 20000, 'guests': 200, 'categories': []})
    assert r_all.status_code == 200
    assert set(r_all.json()['selected_categories']) == {'Salle', 'Traiteur', 'DJ'}
    for pack in r_all.json()['combinations']:
        assert pack['is_complete'] is True
        assert {it['category'] for it in pack['items']} == {'Salle', 'Traiteur', 'DJ'}

    # Too-small budget -> exact min_complete_budget + partial combinations marked is_complete False
    r_low = client.post('/api/v1/suppliers/recommendations', json={
        'budget': 10000, 'guests': 200, 'categories': ['Salle', 'Traiteur', 'DJ'],
    })
    assert r_low.status_code == 200
    low_data = r_low.json()
    assert low_data['min_complete_budget'] == 16000
    assert low_data['total_combinations'] == 0
    assert low_data['combinations'], 'expected partial combinations'
    assert len(low_data['packs']) <= 3 and len(low_data['packs']) >= 1
    for pack in low_data['combinations'] + low_data['packs']:
        assert pack['is_complete'] is False
        assert len(pack['missing_categories']) >= 1
        assert pack['total'] <= 10000
