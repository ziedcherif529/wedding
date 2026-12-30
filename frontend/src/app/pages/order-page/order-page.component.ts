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
        <p class="eyebrow">Commande sans inscription</p>
        <h1>Ma commande personnalisée</h1>
        <p class="sub">Composez votre sélection, ajustez le nombre d'invités, choisissez une date si le prestataire l'exige, puis envoyez votre demande.</p>
      </section>

      <section class="panel" *ngIf="cart.count(); else empty">
        <div class="items">
          <article class="item" *ngFor="let item of cart.items()">
            <div class="item-main">
              <span class="pill">{{ catLabel(item.category) }}</span>
              <h2><a [routerLink]="['/offers', item.offerId]">{{ item.offerTitle }}</a></h2>
              <p class="muted">{{ item.supplierName }}<span *ngIf="item.city"> &middot; {{ item.city }}</span></p>
              <p class="muted avail-line" *ngIf="item.availabilityMode && item.availabilityMode!=='none'">
                <span *ngIf="item.availabilityMode==='stock'">Quantité limitée par jour</span>
                <span *ngIf="item.availabilityMode==='calendar'">Date de réservation requise</span>
                <span *ngIf="item.dailyCapacity"> &middot; {{ item.dailyCapacity }}/jour</span>
              </p>
            </div>
            <div class="item-side">
              <label *ngIf="item.availabilityMode && item.availabilityMode!=='none'">Date
                <input type="date" [attr.min]="todayIso()" [(ngModel)]="item.bookingDate" (ngModelChange)="onDateChange(item)" />
              </label>
              <label>{{ item.availabilityMode==='stock' ? 'Quantité' : 'Invités / Qté' }}
                <input type="number" [attr.min]="item.minGuests || 1" [attr.max]="item.dailyCapacity || null" [(ngModel)]="item.guests" (change)="cart.setGuests(item.key, item.guests)" (blur)="cart.setGuests(item.key, item.guests)" />
              </label>
              <p class="unit">{{ item.pricePerPerson | number:'1.0-2' }} TND / pers.</p>
              <strong class="line-total">{{ item.pricePerPerson * item.guests | number:'1.0-2' }} TND</strong>
              <button type="button" class="remove" (click)="cart.remove(item.key)">Retirer</button>
              <p class="muted avail" *ngIf="availability[item.key]">{{ availability[item.key] }}</p>
            </div>
          </article>
        </div>

        <div class="contact">
          <label>Nom complet *<input [(ngModel)]="customerName" placeholder="Votre nom" autocomplete="name" required></label>
          <label>Téléphone *<input type="tel" [(ngModel)]="customerPhone" placeholder="Ex : 22 222 222" autocomplete="tel" inputmode="tel" required></label>
        </div>

        <div class="summary">
          <div>
            <p class="label">Total estimé</p>
            <p class="note">Prix indicatif. Les réservations avec date et quantité sont vérifiées à l'envoi.</p>
          </div>
          <strong>{{ cart.total() | number:'1.0-2' }} <small>TND</small></strong>
        </div>

        <app-invitation-promo [total]="confirmedTotal || cart.total()" [confirmed]="!!confirmedTotal"></app-invitation-promo>

        <p class="notice error" *ngIf="error">{{ error }}</p>
        <p class="success" *ngIf="submitted">{{ submitted }}</p>
        <div class="track-list" *ngIf="created.length">
          <div class="track-item" *ngFor="let b of created">
            <strong>{{ b.offer_title || 'Commande' }}</strong>
            <span>Code : <b>{{ b.tracking_code }}</b></span>
            <span>Statut : {{ statusLabel(b.status) }}</span>
            <a [routerLink]="['/suivi-commande']" [queryParams]="{code:b.tracking_code, phone: customerPhone}">Suivre &rarr;</a>
          </div>
        </div>
        <div class="actions">
          <button type="button" class="primary" (click)="submit()" [disabled]="sending">{{ sending ? 'Envoi en cours…' : 'Confirmer / réserver les dates' }}</button>
          <button type="button" class="ghost" (click)="cart.clear()" [disabled]="sending">Tout effacer</button>
          <a routerLink="/suppliers" class="ghost link">+ Ajouter une prestation</a>
        </div>
      </section>

      <ng-template #empty>
        <section class="panel empty-state">
          <p class="eyebrow">Sélection vide</p>
          <h2>Votre sélection est vide</h2>
          <p>Choisissez une catégorie, puis ajoutez des offres à votre commande pour recevoir votre invitation en cadeau.</p>
          <a routerLink="/suppliers" class="primary link">Explorer les catégories</a>
        </section>
      </ng-template>
    </main>
  `,
  styles: [`:host{display:block}.page{min-height:calc(100vh - 62px);background:var(--cream);padding:3rem 6vw 4.5rem;color:var(--ink);font-family:var(--font-sans)}.eyebrow{color:var(--gold);text-transform:uppercase;font-size:.72rem;font-weight:800;letter-spacing:.15em;margin:0 0 .55rem}h1{margin:0 0 .65rem;font-family:var(--font-serif);font-weight:600;font-size:clamp(2.3rem,4.2vw,3.6rem);line-height:1.08;letter-spacing:-.02em}.sub{color:var(--muted);max-width:760px;line-height:1.75;margin:0}.panel{background:#fff;border:1px solid var(--line);border-radius:26px;padding:1.8rem;margin-top:2rem;box-shadow:0 18px 48px rgba(28,25,23,.05)}.items{display:grid;gap:1rem}.item{display:flex;justify-content:space-between;gap:1.5rem;padding:1.2rem 1.3rem;border:1px solid var(--line);border-radius:20px;background:#fcfaf7;flex-wrap:wrap;transition:border-color .2s,box-shadow .2s}.item:hover{border-color:#ccd8c5;box-shadow:0 10px 26px rgba(31,77,58,.05)}.item-main{flex:1 1 280px}h2{margin:.5rem 0 .2rem;font-size:1.4rem;font-weight:600;font-family:var(--font-serif)}h2 a{color:var(--ink);text-decoration:none}h2 a:hover{color:var(--forest);text-decoration:underline}.muted{color:#64748b;margin:0;font-size:.87rem}.avail-line{margin-top:.35rem}.item-side{display:flex;align-items:end;gap:.75rem;flex-wrap:wrap}label{display:grid;gap:.35rem;font-size:.78rem;font-weight:700;color:#374151}input{width:160px;padding:.65rem .8rem;border:1px solid #d6d3d1;border-radius:12px;font:inherit;background:#fff;transition:border-color .18s,box-shadow .18s}input:focus{outline:none;border-color:var(--forest);box-shadow:0 0 0 3px rgba(31,77,58,.1)}.unit{color:#64748b;font-size:.8rem;margin:0}.avail{width:100%;margin:.2rem 0 0;font-size:.78rem}.item-side .line-total{color:var(--forest);min-width:105px;text-align:right;font-family:var(--font-serif);font-size:1.35rem;font-weight:700}.remove{border:1px solid #ecd4d4;background:#fff;color:#b91c1c;border-radius:999px;padding:.5rem .85rem;cursor:pointer;font:inherit;font-weight:600;font-size:.8rem;transition:background .18s,border-color .18s}.remove:hover{background:#fef2f2;border-color:#e5b4b4}.pill{display:inline-block;background:#eef4ea;color:#1f4d3a;padding:.25rem .65rem;border-radius:999px;font-size:.72rem;font-weight:700}.contact{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem;margin-top:1.5rem;padding-top:1.4rem;border-top:1px solid var(--line)}.contact label{font-size:.86rem}.contact input{width:100%;padding:.8rem .9rem}.summary{display:flex;justify-content:space-between;align-items:center;gap:1rem;margin-top:1.4rem;padding:1.35rem 1.6rem;border-radius:20px;background:linear-gradient(120deg,#eef4ea,#fdf8ec);border:1px solid #d5e2ce}.label{margin:0;font-weight:700;font-size:1rem;color:var(--forest-deep)}.note{margin:.3rem 0 0;color:#5f6b5d;font-size:.82rem}.summary strong{font-family:var(--font-serif);color:var(--forest);font-size:2.2rem;font-weight:700;line-height:1}.summary strong small{font-family:var(--font-sans);font-size:.9rem;font-weight:600;color:var(--muted)}.actions{display:flex;align-items:center;gap:.75rem;margin-top:1.3rem;flex-wrap:wrap}.primary,.ghost{padding:.88rem 1.35rem;border-radius:999px;cursor:pointer;font-weight:700;font:inherit;font-size:.9rem;transition:transform .18s,box-shadow .18s,background .18s}.primary{border:0;background:linear-gradient(135deg,#2f6a52,#173b2c);color:#fff;box-shadow:0 10px 24px rgba(31,77,58,.2)}.primary:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 14px 28px rgba(31,77,58,.26)}.primary:disabled{opacity:.7;cursor:wait}.ghost{border:1px solid var(--line);background:#fff;color:#44403c}.ghost:hover{background:#f5f1ea}.link{text-decoration:none;display:inline-block}.success{color:#166534;background:#f0fdf4;border:1px solid #bbf7d0;padding:.85rem 1.1rem;border-radius:14px;margin:1rem 0 0;font-weight:600;font-size:.9rem}.notice.error{color:#b91c1c;background:#fef2f2;border:1px solid #fecaca;padding:.8rem 1.05rem;border-radius:14px;margin:1rem 0 0;font-size:.88rem}.track-list{margin-top:1rem;display:grid;gap:.55rem}.track-item{display:flex;gap:.9rem;flex-wrap:wrap;align-items:center;justify-content:space-between;padding:.85rem 1.15rem;border:1px solid #dbe6d6;background:#f8fbf7;border-radius:14px;font-size:.88rem}.track-item a{color:#1f4d3a;font-weight:700;text-decoration:none}.track-item a:hover{text-decoration:underline}.empty-state{text-align:center;padding:3.5rem 1.5rem}.empty-state h2{font-size:2rem;margin:.3rem 0 .6rem}.empty-state p:not(.eyebrow){color:#64748b;max-width:480px;margin:0 auto 1.4rem;line-height:1.7}@media (max-width:760px){.page{padding:2rem 4vw 3rem}.panel{padding:1.25rem}.item-side .line-total{text-align:left}.summary{flex-direction:column;align-items:flex-start}.summary strong{font-size:1.8rem}.contact{grid-template-columns:1fr}.actions .primary{width:100%}}`]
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

  todayIso(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }

  catLabel(name?: string | null): string {
    const labels: Record<string, string> = {
      'Decoration': 'Décoration',
      'Hlou & sale': 'Hlou & salé',
      'Photo & video': 'Photo & vidéo',
      'Troupe musicale / DJ': 'DJ & musique',
    };
    return (name && labels[name]) || name || '';
  }

  statusLabel(s?: string | null): string {
    return ({ new: 'Nouvelle', confirmed: 'Confirmée', refused: 'Refusée', completed: 'Terminée', cancelled: 'Annulée' } as Record<string, string>)[s || 'new'] || s || 'Nouvelle';
  }

  async onDateChange(item: { key: string; offerId: string; bookingDate?: string | null; availabilityMode?: string }): Promise<void> {
    this.cart.setBookingDate(item.key, item.bookingDate || null);
    if (!item.bookingDate || !item.availabilityMode || item.availabilityMode === 'none') {
      delete this.availability[item.key];
      return;
    }
    try {
      const days = await firstValueFrom(this.api.getOfferAvailability(item.offerId, item.bookingDate, item.bookingDate));
      const d = days?.[0];
      if (!d) return;
      const demandes = d.requested_count && d.requested_count > 0 ? ` · ${d.requested_count} autre(s) demande(s) sur cette date` : '';
      this.availability[item.key] = !d.is_available ? 'Date indisponible (délai minimum, stock ou réservation existante), choisissez une autre date.' : ((d.remaining_quantity == null ? 'Date disponible.' : `Restant ce jour : ${d.remaining_quantity}`) + demandes);
    } catch {
      this.availability[item.key] = '';
    }
  }

  async submit(): Promise<void> {
    this.error = ''; this.submitted = '';
    const items = this.cart.items();
    if (!items.length || this.sending) return;
    items.forEach((i) => this.cart.setGuests(i.key, i.guests));
    const name = this.customerName.trim();
    const phone = this.customerPhone.trim();
    if (!name) { this.error = 'Indiquez votre nom.'; return; }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 8 || digits.length > 15) { this.error = 'Indiquez un numéro de téléphone valide (8 à 15 chiffres).'; return; }
    const bookable = items.filter(i => i.availabilityMode && i.availabilityMode !== 'none');
    const missing = bookable.find(i => !i.bookingDate);
    if (missing) { this.error = `Choisissez une date pour "${missing.offerTitle}".`; return; }
    this.sending = true;
    this.confirmedTotal = 0;
    let ok = 0; const errors: string[] = []; const doneKeys: string[] = []; this.created = [];
    for (const item of items) {
      try {
        const booking = await firstValueFrom(this.api.createOfferBooking(item.offerId, {
          booking_date: bookable.includes(item) ? item.bookingDate : null,
          quantity: Number(item.guests || 1),
          customer_name: name,
          customer_phone: phone,
          note: `Commande e-wed: ${item.offerTitle}`,
        }));
        this.created.push({ ...booking, offer_title: item.offerTitle });
        doneKeys.push(item.key);
        ok++;
        this.confirmedTotal += item.pricePerPerson * item.guests;
      } catch (e: any) {
        errors.push(`${item.offerTitle}: ${e?.error?.detail || 'envoi impossible'}`);
      }
    }
    doneKeys.forEach((key) => this.cart.remove(key));
    this.sending = false;
    if (ok) {
      this.submitted = `${ok} ${ok > 1 ? 'commandes envoyées' : 'commande envoyée'}. Conservez votre code de suivi.`;
    }
    if (errors.length) {
      const suffix = ok ? ' Les prestations non confirmées restent dans votre commande.' : '';
      this.error = errors.join(' | ') + suffix;
    }
  }
}
