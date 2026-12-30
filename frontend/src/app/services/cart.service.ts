import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface OrderItem {
  key: string;
  offerId: string;
  supplierId: string;
  supplierName: string;
  category: string;
  offerTitle: string;
  pricePerPerson: number;
  guests: number;
  minGuests?: number;
  city?: string | null;
  availabilityMode?: 'none' | 'calendar' | 'stock';
  dailyCapacity?: number | null;
  bookingDate?: string | null;
}

export type OrderItemInput = Omit<OrderItem, 'key' | 'guests'> & { guests?: number };

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly storageKey = 'ewed_order';
  private readonly subject = new BehaviorSubject<OrderItem[]>(this.read());
  readonly items$ = this.subject.asObservable();

  private read(): OrderItem[] {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((e) => e && typeof e.offerId === 'string' && e.offerId)
        .map((e) => {
          const price = Number(e.pricePerPerson);
          const cap = e.dailyCapacity == null || e.dailyCapacity === '' ? null : Number(e.dailyCapacity);
          const minGuests = Math.max(1, Math.floor(Number(e.minGuests)) || 1);
          const guests = this.clampGuests(Number(e.guests), cap, minGuests);
          return {
            key: e.offerId,
            offerId: e.offerId,
            supplierId: String(e.supplierId || ''),
            supplierName: String(e.supplierName || ''),
            category: String(e.category || ''),
            offerTitle: String(e.offerTitle || 'Offre'),
            pricePerPerson: Number.isFinite(price) && price >= 0 ? price : 0,
            guests,
            minGuests,
            city: e.city ?? null,
            availabilityMode: (['none', 'calendar', 'stock'].includes(e.availabilityMode) ? e.availabilityMode : 'none') as 'none' | 'calendar' | 'stock',
            dailyCapacity: cap !== null && Number.isFinite(cap) && cap > 0 ? cap : null,
            bookingDate: typeof e.bookingDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.bookingDate) ? e.bookingDate : null,
          } as OrderItem;
        });
    } catch {
      return [];
    }
  }

  private save(items: OrderItem[]): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(items));
    } catch {}
    this.subject.next(items);
  }

  items(): OrderItem[] { return this.subject.value; }
  count(): number { return this.items().length; }

  private clampGuests(guests: number, dailyCapacity?: number | null, minGuests = 1): number {
    const min = Number.isFinite(minGuests) && minGuests > 0 ? Math.floor(minGuests) : 1;
    const base = Number.isFinite(guests) && guests >= min ? Math.floor(guests) : min;
    return dailyCapacity && dailyCapacity >= min ? Math.min(base, dailyCapacity) : base;
  }

  add(input: OrderItemInput): void {
    const items = this.items();
    const index = items.findIndex((entry) => entry.key === input.offerId);
    const existing = index >= 0 ? items[index] : undefined;
    const minGuests = Math.max(1, Math.floor(Number(input.minGuests ?? existing?.minGuests ?? 1)) || 1);
    const dailyCapacity = input.dailyCapacity !== undefined ? input.dailyCapacity : (existing?.dailyCapacity ?? null);
    const guests = this.clampGuests(input.guests ?? existing?.guests ?? minGuests, dailyCapacity, minGuests);
    const bookingDate = input.bookingDate !== undefined ? input.bookingDate : (existing?.bookingDate ?? null);
    const item: OrderItem = {
      offerId: input.offerId,
      supplierId: input.supplierId,
      supplierName: input.supplierName,
      category: input.category,
      offerTitle: input.offerTitle,
      pricePerPerson: input.pricePerPerson,
      city: input.city ?? existing?.city ?? null,
      availabilityMode: input.availabilityMode ?? existing?.availabilityMode ?? 'none',
      key: input.offerId,
      minGuests,
      dailyCapacity,
      guests,
      bookingDate,
    };
    if (index >= 0) {
      items[index] = item;
    } else {
      items.push(item);
    }
    this.save([...items]);
  }

  remove(key: string): void { this.save(this.items().filter((item) => item.key !== key)); }

  setGuests(key: string, guests: number): void {
    const item = this.items().find((entry) => entry.key === key);
    const safeGuests = this.clampGuests(Number(guests), item?.dailyCapacity, item?.minGuests || 1);
    this.save(this.items().map((entry) => entry.key === key ? { ...entry, guests: safeGuests } : entry));
  }

  setBookingDate(key: string, bookingDate: string | null): void {
    this.save(this.items().map((item) => item.key === key ? { ...item, bookingDate } : item));
  }

  total(): number { return this.items().reduce((sum, item) => sum + item.pricePerPerson * item.guests, 0); }
  clear(): void { this.save([]); }
}
