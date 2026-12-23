import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { SmartLifeApiService, SupplierAccount } from '../../services/smartlife-api.service';

@Component({
  selector: 'app-admin-suppliers-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="shell">
      <aside class="sidebar">
        <div class="brand"><span class="mark">eW</span><span>e-wed</span></div>
        <p class="side-note">Administration</p>
        <nav>
          <a routerLink="/admin/suppliers" class="active">Prestataires</a>
          <a routerLink="/admin/orders">Commandes clients</a>
          <a routerLink="/dashboard">Dashboard</a>
          <a (click)="logout()">Déconnexion</a>
        </nav>
      </aside>
      <main class="main">
        <header class="topbar">
          <div>
            <p class="eyebrow">Admin</p>
            <h1>Gestion des prestataires</h1>
            <p class="sub">Créez les catégories, puis les comptes prestataires. Chaque prestataire se connecte pour gérer ses offres (prix / personne, invités).</p>
          </div>
        </header>

        <p class="notice error" *ngIf="error">{{ error }}</p>
        <p class="notice success" *ngIf="success">{{ success }}</p>

        <section class="panel">
          <h2>Catégories de prestataires</h2>
          <div class="cat-add">
            <input [(ngModel)]="newCategory" placeholder="Nouvelle catégorie (ex: Animation)">
            <button class="primary" (click)="addCategory()" [disabled]="savingCat">{{ savingCat ? 'Ajout...' : 'Ajouter la catégorie' }}</button>
          </div>
          <div class="cat-list">
            <span class="pill" *ngFor="let c of categories">{{ c }}</span>
          </div>
        </section>

        <section class="panel">
          <h2>Créer un compte prestataire</h2>
          <div class="form">
            <label>Nom du responsable<input [(ngModel)]="form.full_name" placeholder="Nom complet"></label>
            <label>Email de connexion<input [(ngModel)]="form.email" type="email" placeholder="prestataire&#64;exemple.com"></label>
            <label>Mot de passe<input [(ngModel)]="form.password" type="text" placeholder="Min. 6 caractères"></label>
            <label>Nom de l'entreprise<input [(ngModel)]="form.company_name" placeholder="Ex: Salon El Hana"></label>
            <label>Catégorie
              <select [(ngModel)]="form.category">
                <option value="" disabled>Choisir...</option>
                <option *ngFor="let c of categories" [value]="c">{{ c }}</option>
              </select>
            </label>
            <label>Ville<input [(ngModel)]="form.city" placeholder="Tunis"></label>
            <label>Téléphone<input [(ngModel)]="form.phone" placeholder="+216 ..."></label>
            <label class="wide">Description<textarea [(ngModel)]="form.description" rows="2" placeholder="Présentation courte"></textarea></label>
          </div>
          <div class="actions">
            <button class="primary" (click)="create()" [disabled]="saving">{{ saving ? 'Création...' : 'Créer le prestataire' }}</button>
          </div>
          <p class="hint" *ngIf="lastCreated">Compte créé : <strong>{{ lastCreated.email }}</strong> / mot de passe : <strong>{{ lastCreated.password }}</strong></p>
        </section>

        <section class="panel">
          <div class="panel-head"><h2>Prestataires existants</h2><span class="count">{{ suppliers.length }}</span></div>
          <p class="empty" *ngIf="!suppliers.length">Aucun prestataire créé.</p>
          <div class="table-wrap" *ngIf="suppliers.length">
            <table>
              <thead><tr><th>Entreprise</th><th>Cat?gorie</th><th>Responsable</th><th>Email</th><th>Ville</th><th>T?l</th><th>Actif</th><th>Actions</th></tr></thead>
              <tbody>
                <tr *ngFor="let s of suppliers">
                  <td><strong>{{ s.supplier.company_name }}</strong></td>
                  <td><span class="pill">{{ s.supplier.category }}</span></td>
                  <td>{{ s.full_name }}</td>
                  <td>{{ s.email }}</td>
                  <td>{{ s.supplier.city || '-' }}</td>
                  <td>{{ s.supplier.phone || '-' }}</td>
                  <td>{{ s.supplier.is_active ? 'Oui' : 'Non' }}</td>
                  <td class="row-actions">
                    <button class="ghost small" type="button" (click)="toggleActive(s)">{{ s.supplier.is_active ? 'D?sactiver' : 'Activer' }}</button>
                    <button class="danger small" type="button" (click)="removeSupplier(s)">Supprimer</button>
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
    .eyebrow { color:#1f4d3a; text-transform:uppercase; font-size:.72rem; font-weight:750; letter-spacing:.12em; margin:0 0 .35rem; }
    h1 { margin:0; font-size:clamp(1.7rem,3vw,2.2rem); letter-spacing:-.03em; } h2 { margin:0 0 .75rem; font-size:1.15rem; }
    .sub { color:#64748b; margin:.35rem 0 0; max-width:760px; }
    .panel { background:#fff; border:1px solid #e8ebf2; border-radius:16px; box-shadow:0 8px 26px rgba(15,23,42,.045); padding:1.25rem; margin-bottom:1rem; }
    .form { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:1rem; margin-top:1rem; }
    label { display:grid; gap:.35rem; font-weight:600; font-size:.9rem; color:#374151; }
    input, select, textarea { padding:.8rem .9rem; border:1px solid #d1d5db; border-radius:10px; font:inherit; background:#fff; }
    .wide { grid-column:1/-1; }
    .actions { margin-top:1rem; }
    .primary, .ghost { padding:.8rem 1.1rem; border-radius:10px; font-weight:700; cursor:pointer; }
    .primary { border:0; background:#1f4d3a; color:#fff; }
    .ghost { border:1px solid #d1d5db; background:#fff; color:#374151; }
    .ghost.small { padding:.4rem .65rem; font-size:.8rem; }
    .danger.small { padding:.4rem .65rem; font-size:.8rem; border:1px solid #fecaca; background:#fff; color:#b91c1c; border-radius:10px; cursor:pointer; font-weight:700; }
    .row-actions { display:flex; gap:.4rem; flex-wrap:wrap; }
    .primary:disabled { opacity:.7; }
    .hint { margin-top:1rem; padding:.8rem 1rem; background:#f3f7f1; color:#1f4d3a; border-radius:10px; font-size:.9rem; }
    .cat-add { display:flex; gap:.75rem; margin-bottom:1rem; flex-wrap:wrap; }
    .cat-add input { flex:1; min-width:220px; }
    .cat-list { display:flex; gap:.5rem; flex-wrap:wrap; }
    .panel-head { display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; }
    .count { background:#e8efe5; color:#1f4d3a; border-radius:999px; padding:.2rem .6rem; font-size:.8rem; font-weight:700; }
    .table-wrap { overflow:auto; }
    table { width:100%; border-collapse:collapse; font-size:.9rem; }
    th, td { text-align:left; padding:.8rem .6rem; border-bottom:1px solid #eef0f4; vertical-align:top; }
    th { color:#64748b; font-size:.78rem; text-transform:uppercase; letter-spacing:.06em; }
    .pill { display:inline-block; background:#eef4ea; color:#1f4d3a; padding:.25rem .65rem; border-radius:999px; font-size:.75rem; font-weight:700; }
    .notice { margin:0 0 1rem; } .error { color:#b91c1c; } .success { color:#166534; } .empty { color:#64748b; }
    @media (max-width: 900px) { .shell { grid-template-columns:1fr; } .form { grid-template-columns:1fr; } }
  `]
})
export class AdminSuppliersPageComponent implements OnInit {
  categories: string[] = [];
  suppliers: SupplierAccount[] = [];
  saving = false; savingCat = false; error = ''; success = '';
  newCategory = '';
  lastCreated: { email: string; password: string } | null = null;
  form: any = { full_name: '', email: '', password: '', company_name: '', category: '', phone: '', city: '', description: '' };

  constructor(private api: SmartLifeApiService, private auth: AuthService, private router: Router) {}

  ngOnInit(): void { this.loadCategories(); this.load(); }

  loadCategories(): void { this.api.getSupplierCategories().subscribe({ next: (c) => this.categories = c }); }
  load(): void { this.api.adminListSuppliers().subscribe({ next: (s) => this.suppliers = s, error: () => this.error = 'Impossible de charger les prestataires.' }); }

  addCategory(): void {
    const name = this.newCategory.trim();
    if (!name) return;
    this.savingCat = true; this.error = ''; this.success = '';
    this.api.adminCreateCategory(name).subscribe({
      next: () => { this.savingCat = false; this.newCategory = ''; this.success = 'Catégorie ajoutée.'; this.loadCategories(); },
      error: (e) => { this.savingCat = false; this.error = e?.error?.detail || 'Ajout impossible.'; }
    });
  }

  create(): void {
    this.error = ''; this.success = '';
    const f = this.form;
    if (!f.full_name || !f.email || !f.password || !f.company_name || !f.category) { this.error = 'Nom, email, mot de passe, entreprise et catégorie sont requis.'; return; }
    this.saving = true;
    this.api.adminCreateSupplier({ ...f }).subscribe({
      next: () => {
        this.saving = false;
        this.success = 'Compte prestataire créé.';
        this.lastCreated = { email: f.email, password: f.password };
        this.form = { full_name: '', email: '', password: '', company_name: '', category: '', phone: '', city: '', description: '' };
        this.load();
      },
      error: (e) => { this.saving = false; this.error = e?.error?.detail || 'Création impossible.'; }
    });
  }

  toggleActive(s: SupplierAccount): void {
    this.api.adminUpdateSupplier(s.supplier.id, { is_active: !s.supplier.is_active }).subscribe({
      next: (r) => { s.supplier.is_active = r.supplier.is_active; this.success = 'Prestataire mis ? jour.'; },
      error: (e) => this.error = e?.error?.detail || 'Mise ? jour impossible.'
    });
  }

  removeSupplier(s: SupplierAccount): void {
    if (!confirm(`Supprimer ${s.supplier.company_name} ?`)) return;
    this.api.adminDeleteSupplier(s.supplier.id).subscribe({
      next: () => { this.suppliers = this.suppliers.filter(x => x.supplier.id !== s.supplier.id); this.success = 'Prestataire supprim?.'; },
      error: (e) => this.error = e?.error?.detail || 'Suppression impossible.'
    });
  }

  logout(): void { this.auth.logout(); this.router.navigate(['/login']); }
}


