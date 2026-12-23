import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { OfferBooking, SmartLifeApiService } from '../../services/smartlife-api.service';

@Component({
  selector: 'app-admin-orders-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="shell">
      <aside class="sidebar">
        <div class="brand"><span class="mark">eW</span><span>e-wed</span></div>
        <p class="side-note">Administration</p>
        <nav>
          <a routerLink="/admin/suppliers">Prestataires</a>
          <a routerLink="/admin/orders" class="active">Commandes clients</a>
          <a routerLink="/dashboard">Dashboard</a>
          <a (click)="logout()">Déconnexion</a>
        </nav>
      </aside>
      <main class="main">
        <header class="topbar">
          <div>
            <p class="eyebrow">Admin</p>
            <h1>Commandes clients</h1>
            <p class="sub">Toutes les demandes envoyées par les clients à tous les prestataires.</p>
          </div>
          <button class="ghost small" type="button" (click)="load()">Rafraîchir</button>
        </header>

        <p class="notice error" *ngIf="error">{{ error }}</p>

        <section class="panel">
          <div class="panel-head">
            <h2>Commandes reçues</h2>
            <span class="count">{{ orders.length }}</span>
          </div>
          <div class="filter">
            <input [(ngModel)]="query" placeholder="Rechercher client, t?l?phone, prestation, code...">
            <select [(ngModel)]="statusFilter">
              <option value="">Tous les statuts</option>
              <option value="new">Nouveau</option>
              <option value="confirmed">Confirm?</option>
              <option value="refused">Refus?</option>
              <option value="completed">Termin?</option>
              <option value="cancelled">Annul?</option>
            </select>
            <button class="ghost small" type="button" (click)="exportCsv()">Exporter CSV</button>
          </div>
          <p class="empty" *ngIf="!orders.length">Aucune commande reçue.</p>
          <p class="empty" *ngIf="orders.length && !filtered.length">Aucune commande ne correspond à cette recherche.</p>
          <div class="table-wrap" *ngIf="filtered.length">
            <table>
              <thead><tr><th>Code</th><th>Client</th><th>T?l?phone</th><th>Prestation</th><th>Prestataire</th><th>Date</th><th>Qt?</th><th>Statut</th></tr></thead>
              <tbody>
                <tr *ngFor="let o of filtered">
                  <td><strong>{{ o.tracking_code || '-' }}</strong></td>
                  <td>{{ o.customer_name || '-' }}</td>
                  <td>{{ o.customer_phone || '-' }}</td>
                  <td>{{ o.offer_title || '-' }}</td>
                  <td>{{ o.supplier_name || '-' }} <span class="pill" *ngIf="o.supplier_category">{{ o.supplier_category }}</span></td>
                  <td>{{ o.booking_date || 'Sans date' }}</td>
                  <td>{{ o.quantity }}</td>
                  <td>
                    <select [ngModel]="o.status || 'new'" (ngModelChange)="setStatus(o, $event)">
                      <option value="new">Nouveau</option>
                      <option value="confirmed">Confirm?</option>
                      <option value="refused">Refus?</option>
                      <option value="completed">Termin?</option>
                      <option value="cancelled">Annul?</option>
                    </select>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  `,
  styles: [`
    :host { display:block; }
    .shell { min-height:100vh; display:grid; grid-template-columns:240px 1fr; background:#f5f7fb; }
    .sidebar { background:#111827; color:#fff; padding:2rem 1rem; }
    .brand { font-size:1.2rem; font-weight:800; margin:0 .7rem .4rem; display:flex; align-items:center; gap:.6rem; }
    .mark { width:34px; height:34px; border-radius:10px; background:#1f4d3a; color:#f6f1e8; display:grid; place-items:center; font-size:.8rem; font-weight:800; }
    .side-note { color:#9ca3af; margin:0 .7rem 1.5rem; font-size:.85rem; }
    nav { display:grid; gap:.4rem; }
    nav a { color:#cbd5e1; text-decoration:none; padding:.8rem 1rem; border-radius:10px; cursor:pointer; display:block; }
    nav a.active, nav a:hover { background:rgba(255,255,255,.1); color:#fff; }
    .main { padding:clamp(1rem,4vw,2.5rem); }
    .topbar { display:flex; justify-content:space-between; align-items:flex-start; gap:1rem; margin-bottom:1.25rem; }
    .eyebrow { color:#1f4d3a; text-transform:uppercase; font-size:.72rem; font-weight:750; letter-spacing:.12em; margin:0 0 .35rem; }
    h1 { margin:0; font-size:clamp(1.7rem,3vw,2.2rem); letter-spacing:-.03em; } h2 { margin:0; font-size:1.15rem; }
    .sub { color:#64748b; margin:.35rem 0 0; max-width:760px; }
    .panel { background:#fff; border:1px solid #e8ebf2; border-radius:16px; box-shadow:0 8px 26px rgba(15,23,42,.045); padding:1.25rem; }
    .panel-head { display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; }
    .count { background:#e8efe5; color:#1f4d3a; border-radius:999px; padding:.2rem .6rem; font-size:.8rem; font-weight:700; }
    .filter { margin-bottom:1rem; }
    .filter { display:flex; gap:.75rem; flex-wrap:wrap; align-items:center; }
    .filter input, .filter select { padding:.7rem .9rem; border:1px solid #d1d5db; border-radius:10px; font:inherit; background:#fff; }
    .filter input { width:100%; max-width:460px; }
    .ghost { border:1px solid #d1d5db; background:#fff; color:#374151; padding:.55rem .85rem; border-radius:10px; font-weight:700; cursor:pointer; white-space:nowrap; }
    .ghost.small { font-size:.8rem; }
    .table-wrap { overflow:auto; }
    table { width:100%; border-collapse:collapse; font-size:.9rem; }
    th, td { text-align:left; padding:.8rem .6rem; border-bottom:1px solid #eef0f4; vertical-align:top; }
    th { color:#64748b; font-size:.78rem; text-transform:uppercase; letter-spacing:.06em; }
    .pill { display:inline-block; background:#eef4ea; color:#1f4d3a; padding:.25rem .65rem; border-radius:999px; font-size:.75rem; font-weight:700; }
    .notice { margin:0 0 1rem; } .error { color:#b91c1c; } .empty { color:#64748b; }
    @media (max-width: 900px) { .shell { grid-template-columns:1fr; } .topbar { flex-direction:column; } }
  `]
})
export class AdminOrdersPageComponent implements OnInit {
  orders: OfferBooking[] = [];
  query = '';
  statusFilter = '';
  error = '';

  constructor(private api: SmartLifeApiService, private auth: AuthService, private router: Router) {}

  ngOnInit(): void { this.load(); }

  get filtered(): OfferBooking[] {
    const q = this.query.trim().toLowerCase();
    return this.orders.filter(o => {
      const matchQ = !q || [o.customer_name, o.customer_phone, o.offer_title, o.supplier_name, o.booking_date, o.tracking_code, o.status].some(v => (v || '').toLowerCase().includes(q));
      const matchS = !this.statusFilter || (o.status || 'new') === this.statusFilter;
      return matchQ && matchS;
    });
  }

  load(): void {
    this.error = '';
    this.api.adminOrders().subscribe({
      next: (o) => this.orders = o,
      error: () => this.error = 'Impossible de charger les commandes.'
    });
  }

  setStatus(o: OfferBooking, status: string): void {
    this.api.adminUpdateOrderStatus(o.id, { status }).subscribe({
      next: (updated) => { o.status = updated.status; },
      error: () => this.error = 'Mise ? jour du statut impossible.'
    });
  }

  exportCsv(): void {
    this.api.adminExportOrders().subscribe({
      next: (blob) => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = 'commandes.csv'; a.click(); URL.revokeObjectURL(a.href);
      },
      error: () => this.error = 'Export impossible.'
    });
  }

  logout(): void { this.auth.logout(); this.router.navigate(['/login']); }
}
