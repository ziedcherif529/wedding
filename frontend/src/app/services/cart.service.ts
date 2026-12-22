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
      return Array.isArray(parsed) ? parsed as OrderItem[] : [];
    } catch {
      return [];
    }
  }

  private save(items: OrderItem[]): void {
    localStorage.setItem(this.storageKey, JSON.stringify(items));
    this.subject.next(items);
  }

  items(): OrderItem[] { return this.subject.value; }
  count(): number { return this.items().length; }

  private clampGuests(guests: number, dailyCapacity?: number | null): number {
    const base = Number.isFinite(guests) && guests > 0 ? Math.floor(guests) : 1;
    return dailyCapacity && dailyCapacity > 0 ? Math.min(base, dailyCapacity) : base;
  }

  add(input: OrderItemInput): void {
    const guests = this.clampGuests(input.guests || 1, input.dailyCapacity);
    const item: OrderItem = { ...input, key: input.offerId, guests, bookingDate: input.bookingDate ?? null };
    const items = this.items();
    const index = items.findIndex((entry) => entry.key === item.key);
    if (index >= 0) {
      items[index] = { ...item, guests: Math.max(items[index].guests, guests), bookingDate: items[index].bookingDate || item.bookingDate || null };
    } else {
      items.push(item);
    }
    this.save([...items]);
  }

  remove(key: string): void { this.save(this.items().filter((item) => item.key !== key)); }

  setGuests(key: string, guests: number): void {
    const item = this.items().find((entry) => entry.key === key);
    const safeGuests = this.clampGuests(Number(guests), item?.dailyCapacity);
    this.save(this.items().map((entry) => entry.key === key ? { ...entry, guests: safeGuests } : entry));
  }

  setBookingDate(key: string, bookingDate: string | null): void {
    this.save(this.items().map((item) => item.key === key ? { ...item, bookingDate } : item));
  }

  total(): number { return this.items().reduce((sum, item) => sum + item.pricePerPerson * item.guests, 0); }
  clear(): void { this.save([]); }
}
