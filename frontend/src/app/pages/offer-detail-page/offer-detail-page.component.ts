import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PublicNavComponent } from '../../components/public-nav/public-nav.component';
import { CartService } from '../../services/cart.service';
import { SmartLifeApiService, SupplierOffer, resolveImageUrl } from '../../services/smartlife-api.service';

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
      <div class="breadcrumb"><a routerLink="/suppliers">Prestataires</a> <span>&rsaquo;</span> {{ catLabel(offer.supplier_category) || 'Offre' }} <span>&rsaquo;</span> {{ offer.title }}</div>
      <div class="layout">
        <section class="gallery">
          <div class="main-image">
            <img *ngIf="activeImage" [src]="imageSrc(activeImage.url)" [alt]="offer.title" [attr.loading]="offer.images?.length && offer.images![0].id !== activeImage.id ? 'lazy' : 'eager'" decoding="async" />
            <div *ngIf="!activeImage" class="placeholder">Photos à venir</div>
          </div>
          <div class="thumbs" *ngIf="(offer.images || []).length > 1">
            <button type="button" class="thumb" *ngFor="let img of offer.images" [class.active]="activeImage?.id===img.id" (click)="activeImage=img">
              <img [src]="imageSrc(img.url)" [alt]="offer.title" loading="lazy" decoding="async" />
            </button>
          </div>
        </section>

        <section class="details">
          <span class="pill">{{ catLabel(offer.supplier_category) }}</span>
          <h1>{{ offer.title }}</h1>
          <p class="supplier">{{ offer.supplier_name }}<span *ngIf="offer.supplier_city"> &middot; {{ offer.supplier_city }}</span></p>
          <p class="price">{{ offer.price_per_person | number:'1.0-2' }} <small>{{ isFlat ? 'TND (forfait)' : 'TND / personne' }}</small></p>
          <p class="desc" *ngIf="offer.description">{{ offer.description }}</p>
          <p class="muted" *ngIf="!isFlat && offer.min_guests">Minimum {{ offer.min_guests }} {{ offer.min_guests > 1 ? 'invités' : 'invité' }}<span *ngIf="offer.max_guests"> &middot; maximum {{ offer.max_guests }}</span></p>
          <p class="muted" *ngIf="isFlat">Forfait à prix fixe — vous choisissez ce forfait parmi ceux proposés par le prestataire.</p>

          <div class="trust" *ngIf="offer.deposit_percent != null || offer.min_notice_days != null || offer.cancellation_policy || offer.supplier_whatsapp || offer.supplier_phone">
            <p *ngIf="offer.deposit_percent!=null"><strong>Acompte :</strong> {{ offer.deposit_percent }}%</p>
            <p *ngIf="offer.min_notice_days!=null"><strong>Délai minimum :</strong> {{ offer.min_notice_days }} jour(s) avant</p>
            <p *ngIf="offer.cancellation_policy"><strong>Annulation :</strong> {{ offer.cancellation_policy }}</p>
            <p *ngIf="offer.supplier_whatsapp || offer.supplier_phone"><strong>Contact :</strong> {{ offer.supplier_whatsapp || offer.supplier_phone }}</p>
          </div>

          <div class="calendar" *ngIf="bookable">
            <div class="cal-head">
              <button type="button" class="nav" (click)="prevMonth()" [disabled]="!canPrevMonth" [style.opacity]="canPrevMonth ? null : 0.4" aria-label="Mois précédent">&lsaquo;</button>
              <strong>{{ monthLabel }}</strong>
              <button type="button" class="nav" (click)="nextMonth()" aria-label="Mois suivant">&rsaquo;</button>
            </div>
            <p class="legend"><span class="dot ok"></span> Disponible <span class="dot no"></span> Indisponible</p>
            <div class="cal-grid">
              <span class="cal-wd" *ngFor="let w of weekdays">{{ w }}</span>
              <span *ngFor="let pad of calPadding" class="cal-pad"></span>
              <button type="button" class="cal-day" *ngFor="let c of calCells"
                [class.unavailable]="!c.available" [class.selected]="selectedDate===c.date"
                [disabled]="!c.available" [attr.data-date]="c.date"
                [title]="(c.available ? ('Disponible' + (c.remaining != null ? ' · Restant : ' + c.remaining : '')) : 'Indisponible') + (c.requested ? ' · ' + c.requested + ' demande(s)' : '')"
                (click)="selectDate(c)"><span>{{ c.day }}</span><small *ngIf="c.requested" class="req">{{ c.requested }}</small></button>
            </div>
            <p class="hint" *ngIf="selectedDate">Date choisie : <strong>{{ selectedDate }}</strong><span *ngIf="selectedRemaining != null"> &middot; Restant ce jour : {{ selectedRemaining }}</span><span *ngIf="selectedRequested>0"> &middot; {{ selectedRequested }} autre(s) demande(s) sur cette date</span></p>
            <p class="hint" *ngIf="!selectedDate">Choisissez une date disponible pour continuer.</p>
          </div>

          <div class="config">
            <label *ngIf="!isFlat">Quantité / invités
              <input type="number" [attr.min]="offer.min_guests || 1" [attr.max]="maxAllowed" [(ngModel)]="quantity" (ngModelChange)="capQuantity()" (blur)="clampQuantity()" />
            </label>
            <div class="total">
              <span>Total estimé</span>
              <strong>{{ (isFlat ? offer.price_per_person : offer.price_per_person * quantity) | number:'1.0-2' }} TND</strong>
            </div>
          </div>

          <p class="error" *ngIf="error">{{ error }}</p>
          <button type="button" class="add-btn" [disabled]="bookable && !selectedDate" (click)="addToCart()">Ajouter à ma commande</button>
          <p class="muted small center">Vous pourrez renseigner votre nom et téléphone à l'étape suivante.</p>
        </section>
      </div>
    </main>
    <ng-template #loadingTpl><main class="page"><p class="muted" *ngIf="!error">Chargement de l'offre…</p><p class="error" *ngIf="error">{{ error }}</p></main></ng-template>
  `,
  styles: [`:host{display:block}.page{min-height:calc(100vh - 62px);background:var(--cream);padding:2.2rem 6vw 4.5rem;color:var(--ink);font-family:var(--font-sans)}.breadcrumb{font-size:.85rem;color:var(--soft);margin-bottom:1.35rem;max-width:1320px;margin-left:auto;margin-right:auto}.breadcrumb a{color:var(--forest);text-decoration:none;font-weight:600}.breadcrumb a:hover{text-decoration:underline}.breadcrumb span{margin:0 .4rem}.layout{display:grid;grid-template-columns:minmax(0,1.05fr)minmax(0,1fr);gap:2rem;align-items:start;max-width:1320px;margin:0 auto}.gallery{background:#fff;border:1px solid var(--line);border-radius:26px;padding:1rem;box-shadow:0 18px 48px rgba(28,25,23,.05);position:sticky;top:92px}.main-image{height:min(460px,48vw);border-radius:18px;overflow:hidden;background:linear-gradient(135deg,#f5f1ea,#ede8df);display:grid;place-items:center}.main-image img{width:100%;height:100%;object-fit:cover;animation:fadeImg .3s ease-out}.placeholder{color:#a8a29e;font-weight:600}.thumbs{display:flex;gap:.55rem;margin-top:.8rem;flex-wrap:wrap}.thumb{width:68px;height:68px;padding:0;border:2px solid transparent;border-radius:12px;overflow:hidden;cursor:pointer;background:#f3f1ec;transition:border-color .18s,transform .18s,box-shadow .18s;opacity:.8}.thumb:hover{transform:translateY(-2px);opacity:1}.thumb.active{border-color:var(--forest);box-shadow:0 0 0 3px rgba(31,77,58,.12);opacity:1}.thumb img{width:100%;height:100%;object-fit:cover;display:block}.details{background:#fff;border:1px solid var(--line);border-radius:26px;padding:1.8rem;box-shadow:0 18px 48px rgba(28,25,23,.05)}.pill{display:inline-block;background:var(--forest-tint);color:var(--forest);padding:.28rem .75rem;border-radius:999px;font-size:.74rem;font-weight:700}h1{margin:.8rem 0 .35rem;font-family:var(--font-serif);font-weight:600;font-size:clamp(2rem,3.2vw,2.75rem);line-height:1.1;letter-spacing:-.02em}.supplier{color:var(--muted);margin:0;font-weight:600;font-size:.95rem}.price{font-family:var(--font-serif);font-size:2.3rem;font-weight:700;color:var(--forest);margin:1.1rem 0 .5rem;line-height:1.1}.price small{font-family:var(--font-sans);font-size:.9rem;font-weight:600;color:var(--soft);letter-spacing:0}.desc{white-space:pre-line;line-height:1.75;color:#44403c;font-size:.94rem;margin:.8rem 0}.muted{color:#78716c;font-size:.88rem}.small{font-size:.8rem;margin-top:.65rem}.center{text-align:center}.trust{margin-top:1.1rem;padding:1.05rem 1.15rem;border:1px solid #ede5d5;border-radius:16px;background:linear-gradient(135deg,#fdfaf2,#f8fbf6);display:grid;gap:.45rem}.trust p{margin:0;color:#44403c;font-size:.89rem;line-height:1.55}.trust strong{color:var(--forest-deep)}.calendar{margin-top:1.3rem;padding:1.15rem;border-radius:18px;background:#fcfaf7;border:1px solid var(--line)}.cal-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:.6rem;text-transform:capitalize;font-family:var(--font-serif);font-size:1.2rem;color:var(--ink)}.cal-head strong{font-weight:600}.nav{border:1px solid var(--line);background:#fff;border-radius:50%;width:34px;height:34px;cursor:pointer;font-size:1.15rem;color:var(--forest);line-height:1;transition:background .18s,border-color .18s}.nav:hover{background:var(--forest-tint);border-color:#b7c7ad}.legend{display:flex;align-items:center;gap:.4rem;font-size:.78rem;color:#57534e;margin:.25rem 0 .7rem}.dot{width:10px;height:10px;border-radius:50%;display:inline-block;margin-left:.6rem}.dot:first-child{margin-left:0}.dot.ok{background:#86efac}.dot.no{background:#e5d6cc}.cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}.cal-wd{text-align:center;font-size:.74rem;font-weight:700;color:#78716c;padding:.25rem 0}.cal-pad{height:38px}.cal-day{height:38px;border:1px solid #cde5c8;background:#f2faf0;color:#166534;border-radius:10px;font-weight:700;font-size:.85rem;cursor:pointer;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1;transition:background .16s,transform .16s,box-shadow .16s}.cal-day:hover:not(:disabled){background:#e2f4dd;transform:translateY(-1px)}.cal-day.unavailable,.cal-day:disabled{background:#f4ece6;border-color:#ebded5;color:#b3a297;cursor:not-allowed;opacity:1;font-weight:500;text-decoration:line-through}.cal-day .req{position:absolute;top:2px;right:3px;font-size:.58rem;background:#b98d47;color:#fff;border-radius:8px;padding:1px 4px}.cal-day.selected{background:linear-gradient(135deg,#2f6a52,#173b2c);color:#fff;border-color:#173b2c;box-shadow:0 6px 14px rgba(23,59,44,.24);text-decoration:none}.hint{color:var(--forest);font-size:.83rem;margin:.8rem 0 0;line-height:1.6}.config{display:flex;align-items:end;justify-content:space-between;gap:1rem;margin-top:1.4rem;padding-top:1.3rem;border-top:1px solid var(--line);flex-wrap:wrap}label{display:grid;gap:.4rem;font-weight:700;font-size:.88rem;color:#3f3b36}input{width:140px;padding:.75rem .85rem;border:1px solid #d8d3ca;border-radius:12px;font:inherit;background:#fcfaf7;transition:border-color .18s,box-shadow .18s}input:focus{outline:none;border-color:var(--forest);box-shadow:0 0 0 3px rgba(31,77,58,.1)}.total{display:grid;text-align:right}.total span{font-size:.8rem;color:#78716c;font-weight:600}.total strong{font-family:var(--font-serif);font-size:1.85rem;color:var(--forest);font-weight:700}.add-btn{width:100%;margin-top:1.3rem;padding:1rem;border:0;border-radius:999px;background:linear-gradient(135deg,#2f6a52,#173b2c);color:#fff;font-weight:700;font-size:.98rem;cursor:pointer;box-shadow:0 12px 28px rgba(31,77,58,.22);transition:transform .18s,box-shadow .18s}.add-btn:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 16px 32px rgba(31,77,58,.28)}.add-btn:disabled{background:#c8c1b7;cursor:not-allowed;box-shadow:none}.error{color:#b91c1c;margin:.85rem 0 0}@keyframes fadeImg{from{opacity:.6}to{opacity:1}}@media (max-width:860px){.layout{grid-template-columns:1fr}.gallery{position:static}.main-image{height:300px}.details{padding:1.3rem}}`]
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
        this.quantity = this.isFlat ? 1 : Math.max(o.min_guests || 1, 1);
        if (this.bookable) this.loadMonth();
      },
      error: () => this.error = 'Offre introuvable.'
    });
  }

  imageSrc(url: string): string { return resolveImageUrl(url); }

  get isFlat(): boolean { return this.offer?.pricing_mode === 'flat'; }

  catLabel(name?: string): string {
    return name || '';
  }

  get monthLabel(): string {
    return new Date(this.calYear, this.calMonth, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  }

  get maxAllowed(): number {
    if (!this.offer || this.isFlat) return 1;
    const caps = [this.offer.max_guests ?? Infinity, this.offer.daily_capacity ?? Infinity, this.selectedRemaining ?? Infinity];
    const cap = Math.min(...caps);
    return Number.isFinite(cap) ? Math.max(this.offer.min_guests || 1, cap) : 1000;
  }

  get canPrevMonth(): boolean {
    const now = new Date();
    return this.calYear > now.getFullYear() || (this.calYear === now.getFullYear() && this.calMonth > now.getMonth());
  }

  prevMonth(): void {
    if (!this.canPrevMonth) return;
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
    const now = new Date();
    const notice = Math.max(0, Number(this.offer?.min_notice_days || 0) || 0);
    const earliest = new Date(now.getFullYear(), now.getMonth(), now.getDate() + notice);
    const minDateStr = fmt(earliest);
    const minQty = this.isFlat ? 1 : Math.max(Number(this.offer?.min_guests || 1) || 1, 1);
    const build = (days: any[]) => {
      this.calCells = [];
      for (let day = 1; day <= end.getDate(); day++) {
        const date = fmt(new Date(this.calYear, this.calMonth, day));
        const info = days.find(d => d.date === date);
        const requested = info ? Number(info.requested_count || 0) : 0;
        const remaining = info ? (info.remaining_quantity ?? null) : (this.offer?.daily_capacity ?? null);
        const enoughStock = remaining == null || remaining >= minQty;
        const available = date >= minDateStr && !blocked.has(date) && enoughStock && (info ? !!info.is_available : (remaining == null || remaining > 0));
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

  capQuantity(): void {
    const cap = this.maxAllowed;
    if (Number(this.quantity) > cap) this.quantity = cap;
  }

  clampQuantity(): void {
    if (this.isFlat) { this.quantity = 1; return; }
    const min = Math.max(Number(this.offer?.min_guests || 1) || 1, 1);
    const cap = Math.max(this.maxAllowed, min);
    const value = Math.floor(Number(this.quantity));
    this.quantity = Number.isFinite(value) ? Math.min(Math.max(value, min), cap) : min;
  }

  addToCart(): void {
    const o = this.offer;
    if (!o) return;
    if (this.bookable && !this.selectedDate) { this.error = 'Choisissez une date disponible.'; return; }
    this.clampQuantity();
    this.error = '';
    this.cart.add({
      offerId: o.id,
      supplierId: o.supplier_id,
      supplierName: o.supplier_name || '',
      category: o.supplier_category || '',
      offerTitle: o.title,
      pricePerPerson: o.price_per_person,
      pricingMode: o.pricing_mode || 'per_person',
      guests: this.isFlat ? 1 : this.quantity,
      minGuests: this.isFlat ? 1 : o.min_guests,
      city: o.supplier_city || null,
      availabilityMode: o.availability_mode || 'none',
      dailyCapacity: o.daily_capacity ?? null,
      bookingDate: this.bookable ? this.selectedDate : null,
    });
    this.router.navigate(['/commande']);
  }
}
