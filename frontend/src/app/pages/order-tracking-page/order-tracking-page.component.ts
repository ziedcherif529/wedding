import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PublicNavComponent } from '../../components/public-nav/public-nav.component';
import { OfferBooking, SmartLifeApiService } from '../../services/smartlife-api.service';

@Component({
  selector: 'app-order-tracking-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PublicNavComponent],
  template: `
    <app-public-nav></app-public-nav>
    <main class="page">
      <section class="hero">
        <p class="eyebrow">{{ giftMode ? 'Cadeau e-wed' : 'Suivi' }}</p>
        <h1>{{ giftMode ? 'Mon invitation cadeau' : 'Suivre ma commande' }}</h1>
        <p class="sub" *ngIf="giftMode">Chaque commande inclut une e-invitation personnalisée offerte. Entrez votre code de suivi et votre téléphone pour la créer et la partager.</p>
        <p class="sub" *ngIf="!giftMode">Entrez votre code de suivi et le numéro de téléphone utilisé lors de la commande.</p>
      </section>
      <section class="panel">
        <div class="form">
          <label>Code de suivi<input [(ngModel)]="code" placeholder="EW-XXXXXXXX"></label>
          <label>Téléphone<input [(ngModel)]="phone" placeholder="Votre numéro"></label>
          <button class="primary" type="button" (click)="track()" [disabled]="loading">{{ loading ? 'Recherche...' : 'Voir le statut' }}</button>
        </div>
        <p class="error" *ngIf="error">{{ error }}</p>
        <div class="history" *ngIf="history.length">
          <p class="muted">Mes codes récents:</p>
          <button type="button" class="chip" *ngFor="let h of history" (click)="code=h.code; phone=h.phone; track()">{{ h.code }}</button>
        </div>
        <div class="result" *ngIf="booking">
          <div class="row"><span>Code</span><strong>{{ booking.tracking_code }}</strong></div>
          <div class="row"><span>Statut</span><strong class="status" [attr.data-status]="booking.status">{{ statusLabel(booking.status) }}</strong></div>
          <div class="row"><span>Prestation</span><strong>{{ booking.offer_title }}</strong></div>
          <div class="row"><span>Prestataire</span><strong>{{ booking.supplier_name }}</strong></div>
          <div class="row"><span>Date</span><strong>{{ booking.booking_date || 'Sans date' }}</strong></div>
          <div class="row"><span>Quantité</span><strong>{{ booking.quantity }}</strong></div>
          <div class="row" *ngIf="booking.supplier_note"><span>Message prestataire</span><strong>{{ booking.supplier_note }}</strong></div>
          <p class="muted" *ngIf="booking.supplier_whatsapp">Contact prestataire: {{ booking.supplier_whatsapp }}</p>
          <div class="gift">
            <strong>Cadeau e-wed : votre e-invitation digitale</strong>
            <p>Personnalisez-la et partagez le lien avec vos invités (inclus avec cette commande).</p>
            <a class="btn" [routerLink]="['/invitation', booking.tracking_code]" [queryParams]="{phone: phone}">Ouvrir mon invitation</a>
          </div>
        </div>
      </section>
    </main>
  `,
  styles: [`
    :host { display:block; }
    .page { min-height:calc(100vh - 62px); background:#fbf8f4; padding:3rem 6vw 4rem; color:#1c1917; font-family:Inter,system-ui,sans-serif; }
    .eyebrow { color:#8a6a3d; text-transform:uppercase; font-size:.72rem; font-weight:750; letter-spacing:.14em; margin:0 0 .5rem; }
    h1 { margin:0 0 .6rem; font-family:Georgia,'Times New Roman',serif; font-size:clamp(2rem,4vw,3rem); }
    .sub { color:#57534e; margin:0; }
    .panel { background:#fff; border:1px solid #e7e0d6; border-radius:20px; padding:1.5rem; margin-top:2rem; max-width:760px; }
    .form { display:grid; grid-template-columns:1fr 1fr auto; gap:1rem; align-items:end; }
    label { display:grid; gap:.35rem; font-weight:700; font-size:.9rem; }
    input { padding:.8rem .9rem; border:1px solid #d6d3d1; border-radius:10px; font:inherit; }
    .primary { padding:.85rem 1.1rem; border:0; border-radius:10px; background:#1f4d3a; color:#fff; font-weight:700; cursor:pointer; }
    .error { color:#b91c1c; margin-top:1rem; }
    .result { margin-top:1.5rem; display:grid; gap:.6rem; }
    .row { display:flex; justify-content:space-between; gap:1rem; padding:.7rem 0; border-bottom:1px solid #f0ece6; }
    .row span { color:#78716c; }
    .status[data-status="confirmed"], .status[data-status="completed"] { color:#166534; }
    .status[data-status="refused"], .status[data-status="cancelled"] { color:#b91c1c; }
    .muted { color:#57534e; margin-top:1rem; }
    .history { margin-top:1rem; display:flex; gap:.5rem; flex-wrap:wrap; align-items:center; }
    .chip { border:1px solid #d6d3d1; background:#fafaf7; border-radius:999px; padding:.35rem .7rem; cursor:pointer; }
    .gift { margin-top:1.2rem; padding:1rem 1.2rem; border:1px solid #e7d8b5; background:linear-gradient(120deg,#fdf8ec,#f5f9f2); border-radius:14px; }
    .gift p { color:#57534e; font-size:.88rem; margin:.4rem 0 .8rem; }
    .gift .btn { display:inline-block; background:#1f4d3a; color:#fff; padding:.7rem 1rem; border-radius:10px; text-decoration:none; font-weight:700; font-size:.9rem; }
    @media (max-width: 760px) { .form { grid-template-columns:1fr; } .row { flex-direction:column; } }
  `]
})
export class OrderTrackingPageComponent implements OnInit {
  code = '';
  phone = '';
  booking: OfferBooking | null = null;
  loading = false;
  error = '';
  history: {code:string; phone:string}[] = [];
  giftMode = false;

  constructor(private api: SmartLifeApiService, private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    this.giftMode = this.route.snapshot.queryParamMap.get('gift') === '1';
    this.history = this.readHistory();
    this.code = this.route.snapshot.queryParamMap.get('code') || this.history[0]?.code || '';
    this.phone = this.route.snapshot.queryParamMap.get('phone') || this.history[0]?.phone || '';
    if (this.code && this.phone) this.track();
  }

  private readHistory(): {code:string; phone:string}[] {
    try { return JSON.parse(localStorage.getItem('ewed_tracking') || '[]'); } catch { return []; }
  }
  private saveHistory(code: string, phone: string): void {
    const next = [{code, phone}, ...this.readHistory().filter(h => h.code !== code)].slice(0, 8);
    localStorage.setItem('ewed_tracking', JSON.stringify(next));
    this.history = next;
  }

  statusLabel(s?: string): string {
    return ({ new: 'Nouvelle', confirmed: 'Confirmée', refused: 'Refusée', completed: 'Terminée', cancelled: 'Annulée' } as any)[s || 'new'] || s || 'Nouvelle';
  }

  track(): void {
    if (!this.code.trim() || !this.phone.trim()) { this.error = 'Code et téléphone requis.'; return; }
    this.loading = true; this.error = ''; this.booking = null;
    this.api.trackOrder(this.code.trim(), this.phone.trim()).subscribe({
      next: (b) => {
        this.booking = b;
        this.loading = false;
        this.saveHistory(this.code.trim(), this.phone.trim());
        if (this.route.snapshot.queryParamMap.get('gift') === '1') {
          this.router.navigate(['/invitation', b.tracking_code], { queryParams: { phone: this.phone.trim(), gift: '1' } });
        }
      },
      error: (e) => { this.loading = false; this.error = e?.error?.detail || 'Commande introuvable.'; }
    });
  }
}
