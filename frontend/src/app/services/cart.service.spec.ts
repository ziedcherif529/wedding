import { TestBed } from '@angular/core/testing';
import { CartService } from './cart.service';

describe('CartService', () => {
  let service: CartService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(CartService);
    service.clear();
  });

  it('merges duplicates using fresh price, explicit guests and new booking date', () => {
    service.add({ offerId: 'o1', supplierId: 's1', supplierName: 'Salle', category: 'Salle / espace', offerTitle: 'Old', pricePerPerson: 100, guests: 50 });
    service.add({ offerId: 'o1', supplierId: 's1', supplierName: 'Salle', category: 'Salle / espace', offerTitle: 'New', pricePerPerson: 120, guests: 80, minGuests: 50, bookingDate: '2027-05-20' });

    expect(service.count()).toBe(1);
    const item = service.items()[0];
    expect(item.guests).toBe(80);
    expect(item.pricePerPerson).toBe(120);
    expect(item.offerTitle).toBe('New');
    expect(item.bookingDate).toBe('2027-05-20');
  });

  it('clamps guests to minGuests and removes only one item on remove', () => {
    service.add({ offerId: 'a', supplierId: 's1', supplierName: 'S', category: 'Decoration', offerTitle: 'A', pricePerPerson: 10, minGuests: 40 });
    service.add({ offerId: 'b', supplierId: 's2', supplierName: 'S2', category: 'Decoration', offerTitle: 'B', pricePerPerson: 10 });
    service.setGuests('a', 5);

    expect(service.items().find((i) => i.key === 'a')!.guests).toBe(40);
    service.remove('a');
    expect(service.count()).toBe(1);
    expect(service.items()[0].key).toBe('b');
  });

  it('sanitizes corrupted localStorage entries without NaN totals', () => {
    localStorage.setItem('ewed_order', JSON.stringify([{ offerId: 'x', pricePerPerson: 'bad', guests: null }, null]));
    const fresh = new CartService();
    expect(Number.isFinite(fresh.total())).toBeTrue();
  });

  it('treats flat forfaits as fixed quantity 1 regardless of guest count', () => {
    service.add({ offerId: 'f1', supplierId: 's1', supplierName: 'DJ', category: 'DJ', offerTitle: 'Forfait Gold', pricePerPerson: 4500, pricingMode: 'flat', guests: 200, minGuests: 50 });
    expect(service.items()[0].guests).toBe(1);
    expect(service.total()).toBe(4500);
    service.setGuests('f1', 120);
    expect(service.items()[0].guests).toBe(1);
  });
});
