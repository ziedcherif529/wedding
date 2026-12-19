import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { SmartLifeApiService, SupplierOffer, SupplierPublic } from '../../services/smartlife-api.service';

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
            <p class="sub" *ngIf="profile">{{ profile.category }} <span *ngIf="profile.city">· {{ profile.city }}</span></p>
          </div>
        </header>

        <p class="notice" *ngIf="loading">Chargement...</p>
        <p class="notice error" *ngIf="error">{{ error }}</p>
        <p class="notice success" *ngIf="success">{{ success }}</p>

        <section class="panel" *ngIf="profile">
          <h2>Nouvelle offre / modifier une offre</h2>
          <p class="sub">Indiquez un prix par personne et le nombre d'invités accepté. Les clients verront vos offres dans le menu des catégories.</p>
          <div class="form">
            <label>Titre de l'offre<input [(ngModel)]="form.title" placeholder="Ex: Menu mariage premium"></label>
            <label>Prix par personne (TND)<input type="number" min="0" step="0.5" [(ngModel)]="form.price_per_person"></label>
            <label>Min invités<input type="number" min="1" [(ngModel)]="form.min_guests"></label>
            <label>Max invités (optionnel)<input type="number" min="1" [(ngModel)]="form.max_guests" placeholder="Laisser vide si illimité"></label>
            <label class="wide">Description<textarea [(ngModel)]="form.description" rows="3" placeholder="Détails de l'offre"></textarea></label>
            <label class="check"><input type="checkbox" [(ngModel)]="form.is_active"> Offre active</label>
          </div>
          <div class="actions">
            <button class="primary" (click)="saveOffer()" [disabled]="saving">{{ saving ? 'Enregistrement...' : (editingId ? 'Mettre à jour' : 'Ajouter l\'offre') }}</button>
            <button class="ghost" *ngIf="editingId" (click)="resetForm()">Annuler</button>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head"><h2>Mes offres</h2><span class="count">{{ offers.length }}</span></div>
          <p class="empty" *ngIf="!offers.length">Aucune offre pour le moment.</p>
          <div class="offers">
            <article class="offer" *ngFor="let o of offers">
              <div class="offer-top">
                <div>
                  <h3>{{ o.title }}</h3>
                  <p class="muted">{{ o.price_per_person | number:'1.0-2' }} TND / personne · min {{ o.min_guests }}<span *ngIf="o.max_guests"> · max {{ o.max_guests }}</span></p>
                </div>
                <span class="status" [class.off]="!o.is_active">{{ o.is_active ? 'Active' : 'Inactive' }}</span>
              </div>
              <p class="desc" *ngIf="o.description">{{ o.description }}</p>
              <div class="row-actions">
                <button class="ghost" (click)="edit(o)">Modifier</button>
                <button class="danger" (click)="remove(o)">Supprimer</button>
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
    input, textarea { padding:.8rem .9rem; border:1px solid #d1d5db; border-radius:10px; font:inherit; }
    .wide { grid-column:1/-1; } .check { display:flex; align-items:center; gap:.6rem; }
    .actions { display:flex; gap:.75rem; margin-top:1rem; }
    .primary, .ghost, .danger { padding:.75rem 1rem; border-radius:10px; border:0; font-weight:700; cursor:pointer; }
    .primary { background:#7c3aed; color:#fff; } .ghost { background:#f3f4f6; color:#111827; } .danger { background:#fee2e2; color:#b91c1c; }
    .panel-head { display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; }
    .count { background:#ede9fe; color:#6d28d9; border-radius:999px; padding:.2rem .6rem; font-size:.8rem; font-weight:700; }
    .offers { display:grid; gap:1rem; }
    .offer { border:1px solid #eceef5; border-radius:14px; padding:1rem; }
    .offer-top { display:flex; justify-content:space-between; gap:1rem; align-items:flex-start; }
    .muted { color:#64748b; margin:.25rem 0 0; font-size:.88rem; } .desc { color:#4b5563; margin:.6rem 0 0; white-space:pre-line; }
    .status { background:#dcfce7; color:#166534; padding:.25rem .6rem; border-radius:999px; font-size:.75rem; font-weight:700; }
    .status.off { background:#f3f4f6; color:#6b7280; }
    .row-actions { display:flex; gap:.6rem; margin-top:.9rem; }
    .notice { color:#475569; } .error { color:#b91c1c; } .success { color:#166534; } .empty { color:#64748b; }
    @media (max-width: 800px) { .shell { grid-template-columns:1fr; } .form { grid-template-columns:1fr; } }
  `]
})
export class SupplierDashboardPageComponent implements OnInit {
  profile: SupplierPublic | null = null;
  offers: SupplierOffer[] = [];
  loading = true; saving = false; error = ''; success = '';
  editingId: string | null = null;
  form: any = { title: '', description: '', price_per_person: 0, min_guests: 1, max_guests: null, is_active: true };

  constructor(private api: SmartLifeApiService, private auth: AuthService, private router: Router) {}

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.api.supplierMe().subscribe({
      next: (p) => { this.profile = p; this.offers = p.offers || []; this.loading = false; },
      error: () => { this.error = 'Impossible de charger votre profil Prestataire.'; this.loading = false; }
    });
  }

  saveOffer(): void {
    this.error = ''; this.success = '';
    if (!this.form.title || this.form.price_per_person == null) { this.error = 'Titre et prix par personne sont requis.'; return; }
    const payload = {
      title: this.form.title,
      description: this.form.description || null,
      price_per_person: Number(this.form.price_per_person),
      min_guests: Number(this.form.min_guests || 1),
      max_guests: this.form.max_guests ? Number(this.form.max_guests) : null,
      is_active: !!this.form.is_active,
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
    this.form = { title: o.title, description: o.description || '', price_per_person: o.price_per_person, min_guests: o.min_guests, max_guests: o.max_guests, is_active: o.is_active };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  remove(o: SupplierOffer): void {
    if (!confirm(`Supprimer l'offre "${o.title}" ?`)) return;
    this.api.supplierDeleteOffer(o.id).subscribe({ next: () => { this.success = 'Offre supprimée.'; this.load(); }, error: () => this.error = 'Suppression impossible.' });
  }

  resetForm(): void {
    this.editingId = null;
    this.form = { title: '', description: '', price_per_person: 0, min_guests: 1, max_guests: null, is_active: true };
  }

  logout(): void { this.auth.logout(); this.router.navigate(['/login']); }
}



