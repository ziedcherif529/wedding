import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { PublicNavComponent } from '../../components/public-nav/public-nav.component';
import { CartService } from '../../services/cart.service';
import { OfferBooking, SmartLifeApiService } from '../../services/smartlife-api.service';

@Component({
  selector: 'app-order-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PublicNavComponent],
  template: `
    <app-public-nav></app-public-nav>
    <main class="page">
      <section class="hero">
        <p class="eyebrow">Sans compte</p>
        <h1>Ma commande personnalisée</h1>
        <p class="sub">Composez votre sélection, changez le nombre d'invités, choisissez une date si le prestataire l'exige, puis envoyez la demande.</p>
      </section>

      <section class="panel" *ngIf="cart.count(); else empty">
        <div class="items">
          <article class="item" *ngFor="let item of cart.items()">
            <div class="item-main">
              <span class="pill">{{ item.category }}</span>
              <h2><a [routerLink]="['/offers', item.offerId]">{{ item.offerTitle }}</a></h2>
              <p class="muted">{{ item.supplierName }} <span *ngIf="item.city">• {{ item.city }}</span></p>
              <p class="muted" *ngIf="item.availabilityMode && item.availabilityMode!=='none'">
                <span *ngIf="item.availabilityMode==='stock'">Quantité limitée par jour</span>
                <span *ngIf="item.availabilityMode==='calendar'">Date de réservation requise</span>
                <span *ngIf="item.dailyCapacity"> • {{ item.dailyCapacity }}/jour</span>
              </p>
            </div>
            <div class="item-side">
              <label *ngIf="item.availabilityMode && item.availabilityMode!=='none'">Date
                <input type="date" [(ngModel)]="item.bookingDate" (ngModelChange)="onDateChange(item)" />
              </label>
              <label>{{ item.availabilityMode==='stock' ? 'Quantité' : 'Invités / Qté' }}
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
          <label>Téléphone *<input [(ngModel)]="customerPhone" placeholder="Ex: 22 222 222" required></label>
        </div>

        <div class="summary">
          <div>
            <p class="label">Total estimé</p>
            <p class="note">Prix indicatif. Les réservations avec date/quantité sont vérifiées à l'envoi.</p>
          </div>
          <strong>{{ cart.total() | number:'1.0-2' }} TND</strong>
        </div>

        <div class="gift-intro">
          <span class="gift-badge">Cadeau e-wed</span>
          <div>
            <strong>Une e-invitation personnalisée offerte avec chaque commande</strong>
            <p>Dès la confirmation, vous accéderez directement à votre studio d'invitation : noms, date, lieu, thème, photo, programme et lien à partager avec vos invités.</p>
          </div>
        </div>

        <p class="notice error" *ngIf="error">{{ error }}</p>
        <p class="success" *ngIf="submitted">{{ submitted }}</p>
        <div class="gift-banner" *ngIf="created.length">
          <strong>Cadeau e-wed inclus :</strong> personnalisez votre e-invitation digitale pour chaque commande.
          <a *ngFor="let b of created" class="gift-link" [routerLink]="['/invitation', b.tracking_code]" [queryParams]="{phone: customerPhone}">Créer l'invitation · {{ b.offer_title || b.tracking_code }}</a>
        </div>
        <div class="track-list" *ngIf="created.length">
          <div class="track-item" *ngFor="let b of created">
            <strong>{{ b.offer_title || 'Commande' }}</strong>
            <span>Code: {{ b.tracking_code }}</span>
            <span>Statut: {{ b.status || 'new' }}</span>
            <a [routerLink]="['/suivi-commande']" [queryParams]="{code:b.tracking_code, phone: customerPhone}">Suivre</a>
            <a [routerLink]="['/invitation', b.tracking_code]" [queryParams]="{phone: customerPhone}">Invitation cadeau</a>
          </div>
        </div>
        <div class="actions">
          <button type="button" class="ghost" (click)="cart.clear()" [disabled]="sending">Tout effacer</button>
          <button type="button" class="primary" (click)="submit()" [disabled]="sending">{{ sending ? 'Envoi...' : 'Confirmer / réserver les dates' }}</button>
        </div>
      </section>

      <ng-template #empty>
        <section class="panel empty-state">
          <h2>Votre sélection est vide</h2>
          <p>Choisissez une catégorie, puis ajoutez des offres à votre commande.</p>
          <a routerLink="/suppliers" class="primary link">Voir les catégories</a>
        </section>
      </ng-template>
    </main>
  `,
  styles: [`
    :host { display:block; }
    .page { min-height:calc(100vh - 62px); background:#fbf8f4; padding:3rem 6vw 4rem; color:#1c1917; font-family:Inter,system-ui,sans-serif; }
    .eyebrow { color:#8a6a3d; text-transform:uppercase; font-size:.72rem; font-weight:750; letter-spacing:.14em; margin:0 0 .5rem; }
    h1 { margin:0 0 .6rem; font-family:Georgia,'Times New Roman',serif; font-size:clamp(2rem,4vw,3.2rem); letter-spacing:-.04em; }
    .sub { color:#57534e; max-width:760px; line-height:1.75; margin:0; }
    .panel { background:#fff; border:1px solid #e7e0d6; border-radius:22px; padding:1.5rem; margin-top:2rem; box-shadow:0 10px 30px rgba(28,25,23,.04); }
    .items { display:grid; gap:1rem; }
    .item { display:flex; justify-content:space-between; gap:1.5rem; padding:1rem; border:1px solid #ece7dd; border-radius:16px; background:#fcfaf7; flex-wrap:wrap; }
    .item-main { flex:1 1 280px; }
    h2 { margin:.4rem 0 .15rem; font-size:1.1rem; font-family:Georgia,'Times New Roman',serif; }
    h2 a { color:#1c1917; text-decoration:none; } h2 a:hover { color:#1f4d3a; text-decoration:underline; }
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
    .summary { display:flex; justify-content:space-between; align-items:center; gap:1rem; margin-top:1.5rem; padding:1.25rem; border-radius:16px; background:#f3f7f1; border:1px solid #dbe6d6; }
    .label { margin:0; font-weight:700; }
    .note { margin:.25rem 0 0; color:#64748b; font-size:.82rem; }
    .summary strong { color:#1f4d3a; font-size:1.6rem; }
    .actions { display:flex; gap:.75rem; margin-top:1rem; flex-wrap:wrap; }
    .primary, .ghost { padding:.8rem 1.1rem; border-radius:12px; cursor:pointer; font-weight:700; font:inherit; }
    .primary { border:0; background:#1f4d3a; color:#fff; }
    .ghost { border:1px solid #d6d3d1; background:#fff; color:#44403c; }
    .link { text-decoration:none; display:inline-block; }
    .success { color:#166534; margin:1rem 0 0; }
    .notice.error { color:#b91c1c; margin:1rem 0 0; }
    .track-list { margin-top:1rem; display:grid; gap:.5rem; }
    .track-item { display:flex; gap:.75rem; flex-wrap:wrap; align-items:center; padding:.75rem 1rem; border:1px solid #dbe6d6; background:#f8fbf7; border-radius:12px; font-size:.88rem; }
    .track-item a { color:#1f4d3a; font-weight:700; }
    .gift-banner { margin-top:1rem; padding:1rem 1.2rem; border:1px solid #e7d8b5; background:linear-gradient(120deg,#fdf8ec,#f5f9f2); border-radius:14px; font-size:.9rem; display:grid; gap:.5rem; }
    .gift-link { display:inline-block; color:#1f4d3a; font-weight:750; text-decoration:underline; }
    .gift-intro { margin-top:1.25rem; padding:1rem 1.2rem; border:1px solid #e6cf94; background:linear-gradient(120deg,#fdf6e4,#f7fbf5); border-radius:14px; display:flex; gap:1rem; align-items:center; }
    .gift-badge { flex:none; background:#7c5608; color:#fff; padding:.4rem .7rem; border-radius:999px; font-size:.74rem; font-weight:800; letter-spacing:.04em; }
    .gift-intro strong { display:block; color:#1c1917; font-size:.94rem; }
    .gift-intro p { margin:.25rem 0 0; color:#57534e; font-size:.83rem; line-height:1.5; }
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

  constructor(public cart: CartService, private api: SmartLifeApiService, private router: Router) {}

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
      const demandes = d.requested_count && d.requested_count > 0 ? ` · ${d.requested_count} autre(s) demande(s) sur cette date` : '';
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
    if (!phone) { this.error = 'Indiquez votre numéro de téléphone.'; return; }
    const bookable = items.filter(i => i.availabilityMode && i.availabilityMode !== 'none');
    const missing = bookable.find(i => !i.bookingDate);
    if (missing) { this.error = `Choisissez une date pour "${missing.offerTitle}".`; return; }
    this.sending = true;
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
      if (this.created.length === 1 && !errors.length) {
        const b = this.created[0];
        this.router.navigate(['/invitation', b.tracking_code], { queryParams: { phone, gift: '1' } });
        return;
      }
      this.submitted = `${ok} commande(s) envoyée(s). Conservez le code de suivi.`;
    }
    if (errors.length) this.error = errors.join(' | ');
  }
}
