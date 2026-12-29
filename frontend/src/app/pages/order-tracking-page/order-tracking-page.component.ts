import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { InvitationPromoComponent } from '../../components/invitation-promo/invitation-promo.component';
import { PublicNavComponent } from '../../components/public-nav/public-nav.component';
import { OfferBooking, SmartLifeApiService } from '../../services/smartlife-api.service';

@Component({
  selector: 'app-order-tracking-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PublicNavComponent, InvitationPromoComponent],
  template: `
    <app-public-nav></app-public-nav>
    <main class="page">
      <section class="hero">
        <p class="eyebrow">Suivi</p>
        <h1>Suivre ma commande</h1>
        <p class="sub">Entrez votre code de suivi et le numero de telephone utilise lors de la commande.</p>
      </section>
      <section class="panel">
        <div class="form">
          <label>Code de suivi<input [(ngModel)]="code" placeholder="EW-XXXXXXXX"></label>
          <label>Telephone<input [(ngModel)]="phone" placeholder="Votre numero"></label>
          <button class="primary" type="button" (click)="track()" [disabled]="loading">{{ loading ? 'Recherche...' : 'Voir le statut' }}</button>
        </div>
        <p class="error" *ngIf="error">{{ error }}</p>
        <div class="history" *ngIf="history.length">
          <p class="muted">Mes codes recents:</p>
          <button type="button" class="chip" *ngFor="let h of history" (click)="code=h.code; phone=h.phone; track()">{{ h.code }}</button>
        </div>
        <div class="result" *ngIf="booking">
          <div class="row"><span>Code</span><strong>{{ booking.tracking_code }}</strong></div>
          <div class="row"><span>Statut</span><strong class="status" [attr.data-status]="booking.status">{{ statusLabel(booking.status) }}</strong></div>
          <div class="row"><span>Prestation</span><strong>{{ booking.offer_title }}</strong></div>
          <div class="row"><span>Prestataire</span><strong>{{ booking.supplier_name }}</strong></div>
          <div class="row"><span>Date</span><strong>{{ booking.booking_date || 'Sans date' }}</strong></div>
          <div class="row"><span>Quantite</span><strong>{{ booking.quantity }}</strong></div>
          <div class="row" *ngIf="booking.supplier_note"><span>Message prestataire</span><strong>{{ booking.supplier_note }}</strong></div>
          <p class="muted" *ngIf="booking.supplier_whatsapp">Contact prestataire: {{ booking.supplier_whatsapp }}</p>
          <app-invitation-promo [total]="0" [confirmed]="false"></app-invitation-promo>
        </div>
      </section>
    </main>
  `,
  styles: [`
    :host { display:block; }
    .page { min-height:calc(100vh - 62px); background:var(--cream); padding:3rem 6vw 4rem; color:var(--ink); font-family:var(--font-sans); }
    .eyebrow { color:var(--gold); text-transform:uppercase; font-size:.72rem; font-weight:800; letter-spacing:.14em; margin:0 0 .5rem; }
    h1 { margin:0 0 .6rem; font-family:var(--font-serif); font-size:clamp(2rem,4vw,3rem); }
    .sub { color:var(--muted); margin:0; }
    .panel { background:#fff; border:1px solid var(--line); border-radius:22px; padding:1.5rem; margin-top:2rem; max-width:760px; box-shadow:0 12px 34px rgba(28,25,23,.045); }
    .form { display:grid; grid-template-columns:1fr 1fr auto; gap:1rem; align-items:end; }
    label { display:grid; gap:.35rem; font-weight:700; font-size:.9rem; }
    input { padding:.8rem .9rem; border:1px solid #d8d3ca; border-radius:10px; font:inherit; }
    input:focus { outline:none; border-color:var(--forest); box-shadow:0 0 0 3px rgba(31,77,58,.10); }
    .primary { padding:.85rem 1.2rem; border:0; border-radius:10px; background:linear-gradient(135deg,#2f6a52,#1f4d3a); color:#fff; font-weight:700; cursor:pointer; box-shadow:0 8px 20px rgba(31,77,58,.18); transition:transform .15s, box-shadow .15s; }
    .primary:hover:not(:disabled) { transform:translateY(-1px); box-shadow:0 12px 26px rgba(31,77,58,.24); }
    .error { color:#b91c1c; margin-top:1rem; }
    .result { margin-top:1.5rem; display:grid; gap:.6rem; }
    .row { display:flex; justify-content:space-between; gap:1rem; padding:.7rem 0; border-bottom:1px solid #f0ece6; }
    .row span { color:#78716c; }
    .status[data-status="confirmed"], .status[data-status="completed"] { color:#166534; }
    .status[data-status="refused"], .status[data-status="cancelled"] { color:#b91c1c; }
    .muted { color:#57534e; margin-top:1rem; }
    .history { margin-top:1rem; display:flex; gap:.5rem; flex-wrap:wrap; align-items:center; }
    .chip { border:1px solid #d6d3d1; background:#fafaf7; border-radius:999px; padding:.35rem .7rem; cursor:pointer; }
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

  constructor(private api: SmartLifeApiService, private route: ActivatedRoute) {}

  ngOnInit(): void {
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
    return ({ new: 'Nouvelle', confirmed: 'Confirmee', refused: 'Refusee', completed: 'Terminee', cancelled: 'Annulee' } as any)[s || 'new'] || s || 'Nouvelle';
  }

  track(): void {
    if (!this.code.trim() || !this.phone.trim()) { this.error = 'Code et telephone requis.'; return; }
    this.loading = true; this.error = ''; this.booking = null;
    this.api.trackOrder(this.code.trim(), this.phone.trim()).subscribe({
      next: (b) => {
        this.booking = b;
        this.loading = false;
        this.saveHistory(this.code.trim(), this.phone.trim());
      },
      error: (e) => { this.loading = false; this.error = e?.error?.detail || 'Commande introuvable.'; }
    });
  }
}
