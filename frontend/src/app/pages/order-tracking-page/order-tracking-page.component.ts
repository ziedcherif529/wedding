import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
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
        <p class="eyebrow">Suivi en temps réel</p>
        <h1>Suivre ma commande</h1>
        <p class="sub">Entrez votre code de suivi et le numéro de téléphone utilisé lors de la commande.</p>
      </section>
      <section class="panel">
        <div class="form">
          <label>Code de suivi<input [(ngModel)]="code" placeholder="EW-XXXXXXXX" (keydown.enter)="track()" /></label>
          <label>Téléphone<input type="tel" inputmode="tel" [(ngModel)]="phone" placeholder="Votre numéro" (keydown.enter)="track()" /></label>
          <button class="primary" type="button" (click)="track()" [disabled]="loading">{{ loading ? 'Recherche…' : 'Voir le statut' }}</button>
        </div>
        <p class="error" *ngIf="error">{{ error }}</p>
        <div class="history" *ngIf="history.length">
          <p class="muted">Mes codes récents :</p>
          <button type="button" class="chip" *ngFor="let h of history" [class.active]="code===h.code && phone===h.phone" (click)="selectHistory(h)">{{ h.code }}</button>
        </div>
        <div class="result" *ngIf="booking">
          <div class="row"><span>Code</span><strong>{{ booking.tracking_code }}</strong></div>
          <div class="row"><span>Statut</span><strong class="status" [attr.data-status]="booking.status">{{ statusLabel(booking.status) }}</strong></div>
          <div class="row"><span>Prestation</span><strong>{{ booking.offer_title }}</strong></div>
          <div class="row"><span>Prestataire</span><strong>{{ booking.supplier_name }}</strong></div>
          <div class="row"><span>Date</span><strong>{{ booking.booking_date || 'Sans date' }}</strong></div>
          <div class="row"><span>Quantité</span><strong>{{ booking.quantity }}</strong></div>
          <div class="row note-row" *ngIf="booking.supplier_note"><span>Message du prestataire</span><strong>{{ booking.supplier_note }}</strong></div>
          <p class="contact" *ngIf="booking.supplier_whatsapp">Contact prestataire : <strong>{{ booking.supplier_whatsapp }}</strong></p>
        </div>
        <div class="next-steps">
          <p><strong>Envie d'ajouter une prestation ?</strong> Composez le reste de votre mariage ou retrouvez vos demandes en cours.</p>
          <div class="next-actions">
            <a routerLink="/suppliers" class="ghost-link">Explorer les prestataires</a>
            <a routerLink="/commande" class="ghost-link">Ma commande</a>
          </div>
        </div>
      </section>
    </main>
  `,
  styles: [`:host{display:block}.page{min-height:calc(100vh - 62px);background:var(--cream);padding:3rem 6vw 4.5rem;color:var(--ink);font-family:var(--font-sans)}.hero{max-width:760px;margin:0 auto;text-align:center}.eyebrow{color:var(--gold);text-transform:uppercase;font-size:.72rem;font-weight:800;letter-spacing:.15em;margin:0 0 .55rem}h1{margin:0 0 .65rem;font-family:var(--font-serif);font-weight:600;font-size:clamp(2.3rem,4.2vw,3.5rem);line-height:1.08;letter-spacing:-.02em}.sub{color:var(--muted);margin:0;line-height:1.7}.panel{background:#fff;border:1px solid var(--line);border-radius:26px;padding:1.9rem;margin:2rem auto 0;max-width:820px;box-shadow:0 18px 48px rgba(28,25,23,.05)}.form{display:grid;grid-template-columns:1fr 1fr auto;gap:1rem;align-items:end}label{display:grid;gap:.35rem;font-weight:700;font-size:.86rem;color:#374151}input{padding:.8rem .9rem;border:1px solid #d8d3ca;border-radius:12px;font:inherit;background:#fcfaf7;transition:border-color .18s,box-shadow .18s,background .18s}input:focus{outline:none;border-color:var(--forest);background:#fff;box-shadow:0 0 0 3px rgba(31,77,58,.10)}.primary{padding:.88rem 1.35rem;border:0;border-radius:999px;background:linear-gradient(135deg,#2f6a52,#173b2c);color:#fff;font:inherit;font-weight:700;font-size:.9rem;cursor:pointer;box-shadow:0 10px 24px rgba(31,77,58,.2);transition:transform .18s,box-shadow .18s;white-space:nowrap}.primary:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 14px 28px rgba(31,77,58,.26)}.primary:disabled{opacity:.7;cursor:wait}.error{color:#b91c1c;background:#fef2f2;border:1px solid #fecaca;padding:.8rem 1.05rem;border-radius:14px;margin:1.1rem 0 0;font-size:.88rem}.result{margin-top:1.6rem;padding:1.3rem 1.5rem;background:#fcfaf7;border:1px solid var(--line);border-radius:20px;display:grid;gap:.2rem}.row{display:flex;justify-content:space-between;align-items:center;gap:1rem;padding:.75rem 0;border-bottom:1px solid #efe9df}.row:last-of-type{border-bottom:0}.row span{color:#78716c;font-size:.9rem}.row strong{font-size:.94rem;text-align:right}.status{display:inline-block;padding:.28rem .75rem;border-radius:999px;font-size:.8rem !important;font-weight:700;background:#f3f4f6;color:#374151}.status[data-status="confirmed"],.status[data-status="completed"]{background:#dcfce7;color:#166534}.status[data-status="refused"],.status[data-status="cancelled"]{background:#fee2e2;color:#b91c1c}.note-row{flex-direction:column;align-items:flex-start;gap:.3rem}.note-row strong{text-align:left;font-weight:500;line-height:1.6;color:#44403c}.contact{margin:.6rem 0 0;padding-top:.85rem;border-top:1px solid #efe9df;color:#57534e;font-size:.88rem}.history{margin-top:1.2rem;display:flex;gap:.5rem;flex-wrap:wrap;align-items:center}.muted{color:#57534e;margin:0 .3rem 0 0;font-size:.86rem}.chip{border:1px solid #d6d3d1;background:#fafaf7;border-radius:999px;padding:.38rem .8rem;cursor:pointer;font:inherit;font-size:.8rem;font-weight:600;color:var(--forest);transition:background .18s,border-color .18s}.chip:hover{border-color:var(--forest)}.chip.active{background:var(--forest-tint);border-color:var(--forest)}.next-steps{margin-top:1.6rem;padding-top:1.4rem;border-top:1px dashed var(--line);display:flex;justify-content:space-between;align-items:center;gap:1.2rem;flex-wrap:wrap}.next-steps p{margin:0;color:var(--muted);font-size:.88rem;max-width:440px;line-height:1.6}.next-steps p strong{color:var(--ink);display:block}.next-actions{display:flex;gap:.6rem;flex-wrap:wrap}.ghost-link{border:1px solid var(--line);background:#fff;color:var(--forest);border-radius:999px;padding:.6rem 1rem;font-size:.82rem;font-weight:700;text-decoration:none;transition:background .18s,border-color .18s}.ghost-link:hover{background:var(--forest-tint);border-color:#c5d5bd}@media (max-width:760px){.panel{padding:1.25rem}.form{grid-template-columns:1fr}.row{flex-direction:row}.row strong{max-width:62%}.next-steps{flex-direction:column;align-items:flex-start}}`]
})
export class OrderTrackingPageComponent implements OnInit, OnDestroy {
  code = '';
  phone = '';
  booking: OfferBooking | null = null;
  loading = false;
  error = '';
  history: {code:string; phone:string}[] = [];
  private readonly destroy$ = new Subject<void>();
  private lastQueryKey = '';
  private trackSeq = 0;

  constructor(private api: SmartLifeApiService, private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    this.history = this.readHistory();
    this.route.queryParamMap.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      const qCode = params.get('code') || '';
      const qPhone = params.get('phone') || '';
      const key = `${qCode}|${qPhone}`;
      if (key === this.lastQueryKey) return;
      this.lastQueryKey = key;
      this.code = qCode || this.history[0]?.code || '';
      this.phone = qPhone || this.history[0]?.phone || '';
      this.booking = null;
      this.error = '';
      if (this.code && this.phone) this.track(false);
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  selectHistory(h: { code: string; phone: string }): void {
    this.code = h.code;
    this.phone = h.phone;
    this.syncUrl();
    this.track(false);
  }

  private syncUrl(): void {
    const c = this.code.trim();
    const p = this.phone.trim();
    this.lastQueryKey = `${c}|${p}`;
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { code: c || null, phone: p || null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  private readHistory(): {code:string; phone:string}[] {
    try {
      const parsed = JSON.parse(localStorage.getItem('ewed_tracking') || '[]');
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((h) => h && typeof h.code === 'string' && h.code && typeof h.phone === 'string' && h.phone).slice(0, 8);
    } catch {
      return [];
    }
  }

  private saveHistory(code: string, phone: string): void {
    const next = [{code, phone}, ...this.readHistory().filter(h => h.code !== code)].slice(0, 8);
    try { localStorage.setItem('ewed_tracking', JSON.stringify(next)); } catch {}
    this.history = next;
  }

  statusLabel(s?: string): string {
    return ({ new: 'Nouvelle', confirmed: 'Confirmée', refused: 'Refusée', completed: 'Terminée', cancelled: 'Annulée' } as Record<string, string>)[s || 'new'] || s || 'Nouvelle';
  }

  track(fromUser = true): void {
    const c = this.code.trim().toUpperCase();
    const p = this.phone.trim();
    if (!c || !p) { this.error = 'Code de suivi et numéro de téléphone requis.'; return; }
    if (fromUser) this.syncUrl();
    const seq = ++this.trackSeq;
    this.loading = true; this.error = ''; this.booking = null;
    this.api.trackOrder(c, p).subscribe({
      next: (b) => {
        if (seq !== this.trackSeq) return;
        this.booking = b;
        this.loading = false;
        this.saveHistory(c, p);
      },
      error: (e) => {
        if (seq !== this.trackSeq) return;
        this.loading = false;
        this.error = e?.error?.detail || 'Commande introuvable.';
      }
    });
  }
}
