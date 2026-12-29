import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { InvitationPromoComponent } from '../../components/invitation-promo/invitation-promo.component';
import { PublicNavComponent } from '../../components/public-nav/public-nav.component';
import { CartService } from '../../services/cart.service';
import { OfferBooking, SmartLifeApiService } from '../../services/smartlife-api.service';

@Component({
  selector: 'app-order-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PublicNavComponent, InvitationPromoComponent],
  template: `
    <app-public-nav></app-public-nav>
    <main class="page">
      <section class="hero">
        <p class="eyebrow">Sans compte</p>
        <h1>Ma commande personnalisee</h1>
        <p class="sub">Composez votre selection, changez le nombre d'invites, choisissez une date si le prestataire l'exige, puis envoyez la demande.</p>
      </section>

      <section class="panel" *ngIf="cart.count(); else empty">
        <div class="items">
          <article class="item" *ngFor="let item of cart.items()">
            <div class="item-main">
              <span class="pill">{{ item.category }}</span>
              <h2><a [routerLink]="['/offers', item.offerId]">{{ item.offerTitle }}</a></h2>
              <p class="muted">{{ item.supplierName }} <span *ngIf="item.city"> &middot; {{ item.city }}</span></p>
              <p class="muted" *ngIf="item.availabilityMode && item.availabilityMode!=='none'">
                <span *ngIf="item.availabilityMode==='stock'">Quantite limitee par jour</span>
                <span *ngIf="item.availabilityMode==='calendar'">Date de reservation requise</span>
                <span *ngIf="item.dailyCapacity"> &middot; {{ item.dailyCapacity }}/jour</span>
              </p>
            </div>
            <div class="item-side">
              <label *ngIf="item.availabilityMode && item.availabilityMode!=='none'">Date
                <input type="date" [(ngModel)]="item.bookingDate" (ngModelChange)="onDateChange(item)" />
              </label>
              <label>{{ item.availabilityMode==='stock' ? 'Quantite' : 'Invites / Qte' }}
                <input type="number" min="1" [attr.max]="item.dailyCapacity || null" [(ngModel)]="item.guests" (ngModelChange)="cart.setGuests(item.key, item.guests)" />
              </label>
              <p class="unit">{{ item.pricePerPerson | number:'1.0-2' }} TND / pers.</p>
              <strong>{{ item.pricePerPerson * item.guests | number:'1.0-2' }} TND</strong>
              <button type="button" class="remove" (click)="cart.remove(item.key)">Retirer</button>
              <p class="muted avail" *ngIf="availability[item.key]">{{ availability[item.key] }}</p>
            </div>
          </article>
        </div>

        <div class="contact">
          <label>Nom *<input [(ngModel)]="customerName" placeholder="Votre nom" required></label>
          <label>Telephone *<input [(ngModel)]="customerPhone" placeholder="Ex: 22 222 222" required></label>
        </div>

        <div class="summary">
          <div>
            <p class="label">Total estime</p>
            <p class="note">Prix indicatif. Les reservations avec date/quantite sont verifiees a l'envoi.</p>
          </div>
          <strong>{{ cart.total() | number:'1.0-2' }} TND</strong>
        </div>

        <app-invitation-promo [total]="confirmedTotal || cart.total()" [confirmed]="!!confirmedTotal"></app-invitation-promo>

        <p class="notice error" *ngIf="error">{{ error }}</p>
        <p class="success" *ngIf="submitted">{{ submitted }}</p>
        <div class="track-list" *ngIf="created.length">
          <div class="track-item" *ngFor="let b of created">
            <strong>{{ b.offer_title || 'Commande' }}</strong>
            <span>Code: {{ b.tracking_code }}</span>
            <span>Statut: {{ b.status || 'new' }}</span>
            <a [routerLink]="['/suivi-commande']" [queryParams]="{code:b.tracking_code, phone: customerPhone}">Suivre</a>
          </div>
        </div>
        <div class="actions">
          <button type="button" class="ghost" (click)="cart.clear()" [disabled]="sending">Tout effacer</button>
          <button type="button" class="primary" (click)="submit()" [disabled]="sending">{{ sending ? 'Envoi...' : 'Confirmer / reserver les dates' }}</button>
        </div>
      </section>

      <ng-template #empty>
        <section class="panel empty-state">
          <h2>Votre selection est vide</h2>
          <p>Choisissez une categorie, puis ajoutez des offres a votre commande.</p>
          <a routerLink="/suppliers" class="primary link">Voir les categories</a>
        </section>
      </ng-template>
    </main>
  `,
  styles: [`
    :host { display:block; }
    .page { min-height:calc(100vh - 62px); background:var(--cream); padding:3rem 6vw 4rem; color:var(--ink); font-family:var(--font-sans); }
    .eyebrow { color:var(--gold); text-transform:uppercase; font-size:.72rem; font-weight:800; letter-spacing:.14em; margin:0 0 .5rem; }
    h1 { margin:0 0 .6rem; font-family:var(--font-serif); font-size:clamp(2rem,4vw,3.2rem); letter-spacing:-.04em; }
    .sub { color:var(--muted); max-width:760px; line-height:1.75; margin:0; }
    .panel { background:#fff; border:1px solid var(--line); border-radius:22px; padding:1.5rem; margin-top:2rem; box-shadow:0 12px 34px rgba(28,25,23,.045); }
    .items { display:grid; gap:1rem; }
    .item { display:flex; justify-content:space-between; gap:1.5rem; padding:1.1rem; border:1px solid var(--line); border-radius:16px; background:#fcfaf7; flex-wrap:wrap; }
    .item-main { flex:1 1 280px; }
    h2 { margin:.4rem 0 .15rem; font-size:1.1rem; font-family:var(--font-serif); }
    h2 a { color:var(--ink); text-decoration:none; } h2 a:hover { color:var(--forest); text-decoration:underline; }
    .muted { color:#64748b; margin:0; font-size:.88rem; }
    .item-side { display:flex; align-items:end; gap:.75rem; flex-wrap:wrap; }
    label { display:grid; gap:.3rem; font-size:.78rem; font-weight:700; color:#374151; }
    input { width:160px; padding:.6rem .7rem; border:1px solid #d6d3d1; border-radius:10px; font:inherit; background:#fff; }
    .unit { color:#64748b; font-size:.8rem; margin:0; }
    .avail { width:100%; margin:.2rem 0 0; font-size:.78rem; }
    .item-side strong { color:#1f4d3a; min-width:110px; text-align:right; }
    .remove { border:1px solid #e5c7c7; background:#fff; color:#b91c1c; border-radius:10px; padding:.55rem .8rem; cursor:pointer; font-weight:600; }
    .pill { display:inline-block; background:#eef4ea; color:#1f4d3a; padding:.25rem .6rem; border-radius:999px; font-size:.72rem; font-weight:700; }
    .contact { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:1rem; margin-top:1rem; }
    .contact input { width:100%; }
    .summary { display:flex; justify-content:space-between; align-items:center; gap:1rem; margin-top:1.5rem; padding:1.35rem 1.5rem; border-radius:18px; background:linear-gradient(120deg,var(--forest-tint),#f7fbf5); border:1px solid #dbe6d6; }
    .label { margin:0; font-weight:700; }
    .note { margin:.25rem 0 0; color:#64748b; font-size:.82rem; }
    .summary strong { color:var(--forest); font-size:1.7rem; }
    .actions { display:flex; gap:.75rem; margin-top:1rem; flex-wrap:wrap; }
    .primary, .ghost { padding:.85rem 1.25rem; border-radius:12px; cursor:pointer; font-weight:700; font:inherit; transition:transform .15s, box-shadow .15s, background .15s; }
    .primary { border:0; background:linear-gradient(135deg,#2f6a52,#1f4d3a); color:#fff; box-shadow:0 8px 22px rgba(31,77,58,.20); }
    .primary:hover:not(:disabled) { transform:translateY(-2px); box-shadow:0 12px 28px rgba(31,77,58,.26); }
    .ghost { border:1px solid #d6d3d1; background:#fff; color:#44403c; }
    .ghost:hover { background:#f5f3ef; }
    .link { text-decoration:none; display:inline-block; }
    .success { color:#166534; margin:1rem 0 0; }
    .notice.error { color:#b91c1c; margin:1rem 0 0; }
    .track-list { margin-top:1rem; display:grid; gap:.5rem; }
    .track-item { display:flex; gap:.75rem; flex-wrap:wrap; align-items:center; padding:.75rem 1rem; border:1px solid #dbe6d6; background:#f8fbf7; border-radius:12px; font-size:.88rem; }
    .track-item a { color:#1f4d3a; font-weight:700; }
    .empty-state { text-align:center; padding:3rem 1.5rem; }
    .empty-state h2 { font-size:1.4rem; }
    .empty-state p { color:#64748b; }
    @media (max-width: 760px) { .page { padding:2rem 4vw 3rem; } .item-side strong { text-align:left; } .summary strong { font-size:1.25rem; } .contact{grid-template-columns:1fr;} }
  `]
})
export class OrderPageComponent implements OnInit {
  submitted = '';
  error = '';
  sending = false;
  customerName = '';
  customerPhone = '';
  availability: Record<string, string> = {};
  created: OfferBooking[] = [];
  confirmedTotal = 0;

  constructor(public cart: CartService, private api: SmartLifeApiService) {}

  ngOnInit(): void {
    this.cart.items().filter(i => i.bookingDate).forEach(i => this.onDateChange(i));
  }

  async onDateChange(item: any): Promise<void> {
    this.cart.setBookingDate(item.key, item.bookingDate || null);
    if (!item.bookingDate || !item.availabilityMode || item.availabilityMode === 'none') return;
    try {
      const days = await firstValueFrom(this.api.getOfferAvailability(item.offerId, item.bookingDate, item.bookingDate));
      const d = days?.[0];
      if (!d) return;
      const demandes = d.requested_count && d.requested_count > 0 ? `  ${d.requested_count} autre(s) demande(s) sur cette date` : '';
      this.availability[item.key] = !d.is_available ? 'Date indisponible, choisissez une autre date.' : ((d.remaining_quantity == null ? 'Date disponible.' : `Restant ce jour: ${d.remaining_quantity}`) + demandes);
    } catch {
      this.availability[item.key] = '';
    }
  }

  async submit(): Promise<void> {
    this.error = ''; this.submitted = '';
    const items = this.cart.items();
    if (!items.length) return;
    const name = this.customerName.trim();
    const phone = this.customerPhone.trim();
    if (!name) { this.error = 'Indiquez votre nom.'; return; }
    if (!phone) { this.error = 'Indiquez votre numero de telephone.'; return; }
    const bookable = items.filter(i => i.availabilityMode && i.availabilityMode !== 'none');
    const missing = bookable.find(i => !i.bookingDate);
    if (missing) { this.error = `Choisissez une date pour "${missing.offerTitle}".`; return; }
    this.sending = true;
    this.confirmedTotal = this.cart.total();
    let ok = 0; const errors: string[] = []; this.created = [];
    for (const item of items) {
      try {
        const booking = await firstValueFrom(this.api.createOfferBooking(item.offerId, {
          booking_date: bookable.includes(item) ? item.bookingDate : null,
          quantity: Number(item.guests || 1),
          customer_name: name,
          customer_phone: phone,
          note: `Commande e-wed: ${item.offerTitle}`,
        }));
        this.created.push({ ...booking, offer_title: item.offerTitle } as any);
        ok++;
      } catch (e: any) {
        errors.push(`${item.offerTitle}: ${e?.error?.detail || 'envoi impossible'}`);
      }
    }
    this.sending = false;
    if (ok) {
      this.cart.clear();
      this.submitted = `${ok} commande(s) envoyee(s). Conservez le code de suivi.`;
    } else {
      this.confirmedTotal = 0;
    }
    if (errors.length) this.error = errors.join(' | ');
  }
}
