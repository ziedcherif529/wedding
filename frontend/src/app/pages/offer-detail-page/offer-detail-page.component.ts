import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { PublicNavComponent } from '../../components/public-nav/public-nav.component';
import { CartService } from '../../services/cart.service';
import { SmartLifeApiService, SupplierOffer } from '../../services/smartlife-api.service';

interface DayCell {
  day: number;
  date: string;
  available: boolean;
  remaining: number | null;
  requested: number;
}

@Component({
  selector: 'app-offer-detail-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PublicNavComponent],
  template: `
    <app-public-nav></app-public-nav>
    <main class="page" *ngIf="offer; else loadingTpl">
      <div class="breadcrumb"><a routerLink="/suppliers">Prestataires</a> <span>&rsaquo;</span> {{ offer.supplier_category || 'Offre' }} <span>&rsaquo;</span> {{ offer.title }}</div>
      <div class="layout">
        <section class="gallery">
          <div class="main-image">
            <img *ngIf="activeImage" [src]="imageSrc(activeImage.url)" [alt]="offer.title" [attr.loading]="offer.images?.length && offer.images![0].id !== activeImage.id ? 'lazy' : 'eager'" decoding="async" />
            <div *ngIf="!activeImage" class="placeholder">Photos a venir</div>
          </div>
          <div class="thumbs" *ngIf="(offer.images || []).length > 1">
            <button type="button" class="thumb" *ngFor="let img of offer.images" [class.active]="activeImage?.id===img.id" (click)="activeImage=img">
              <img [src]="imageSrc(img.url)" [alt]="offer.title" loading="lazy" decoding="async" />
            </button>
          </div>
        </section>

        <section class="details">
          <span class="pill">{{ offer.supplier_category }}</span>
          <h1>{{ offer.title }}</h1>
          <p class="supplier">{{ offer.supplier_name }}<span *ngIf="offer.supplier_city"> &middot; {{ offer.supplier_city }}</span></p>
          <p class="price">{{ offer.price_per_person | number:'1.0-2' }} TND / personne</p>
          <p class="desc" *ngIf="offer.description">{{ offer.description }}</p>
          <p class="muted" *ngIf="offer.min_guests">Minimum {{ offer.min_guests }} invite(s)<span *ngIf="offer.max_guests"> &middot; maximum {{ offer.max_guests }}</span></p>

          <div class="trust">
            <p *ngIf="offer.deposit_percent!=null"><strong>Acompte:</strong> {{ offer.deposit_percent }}%</p>
            <p *ngIf="offer.min_notice_days!=null"><strong>Delai minimum:</strong> {{ offer.min_notice_days }} jour(s) avant</p>
            <p *ngIf="offer.cancellation_policy"><strong>Annulation:</strong> {{ offer.cancellation_policy }}</p>
            <p *ngIf="offer.supplier_whatsapp || offer.supplier_phone"><strong>Contact:</strong> {{ offer.supplier_whatsapp || offer.supplier_phone }}</p>
          </div>

          <div class="calendar" *ngIf="bookable">
            <div class="cal-head">
              <button type="button" class="nav" (click)="prevMonth()">&lsaquo;</button>
              <strong>{{ monthLabel }}</strong>
              <button type="button" class="nav" (click)="nextMonth()">&rsaquo;</button>
            </div>
            <p class="legend"><span class="dot ok"></span> Disponible <span class="dot no"></span> Indisponible (rouge)</p>
            <div class="cal-grid">
              <span class="cal-wd" *ngFor="let w of weekdays">{{ w }}</span>
              <span *ngFor="let pad of calPadding" class="cal-pad"></span>
              <button type="button" class="cal-day" *ngFor="let c of calCells"
                [class.unavailable]="!c.available" [class.selected]="selectedDate===c.date"
                [disabled]="!c.available" [attr.data-date]="c.date"
                [title]="(c.available ? ('Disponible' + (c.remaining != null ? ' &middot; Restant: ' + c.remaining : '')) : 'Indisponible') + (c.requested ? ' &middot; ' + c.requested + ' demande(s)' : '')"
                (click)="selectDate(c)"><span>{{ c.day }}</span><small *ngIf="c.requested" class="req">{{ c.requested }}</small></button>
            </div>
            <p class="hint" *ngIf="selectedDate">Date choisie : <strong>{{ selectedDate }}</strong> <span *ngIf="selectedRemaining != null"> &middot; Restant ce jour : {{ selectedRemaining }}</span> <span *ngIf="selectedRequested>0"> &middot; {{ selectedRequested }} autre(s) demande(s) sur cette date</span></p>
            <p class="hint" *ngIf="!selectedDate">Choisissez une date disponible pour continuer.</p>
          </div>

          <div class="config">
            <label>Quantite / invites
              <input type="number" min="1" [attr.max]="maxAllowed" [(ngModel)]="quantity" (ngModelChange)="clampQuantity()" />
            </label>
            <div class="total">
              <span>Total estime</span>
              <strong>{{ offer.price_per_person * quantity | number:'1.0-2' }} TND</strong>
            </div>
          </div>

          <p class="error" *ngIf="error">{{ error }}</p>
          <button type="button" class="add-btn" [disabled]="bookable && !selectedDate" (click)="addToCart()">Ajouter a ma commande</button>
          <p class="muted small">Vous pourrez renseigner votre nom et telephone a l'etape suivante.</p>
        </section>
      </div>
    </main>
    <ng-template #loadingTpl><main class="page"><p class="muted" *ngIf="!error">Chargement de l'offre...</p><p class="error" *ngIf="error">{{ error }}</p></main></ng-template>
  `,
  styles: [`
    :host { display:block; }
    .page { min-height:calc(100vh - 62px); background:var(--cream); padding:2rem 6vw 4rem; color:var(--ink); font-family:var(--font-sans); }
    .breadcrumb { font-size:.85rem; color:var(--soft); margin-bottom:1.25rem; } .breadcrumb a { color:var(--forest); text-decoration:none; font-weight:600; } .breadcrumb a:hover { text-decoration:underline; } .breadcrumb span { margin:0 .4rem; }
    .layout { display:grid; grid-template-columns:minmax(0,1.05fr) minmax(0,1fr); gap:2rem; align-items:start; }
    .gallery { background:#fff; border:1px solid var(--line); border-radius:22px; padding:1rem; box-shadow:0 12px 34px rgba(28,25,23,.045); }
    .main-image { height:min(440px,52vw); border-radius:14px; overflow:hidden; background:#f3f1ec; display:grid; place-items:center; }
    .main-image img { width:100%; height:100%; object-fit:cover; }
    .placeholder { color:#a8a29e; font-weight:600; }
    .thumbs { display:flex; gap:.5rem; margin-top:.75rem; flex-wrap:wrap; }
    .thumb { width:66px; height:66px; padding:0; border:2px solid transparent; border-radius:10px; overflow:hidden; cursor:pointer; background:#f3f1ec; transition:border-color .15s, transform .15s; }
    .thumb:hover { transform:translateY(-2px); }
    .thumb.active { border-color:var(--forest); }
    .thumb img { width:100%; height:100%; object-fit:cover; }
    .details { background:#fff; border:1px solid var(--line); border-radius:22px; padding:1.5rem; box-shadow:0 12px 34px rgba(28,25,23,.045); }
    .pill { display:inline-block; background:var(--forest-tint); color:var(--forest); padding:.25rem .7rem; border-radius:999px; font-size:.75rem; font-weight:700; }
    h1 { margin:.7rem 0 .2rem; font-family:var(--font-serif); font-size:clamp(1.7rem,3vw,2.4rem); }
    .supplier { color:var(--muted); margin:0; font-weight:600; }
    .price { font-size:1.65rem; font-weight:800; color:var(--forest); margin:1rem 0 .5rem; }
    .desc { white-space:pre-line; line-height:1.7; color:#44403c; }
    .muted { color:#78716c; font-size:.9rem; } .small { font-size:.8rem; margin-top:.5rem; }
    .trust { margin-top:1rem; padding:1rem; border:1px solid #ece7dd; border-radius:12px; background:#fafaf7; display:grid; gap:.35rem; }
    .trust p { margin:0; color:#44403c; font-size:.9rem; }
    .calendar { margin-top:1.25rem; padding:1rem; border-radius:14px; background:#fafaf7; border:1px solid #ece7dd; }
    .cal-head { display:flex; justify-content:space-between; align-items:center; margin-bottom:.5rem; text-transform:capitalize; }
    .nav { border:1px solid #d6d3d1; background:#fff; border-radius:8px; width:32px; height:32px; cursor:pointer; font-size:1.1rem; }
    .legend { display:flex; align-items:center; gap:.4rem; font-size:.78rem; color:#57534e; margin:.25rem 0 .6rem; }
    .dot { width:11px; height:11px; border-radius:50%; display:inline-block; margin-left:.5rem; } .dot.ok { background:#bbf7d0; border:1px solid #86efac; } .dot.no { background:#ef4444; }
    .cal-grid { display:grid; grid-template-columns:repeat(7,1fr); gap:4px; max-width:420px; }
    .cal-wd { text-align:center; font-size:.75rem; font-weight:700; color:#78716c; padding:.2rem 0; }
    .cal-pad { height:36px; }
    .cal-day { height:36px; border:1px solid #bbf7d0; background:#f0fdf4; color:#166534; border-radius:8px; font-weight:700; cursor:pointer; }
    .cal-day.unavailable, .cal-day:disabled { background:#ef4444; border-color:#dc2626; color:#fff; cursor:not-allowed; opacity:1; }
    .cal-day { position:relative; display:flex; flex-direction:column; align-items:center; justify-content:center; line-height:1; }
    .cal-day .req { position:absolute; top:2px; right:3px; font-size:.6rem; background:#1f4d3a; color:#fff; border-radius:8px; padding:0 4px; }
    .cal-day.selected { outline:2px solid #1f4d3a; }
    .hint { color:#1f4d3a; font-size:.84rem; margin:.7rem 0 0; }
    .config { display:flex; align-items:end; justify-content:space-between; gap:1rem; margin-top:1.25rem; flex-wrap:wrap; }
    label { display:grid; gap:.35rem; font-weight:700; font-size:.9rem; }
    input { width:130px; padding:.7rem .8rem; border:1px solid #d6d3d1; border-radius:10px; font:inherit; }
    .total { display:grid; text-align:right; } .total span { font-size:.8rem; color:#78716c; } .total strong { font-size:1.45rem; color:#1f4d3a; }
    .add-btn { width:100%; margin-top:1.25rem; padding:1rem; border:0; border-radius:12px; background:linear-gradient(135deg,#2f6a52,#1f4d3a); color:#fff; font-weight:800; font-size:1rem; cursor:pointer; box-shadow:0 10px 24px rgba(31,77,58,.20); transition:transform .15s, box-shadow .15s; }
    .add-btn:hover:not(:disabled) { transform:translateY(-2px); box-shadow:0 14px 30px rgba(31,77,58,.26); }
    .add-btn:disabled { background:#a8a29e; cursor:not-allowed; box-shadow:none; }
    .error { color:#b91c1c; margin:.75rem 0 0; }
    @media (max-width: 860px) { .layout { grid-template-columns:1fr; } .main-image { height:320px; } }
  `]
})
export class OfferDetailPageComponent implements OnInit {
  offer: SupplierOffer | null = null;
  activeImage: { id: string; url: string } | null = null;
  error = '';
  readonly weekdays = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  bookable = false;
  calYear = new Date().getFullYear();
  calMonth = new Date().getMonth();
  calCells: (DayCell | null)[] = [];
  calPadding = 0;
  selectedDate: string | null = null;
  selectedRemaining: number | null = null;
  selectedRequested = 0;
  quantity = 1;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private api: SmartLifeApiService,
    private cart: CartService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) { this.error = 'Offre introuvable.'; return; }
    this.api.getOffer(id).subscribe({
      next: (o) => {
        this.offer = o;
        this.activeImage = (o.images || [])[0] || null;
        this.bookable = o.availability_mode === 'calendar' || o.availability_mode === 'stock';
        this.quantity = Math.max(o.min_guests || 1, 1);
        if (this.bookable) this.loadMonth();
      },
      error: () => this.error = 'Offre introuvable.'
    });
  }

  imageSrc(url: string): string { return environment.apiUrl + url.replace(/^\/api\/v1/, ''); }

  get monthLabel(): string {
    return new Date(this.calYear, this.calMonth, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  }

  get maxAllowed(): number {
    if (!this.offer) return 1;
    const caps = [this.offer.max_guests ?? Infinity, this.offer.daily_capacity ?? Infinity, this.selectedRemaining ?? Infinity];
    const cap = Math.min(...caps);
    return Number.isFinite(cap) ? Math.max(this.offer.min_guests || 1, cap) : 1000;
  }

  prevMonth(): void {
    this.calMonth -= 1;
    if (this.calMonth < 0) { this.calMonth = 11; this.calYear -= 1; }
    this.loadMonth();
  }

  nextMonth(): void {
    this.calMonth += 1;
    if (this.calMonth > 11) { this.calMonth = 0; this.calYear += 1; }
    this.loadMonth();
  }

  loadMonth(): void {
    if (!this.offer) return;
    const start = new Date(this.calYear, this.calMonth, 1);
    const end = new Date(this.calYear, this.calMonth + 1, 0);
    const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    this.calPadding = (start.getDay() + 6) % 7;
    const blocked = new Set((this.offer?.blocked_dates || []).map(b => String(b)));
    const today = fmt(new Date());
    const build = (days: any[]) => {
      this.calCells = [];
      for (let day = 1; day <= end.getDate(); day++) {
        const date = fmt(new Date(this.calYear, this.calMonth, day));
        const info = days.find(d => d.date === date);
        const requested = info ? Number(info.requested_count || 0) : 0;
        const remaining = info ? (info.remaining_quantity ?? null) : (this.offer?.daily_capacity ?? null);
        const available = date >= today && !blocked.has(date) && (info ? !!info.is_available : (remaining == null || remaining > 0));
        this.calCells.push({ day, date, available, remaining, requested });
      }
      if (this.selectedDate) {
        const sel = this.calCells.find(c => c.date === this.selectedDate);
        if (!sel || !sel.available) { this.selectedDate = null; this.selectedRemaining = null; this.selectedRequested = 0; }
      }
    };
    this.api.getOfferAvailability(this.offer.id, fmt(start), fmt(end)).subscribe({
      next: (days) => build(days || []),
      error: () => build([])
    });
  }

  selectDate(cell: DayCell): void {
    this.selectedDate = cell.date;
    this.selectedRemaining = cell.remaining;
    this.selectedRequested = cell.requested || 0;
    this.offer!.blocked_dates = this.offer!.blocked_dates || [];
    this.clampQuantity();
  }

  clampQuantity(): void {
    const cap = this.maxAllowed;
    if (this.quantity > cap) this.quantity = cap;
    if (this.quantity < 1) this.quantity = 1;
  }

  addToCart(): void {
    const o = this.offer;
    if (!o) return;
    if (this.bookable && !this.selectedDate) { this.error = 'Choisissez une date disponible.'; return; }
    this.clampQuantity();
    this.cart.add({
      offerId: o.id,
      supplierId: o.supplier_id,
      supplierName: o.supplier_name || '',
      category: o.supplier_category || '',
      offerTitle: o.title,
      pricePerPerson: o.price_per_person,
      guests: this.quantity,
      city: o.supplier_city || null,
      availabilityMode: o.availability_mode || 'none',
      dailyCapacity: o.daily_capacity ?? null,
      bookingDate: this.bookable ? this.selectedDate : null,
    });
    this.router.navigate(['/commande']);
  }
}
