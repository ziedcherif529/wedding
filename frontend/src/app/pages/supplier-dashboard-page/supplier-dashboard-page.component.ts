import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { OfferBooking, OfferImage, SmartLifeApiService, SupplierCategory, SupplierOffer, SupplierPublic, resolveImageUrl } from '../../services/smartlife-api.service';

interface CalendarCell {
  day: number;
  date: string;
  available: boolean;
  blocked: boolean;
  remaining: number | null;
}

@Component({
  selector: 'app-supplier-dashboard-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="shell">
      <aside class="sidebar">
        <div class="brand">e-wed</div>
        <p class="side-note">Espace Prestataire</p>
        <nav>
          <a class="active">Mes offres</a>
          <a (click)="logout()">Déconnexion</a>
        </nav>
      </aside>
      <main class="main">
        <header class="topbar">
          <div>
            <p class="eyebrow">Prestataire</p>
            <h1>{{ profile?.company_name || 'Mon espace' }}</h1>
            <p class="sub" *ngIf="profile">{{ profile.category }} <span *ngIf="profile.city">• {{ profile.city }}</span></p>
          </div>
        </header>

        <p class="notice" *ngIf="loading">Chargement...</p>
        <p class="notice error" *ngIf="error">{{ error }}</p>
        <p class="notice success" *ngIf="success">{{ success }}</p>

        <section class="panel" *ngIf="profile">
          <h2>Mon profil prestataire</h2>
          <div class="form">
            <label>WhatsApp<input [(ngModel)]="profileForm.whatsapp" placeholder="+216 ..."></label>
            <label>Villes desservies<input [(ngModel)]="profileForm.service_cities" placeholder="Tunis, Sousse..."></label>
            <label>Délai minimum (jours)<input type="number" min="0" [(ngModel)]="profileForm.min_notice_days"></label>
            <label>Acompte %<input type="number" min="0" max="100" [(ngModel)]="profileForm.deposit_percent"></label>
            <label class="wide">Politique d'annulation<textarea rows="2" [(ngModel)]="profileForm.cancellation_policy" placeholder="Ex: acompte non remboursable..."></textarea></label>
          </div>
          <div class="actions"><button class="ghost" type="button" (click)="saveProfile()">Enregistrer le profil</button></div>
        </section>

        <section class="panel" *ngIf="profile">
          <h2>{{ pricingMode === 'flat' ? (editingId ? 'Modifier le forfait' : 'Ajouter un forfait') : 'Nouvelle offre / modifier une offre' }}</h2>
          <p class="sub" *ngIf="pricingMode === 'flat'">Votre catégorie est en prix fixe par forfait : créez autant de forfaits que vous souhaitez (ex: Bronze, Gold, Premium), chacun avec son prix global. Le client choisit le forfait qui lui convient.</p>
          <p class="sub" *ngIf="pricingMode !== 'flat'">Prix par personne, invités, photos, et options facultatives (calendrier / quantité par jour).</p>
          <div class="form">
            <label>{{ pricingMode === 'flat' ? 'Nom du forfait' : "Titre de l'offre" }}<input [(ngModel)]="form.title" [placeholder]="pricingMode === 'flat' ? 'Ex: Forfait Gold, Pack Salle Privée...' : 'Ex: Menu mariage premium'"></label>
            <label>{{ pricingMode === 'flat' ? 'Prix du forfait (TND, prix fixe)' : 'Prix par personne (TND)' }}<input type="number" min="0" step="0.5" [(ngModel)]="form.price_per_person"></label>
            <ng-container *ngIf="pricingMode !== 'flat'">
              <label>Min invités<input type="number" min="1" [(ngModel)]="form.min_guests"></label>
              <label>Max invités (optionnel)<input type="number" min="1" [(ngModel)]="form.max_guests" placeholder="Laisser vide si illimité"></label>
            </ng-container>
            <label>Disponibilité
              <select [(ngModel)]="form.availability_mode">
                <option value="none">Aucune (standard)</option>
                <option value="calendar">Calendrier (dates réservables)</option>
                <option value="stock">Calendrier + quantité/jour (ex: pâtisserie)</option>
              </select>
            </label>
            <label>Quantité / capacité par jour (optionnel)
              <input type="number" min="1" [(ngModel)]="form.daily_capacity" [disabled]="form.availability_mode==='none'" placeholder="Ex: 50">
            </label>
            <label class="wide">Description<textarea [(ngModel)]="form.description" rows="3" placeholder="Détails de l'offre"></textarea></label>
            <label class="check"><input type="checkbox" [(ngModel)]="form.is_active"> Offre active</label>
          </div>
          <p class="hint" *ngIf="form.availability_mode!=='none'">Les clients verront un calendrier : les dates en rouge sont indisponibles et ne peuvent pas être choisies.</p>
          <div class="actions">
            <button class="primary" type="button" (click)="saveOffer()" [disabled]="saving">{{ saving ? 'Enregistrement...' : (editingId ? 'Mettre à jour' : "Ajouter l'offre") }}</button>
            <button class="ghost" *ngIf="editingId" (click)="resetForm()">Annuler</button>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head"><h2>{{ pricingMode === 'flat' ? 'Mes forfaits' : 'Mes offres' }}</h2><span class="count">{{ offers.length }}</span></div>
          <p class="empty" *ngIf="!offers.length">{{ pricingMode === 'flat' ? 'Aucun forfait pour le moment.' : 'Aucune offre pour le moment.' }}</p>
          <div class="offers">
            <article class="offer" *ngFor="let o of offers">
              <div class="offer-top">
                <div>
                  <h3>{{ o.title }}</h3>
                  <p class="muted" *ngIf="isOfferFlat(o)">{{ o.price_per_person | number:'1.0-2' }} TND (forfait — prix fixe)</p>
                  <p class="muted" *ngIf="!isOfferFlat(o)">{{ o.price_per_person | number:'1.0-2' }} TND / personne • min {{ o.min_guests }}<span *ngIf="o.max_guests"> • max {{ o.max_guests }}</span></p>
                  <p class="muted" *ngIf="o.availability_mode && o.availability_mode!=='none'">
                    {{ o.availability_mode==='stock' ? 'Stock/jour' : 'Calendrier' }}
                    <span *ngIf="o.daily_capacity"> • capacité {{ o.daily_capacity }}/jour</span>
                    <span *ngIf="!o.daily_capacity"> • sans limite de quantité</span>
                  </p>
                </div>
                <span class="status" [class.off]="!o.is_active">{{ o.is_active ? 'Active' : 'Inactive' }}</span>
              </div>
              <p class="desc" *ngIf="o.description">{{ o.description }}</p>

              <div class="media-block">
                <div class="media-head"><strong>Photos de l'offre</strong><span class="muted">{{ (o.images || []).length }}/6</span></div>
                <div class="thumbs" *ngIf="(o.images || []).length">
                  <div class="thumb" *ngFor="let img of o.images">
                    <img [src]="imageSrc(img.url)" [alt]="o.title" />
                    <button type="button" class="remove-thumb" (click)="removeImage(o, img)" title="Supprimer la photo">×</button>
                  </div>
                </div>
                <div class="upload-row">
                  <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple (change)="onFiles(o, $event)" />
                  <button type="button" class="ghost small" [disabled]="!selectedFiles[o.id]?.length || uploadingId===o.id" (click)="uploadImages(o)">
                    {{ uploadingId===o.id ? 'Envoi...' : 'Ajouter les photos' }}
                  </button>
                </div>
              </div>

              <div class="row-actions">
                <button class="ghost" (click)="edit(o)">Modifier</button>
                <button class="ghost" *ngIf="o.availability_mode && o.availability_mode!=='none'" (click)="toggleCalendar(o)">{{ calOfferId===o.id ? 'Masquer le calendrier' : 'Calendrier disponibilité' }}</button>
                <button class="ghost" *ngIf="o.availability_mode && o.availability_mode!=='none'" (click)="loadBookings(o)">{{ selectedOfferId===o.id ? 'Masquer réservations' : 'Voir réservations' }}</button>
                <button class="danger" (click)="remove(o)">Supprimer</button>
              </div>

              <div class="calendar-box" *ngIf="calOfferId===o.id">
                <div class="cal-head">
                  <button type="button" class="ghost small" (click)="prevMonth()">‹</button>
                  <strong>{{ monthLabel }}</strong>
                  <button type="button" class="ghost small" (click)="nextMonth()">›</button>
                </div>
                <p class="hint">Cliquez sur une date pour la bloquer / la libérer. Rouge = indisponible (bloquée ou complète).</p>
                <div class="cal-grid">
                  <span class="cal-wd" *ngFor="let w of weekdays">{{ w }}</span>
                  <span *ngFor="let pad of calPadding" class="cal-pad"></span>
                  <button type="button" class="cal-day" *ngFor="let c of calCells"
                    [class.unavailable]="!c.available" [class.blocked]="c.blocked" [class.selected]="c.date===selectedCalDate"
                    [attr.data-date]="c.date" [title]="c.blocked ? 'Bloquée par le prestataire' : (c.available ? 'Disponible' : 'Complète')"
                    (click)="toggleDay(o, c)">{{ c.day }}</button>
                </div>
              </div>

              <div class="bookings" *ngIf="selectedOfferId===o.id">
                <p class="muted" *ngIf="bookingsLoading">Chargement des réservations...</p>
                <p class="empty" *ngIf="!bookingsLoading && !bookings.length">Aucune réservation.</p>
                <div class="booking" *ngFor="let b of bookings">
                  <div><strong>{{ b.booking_date }}</strong> — Qté {{ b.quantity }} <span class="muted" *ngIf="b.customer_name">• {{ b.customer_name }}</span> <span class="muted" *ngIf="b.customer_phone">({{ b.customer_phone }})</span></div>
                  <button class="danger small" (click)="deleteBooking(b)">Supprimer</button>
                </div>
              </div>
            </article>
          </div>
        </section>

                <section class="panel">
          <div class="panel-head"><h2>Commandes reçues</h2><span class="count">{{ orders.length }}</span><button class="ghost small" (click)="loadOrders()">Rafraîchir</button></div>
          <p class="empty" *ngIf="!orders.length">Aucune commande reçue pour le moment.</p>
          <div class="orders" *ngIf="orders.length">
            <article class="order" *ngFor="let o of orders">
              <div>
                <strong>{{ o.offer_title || 'Offre' }}</strong> <span class="muted">#{{ o.tracking_code }}</span>
                <p class="muted">{{ o.booking_date || 'Sans date' }} · Quantité {{ o.quantity }} · {{ o.customer_name || 'Client' }} <span *ngIf="o.customer_phone">({{ o.customer_phone }})</span></p>
                <p class="muted" *ngIf="o.note">{{ o.note }}</p>
              </div>
              <div class="order-actions">
                <select [ngModel]="o.status || 'new'" (ngModelChange)="setOrderStatus(o,$event)">
                  <option value="new">Nouveau</option>
                  <option value="confirmed">Confirmé</option>
                  <option value="refused">Refusé</option>
                  <option value="completed">Terminé</option>
                  <option value="cancelled">Annulé</option>
                </select>
                <span class="status" [attr.data-status]="o.status||'new'">{{ statusLabel(o.status) }}</span>
              </div>
            </article>
          </div>
        </section>
      </main>
    </div>
  `,
  styles: [`
    :host { display:block; }
    .shell { min-height:100vh; display:grid; grid-template-columns:240px 1fr; background:#f5f7fb; }
    .sidebar { background:#111827; color:#fff; padding:2rem 1rem; }
    .brand { font-size:1.4rem; font-weight:800; margin:0 .7rem .4rem; }
    .side-note { color:#9ca3af; margin:0 .7rem 1.5rem; font-size:.85rem; }
    nav { display:grid; gap:.4rem; }
    nav a { color:#cbd5e1; text-decoration:none; padding:.8rem 1rem; border-radius:10px; cursor:pointer; }
    nav a.active, nav a:hover { background:rgba(255,255,255,.1); color:#fff; }
    .main { padding:clamp(1rem,4vw,2.5rem); }
    .topbar { margin-bottom:1.25rem; }
    .eyebrow { color:#7c3aed; text-transform:uppercase; font-size:.72rem; font-weight:750; letter-spacing:.12em; margin:0 0 .35rem; }
    h1 { margin:0; font-size:clamp(1.7rem,3vw,2.2rem); letter-spacing:-.03em; } h2 { margin:0 0 .75rem; font-size:1.15rem; } h3 { margin:0; font-size:1rem; }
    .sub { color:#64748b; margin:.35rem 0 0; }
    .panel { background:#fff; border:1px solid #e8ebf2; border-radius:16px; box-shadow:0 8px 26px rgba(15,23,42,.045); padding:1.25rem; margin-bottom:1rem; }
    .form { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:1rem; margin-top:1rem; }
    label { display:grid; gap:.35rem; font-weight:600; font-size:.9rem; color:#374151; }
    input, textarea, select { padding:.8rem .9rem; border:1px solid #d1d5db; border-radius:10px; font:inherit; background:#fff; }
    .wide { grid-column:1/-1; } .check { display:flex; align-items:center; gap:.6rem; }
    .actions { display:flex; gap:.75rem; margin-top:1rem; }
    .primary, .ghost, .danger { padding:.75rem 1rem; border-radius:10px; border:0; font-weight:700; cursor:pointer; font:inherit; }
    .primary { background:#7c3aed; color:#fff; } .ghost { background:#f3f4f6; color:#111827; } .danger { background:#fee2e2; color:#b91c1c; }
    .danger.small { padding:.35rem .6rem; font-size:.78rem; }
    .panel-head { display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; }
    .count { background:#ede9fe; color:#6d28d9; border-radius:999px; padding:.2rem .6rem; font-size:.8rem; font-weight:700; }
    .offers { display:grid; gap:1rem; }
    .offer { border:1px solid #eceef5; border-radius:14px; padding:1rem; }
    .offer-top { display:flex; justify-content:space-between; gap:1rem; align-items:flex-start; }
    .muted { color:#64748b; margin:.25rem 0 0; font-size:.88rem; } .desc { color:#4b5563; margin:.6rem 0 0; white-space:pre-line; }
    .status { background:#dcfce7; color:#166534; padding:.25rem .6rem; border-radius:999px; font-size:.75rem; font-weight:700; }
    .status.off { background:#f3f4f6; color:#6b7280; }
    .row-actions { display:flex; gap:.6rem; margin-top:.9rem; flex-wrap:wrap; }
    .media-block { margin-top:.85rem; padding:.75rem; border-radius:12px; background:#fafafd; border:1px solid #eef0f7; }
    .media-head { display:flex; justify-content:space-between; align-items:center; font-size:.88rem; }
    .thumbs { display:flex; gap:.5rem; flex-wrap:wrap; margin:.6rem 0; }
    .thumb { position:relative; width:76px; height:76px; border-radius:10px; overflow:hidden; border:1px solid #d8dce8; }
    .thumb img { width:100%; height:100%; object-fit:cover; }
    .remove-thumb { position:absolute; top:2px; right:2px; width:20px; height:20px; border:0; border-radius:50%; background:rgba(185,28,28,.9); color:#fff; font-weight:700; cursor:pointer; line-height:1; }
    .upload-row { display:flex; align-items:center; gap:.6rem; flex-wrap:wrap; }
    .upload-row input { font-size:.8rem; padding:.4rem; }
    .calendar-box { margin-top:1rem; padding:.85rem; border-radius:12px; background:#fafafd; border:1px solid #eef0f7; }
    .cal-head { display:flex; justify-content:space-between; align-items:center; margin-bottom:.5rem; }
    .cal-grid { display:grid; grid-template-columns:repeat(7,1fr); gap:4px; margin-top:.6rem; max-width:420px; }
    .cal-wd { text-align:center; font-size:.75rem; font-weight:700; color:#64748b; padding:.2rem 0; }
    .cal-pad { height:34px; }
    .cal-day { height:34px; border:1px solid #dcfce7; background:#f0fdf4; color:#166534; border-radius:8px; font-weight:700; cursor:pointer; }
    .cal-day.unavailable { background:#fee2e2; border-color:#fecaca; color:#b91c1c; }
    .cal-day.blocked { background:#ef4444; border-color:#dc2626; color:#fff; }
    .cal-day.selected { outline:2px solid #7c3aed; }
    .bookings { margin-top:1rem; padding-top:1rem; border-top:1px dashed #e5e7eb; display:grid; gap:.5rem; }
    .booking { display:flex; justify-content:space-between; gap:1rem; align-items:center; padding:.65rem .75rem; background:#fafafa; border-radius:10px; font-size:.88rem; }
    .orders { display:grid; gap:.7rem; }
    .order { display:flex; justify-content:space-between; gap:1rem; align-items:flex-start; border:1px solid #eceef5; border-radius:12px; padding:.85rem; }
    .ghost.small { padding:.4rem .65rem; font-size:.8rem; }
    .notice { color:#475569; } .error { color:#b91c1c; } .success { color:#166534; } .empty { color:#64748b; }
    .hint { color:#6d28d9; font-size:.82rem; margin:.5rem 0 0; }
    @media (max-width: 800px) { .shell { grid-template-columns:1fr; } .form { grid-template-columns:1fr; } .booking{flex-direction:column; align-items:flex-start;} }
  `]
})
export class SupplierDashboardPageComponent implements OnInit {
  profile: SupplierPublic | null = null;
  offers: SupplierOffer[] = [];
  categories: SupplierCategory[] = [];
  bookings: OfferBooking[] = [];
  orders: OfferBooking[] = [];
  selectedOfferId: string | null = null;
  loading = true; saving = false; bookingsLoading = false; error = ''; success = '';
  editingId: string | null = null;
  form: any = { title: '', description: '', price_per_person: 0, min_guests: 1, max_guests: null, is_active: true, availability_mode: 'none', daily_capacity: null };
  profileForm: any = { whatsapp: '', service_cities: '', min_notice_days: null, deposit_percent: null, cancellation_policy: '' };

  selectedFiles: Record<string, File[]> = {};
  uploadingId: string | null = null;
  calOfferId: string | null = null;
  calYear = new Date().getFullYear();
  calMonth = new Date().getMonth();
  calCells: (CalendarCell | null)[] = [];
  calPadding = 0;
  selectedCalDate: string | null = null;
  readonly weekdays = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

  constructor(private api: SmartLifeApiService, private auth: AuthService, private router: Router) {}

  ngOnInit(): void {
    this.load();
    this.loadOrders();
    this.api.getSupplierCategories().subscribe({ next: (c) => this.categories = c || [], error: () => {} });
  }

  get pricingMode(): 'per_person' | 'flat' {
    const found = this.categories.find((c) => c.name === this.profile?.category);
    if (found) return found.pricing_mode === 'flat' ? 'flat' : 'per_person';
    return this.offers.length > 0 && this.offers.every((o) => o.pricing_mode === 'flat') ? 'flat' : 'per_person';
  }

  isOfferFlat(o: SupplierOffer): boolean { return (o.pricing_mode || 'per_person') === 'flat'; }

  imageSrc(url: string): string { return resolveImageUrl(url); }

  loadOrders(): void {
    this.api.supplierAllBookings().subscribe({
      next: (rows) => this.orders = rows,
      error: () => this.error = 'Impossible de charger les commandes.'
    });
  }

  statusLabel(s?: string): string {
    return ({new:'Nouveau',confirmed:'Confirmé',refused:'Refusé',completed:'Terminé',cancelled:'Annulé'} as any)[s||'new'] || s || 'Nouveau';
  }

  setOrderStatus(o: OfferBooking, status: string): void {
    this.api.supplierUpdateBookingStatus(o.id, { status }).subscribe({
      next: (r) => { o.status = r.status; this.success = 'Statut mis à jour.'; },
      error: () => this.error = 'Mise à jour du statut impossible.'
    });
  }

  load(): void {
    this.loading = true;
    this.api.supplierMe().subscribe({
      next: (p) => { this.profile = p; this.offers = p.offers || []; this.profileForm = { whatsapp: p.whatsapp || '', service_cities: p.service_cities || '', min_notice_days: p.min_notice_days ?? null, deposit_percent: p.deposit_percent ?? null, cancellation_policy: p.cancellation_policy || '' }; this.loading = false; if (this.calOfferId) this.loadCalendar(); },
      error: () => { this.error = 'Impossible de charger votre profil Prestataire.'; this.loading = false; }
    });
  }

  onFiles(o: SupplierOffer, event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFiles[o.id] = input.files ? Array.from(input.files) : [];
  }

  uploadImages(o: SupplierOffer): void {
    const files = this.selectedFiles[o.id] || [];
    if (!files.length) return;
    this.error = ''; this.success = '';
    this.uploadingId = o.id;
    this.api.uploadOfferImages(o.id, files).subscribe({
      next: () => { this.uploadingId = null; this.selectedFiles[o.id] = []; this.success = 'Photos ajoutées.'; this.load(); },
      error: (e) => { this.uploadingId = null; this.error = e?.error?.detail || 'Envoi des photos impossible.'; }
    });
  }

  removeImage(o: SupplierOffer, img: OfferImage): void {
    if (!confirm('Supprimer cette photo ?')) return;
    this.api.deleteOfferImage(o.id, img.id).subscribe({ next: () => { this.success = 'Photo supprimée.'; this.load(); }, error: () => this.error = 'Suppression impossible.' });
  }

  get monthLabel(): string {
    return new Date(this.calYear, this.calMonth, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  }

  prevMonth(): void {
    this.calMonth -= 1;
    if (this.calMonth < 0) { this.calMonth = 11; this.calYear -= 1; }
    this.loadCalendar();
  }

  nextMonth(): void {
    this.calMonth += 1;
    if (this.calMonth > 11) { this.calMonth = 0; this.calYear += 1; }
    this.loadCalendar();
  }

  toggleCalendar(o: SupplierOffer): void {
    if (this.calOfferId === o.id) { this.calOfferId = null; this.calCells = []; return; }
    this.calOfferId = o.id;
    const now = new Date();
    this.calYear = now.getFullYear(); this.calMonth = now.getMonth();
    this.loadCalendar();
  }

  loadCalendar(): void {
    if (!this.calOfferId) return;
    const offer = this.offers.find(o => o.id === this.calOfferId);
    const start = new Date(this.calYear, this.calMonth, 1);
    const end = new Date(this.calYear, this.calMonth + 1, 0);
    const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const blocked = new Set(offer?.blocked_dates || []);
    this.calPadding = (start.getDay() + 6) % 7;
    this.api.getOfferAvailability(this.calOfferId, fmt(start), fmt(end)).subscribe({
      next: (days) => {
        this.calCells = [];
        for (let day = 1; day <= end.getDate(); day++) {
          const date = fmt(new Date(this.calYear, this.calMonth, day));
          const info = days.find(d => d.date === date);
          this.calCells.push({
            day, date,
            available: info ? info.is_available : true,
            blocked: blocked.has(date),
            remaining: info ? (info.remaining_quantity ?? null) : null
          });
        }
      },
      error: () => this.error = 'Impossible de charger le calendrier.'
    });
  }

  toggleDay(o: SupplierOffer, cell: CalendarCell): void {
    const isBlocked = (o.blocked_dates || []).includes(cell.date);
    const req = isBlocked ? this.api.removeBlockedDates(o.id, [cell.date]) : this.api.addBlockedDates(o.id, [cell.date]);
    req.subscribe({
      next: (dates) => {
        o.blocked_dates = dates;
        this.selectedCalDate = cell.date;
        this.success = isBlocked ? 'Date libérée.' : 'Date bloquée en rouge.';
        this.loadCalendar();
      },
      error: (e) => this.error = e?.error?.detail || 'Mise à jour du calendrier impossible.'
    });
  }

  saveOffer(): void {
    this.error = ''; this.success = '';
    if (!this.form.title || this.form.price_per_person == null) { this.error = this.pricingMode === 'flat' ? 'Titre et prix du forfait sont requis.' : 'Titre et prix par personne sont requis.'; return; }
    if (this.form.availability_mode !== 'none' && this.form.availability_mode === 'stock' && (!this.form.daily_capacity || Number(this.form.daily_capacity) < 1)) {
      this.error = 'Indiquez la quantité/capacité par jour pour le mode stock.'; return;
    }
    const isFlat = this.pricingMode === 'flat';
    const payload: any = {
      title: this.form.title,
      description: this.form.description || null,
      price_per_person: Number(this.form.price_per_person),
      min_guests: isFlat ? 1 : Number(this.form.min_guests || 1),
      max_guests: isFlat ? null : (this.form.max_guests ? Number(this.form.max_guests) : null),
      is_active: !!this.form.is_active,
      availability_mode: this.form.availability_mode || 'none',
      daily_capacity: this.form.daily_capacity ? Number(this.form.daily_capacity) : null,
    };
    this.saving = true;
    const req = this.editingId ? this.api.supplierUpdateOffer(this.editingId, payload) : this.api.supplierCreateOffer(payload);
    req.subscribe({
      next: () => { this.saving = false; this.success = this.editingId ? 'Offre mise à jour.' : 'Offre ajoutée.'; this.resetForm(); this.load(); },
      error: (e) => { this.saving = false; this.error = e?.error?.detail || 'Enregistrement impossible.'; }
    });
  }

  edit(o: SupplierOffer): void {
    this.editingId = o.id;
    this.form = { title: o.title, description: o.description || '', price_per_person: o.price_per_person, min_guests: o.min_guests, max_guests: o.max_guests, is_active: o.is_active, availability_mode: o.availability_mode || 'none', daily_capacity: o.daily_capacity ?? null };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  loadBookings(o: SupplierOffer): void {
    if (this.selectedOfferId === o.id) { this.selectedOfferId = null; this.bookings = []; return; }
    this.selectedOfferId = o.id; this.bookings = []; this.bookingsLoading = true;
    this.api.supplierOfferBookings(o.id).subscribe({
      next: (rows) => { this.bookings = rows; this.bookingsLoading = false; },
      error: () => { this.bookingsLoading = false; this.error = 'Impossible de charger les réservations.'; }
    });
  }

  deleteBooking(b: OfferBooking): void {
    if (!confirm('Supprimer cette réservation ?')) return;
    this.api.supplierDeleteBooking(b.id).subscribe({ next: () => { this.bookings = this.bookings.filter(x => x.id !== b.id); this.success = 'Réservation supprimée.'; this.loadOrders(); }, error: () => this.error = 'Suppression impossible.' });
  }

  remove(o: SupplierOffer): void {
    if (!confirm(`Supprimer l'offre "${o.title}" ?`)) return;
    this.api.supplierDeleteOffer(o.id).subscribe({ next: () => { this.success = 'Offre supprimée.'; if (this.calOfferId === o.id) this.calOfferId = null; this.load(); }, error: () => this.error = 'Suppression impossible.' });
  }

  resetForm(): void {
    this.editingId = null;
    this.form = { title: '', description: '', price_per_person: 0, min_guests: 1, max_guests: null, is_active: true, availability_mode: 'none', daily_capacity: null };
  }

  saveProfile(): void {
    if (!this.profile) return;
    this.api.supplierUpdateMe(this.profileForm).subscribe({
      next: (p) => { this.profile = { ...this.profile!, ...p }; this.success = 'Profil enregistré.'; },
      error: (e) => this.error = e?.error?.detail || 'Mise à jour du profil impossible.'
    });
  }

  logout(): void { this.auth.logout(); this.router.navigate(['/login']); }
}
