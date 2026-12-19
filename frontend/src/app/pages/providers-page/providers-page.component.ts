import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ProviderListingPublic, ProviderProfilePublic, SmartLifeApiService } from '../../services/smartlife-api.service';

@Component({
  selector: 'app-providers-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
  <div class="page">
    <header class="top">
      <div><p class="eyebrow">Annuaire mariage</p><h1>Prestataires & services</h1><p class="sub">Traiteurs, salles, photographie, musique, haute couture et locations.</p></div>
      <div class="actions"><a class="btn soft" routerLink="/provider-space">Espace prestataire</a><a class="btn" routerLink="/login">Connexion</a></div>
    </header>
    <section class="filters panel">
      <input [(ngModel)]="search" placeholder="Rechercher (nom, service)" />
      <input [(ngModel)]="city" placeholder="Ville" />
      <select [(ngModel)]="category"><option value="">Toutes catégories</option><option *ngFor="let c of categories" [value]="c">{{label(c)}}</option></select>
      <button class="btn" (click)="load()">Filtrer</button>
    </section>
    <p class="notice error" *ngIf="error">{{error}}</p>
    <p class="notice" *ngIf="loading">Chargement...</p>
    <div class="grid">
      <article class="card panel" *ngFor="let p of providers">
        <div class="card-head"><div><span class="tag">{{label(p.category)}}</span><h3>{{p.business_name}}</h3><p class="muted">{{p.city || 'Tunisie'}} <span *ngIf="p.service_area">· {{p.service_area}}</span></p></div><strong *ngIf="p.price_from">dès {{p.price_from}} TND</strong></div>
        <p class="desc">{{p.description || 'Aucune description.'}}</p>
        <div class="meta">
          <span *ngIf="p.phone">Tel {{p.phone}}</span>
          <span *ngIf="p.email">{{p.email}}</span>
          <a *ngIf="p.website" [href]="p.website" target="_blank">Site web</a>
          <a *ngIf="p.instagram" [href]="'https://instagram.com/' + p.instagram.replace('@','')" target="_blank">Instagram</a>
        </div>
        <div class="items" *ngIf="listingsFor(p.id).length">
          <h4>Offres</h4>
          <div class="item" *ngFor="let it of listingsFor(p.id)"><span>{{it.name}}</span><b *ngIf="it.price">{{it.price}} {{it.price_unit}}</b></div>
        </div>
      </article>
    </div>
    <p class="empty" *ngIf="!loading && !providers.length">Aucun prestataire trouvé.</p>
  </div>`,
  styles: [`
  :host{display:block}.page{min-height:100vh;background:#f5f7fb;padding:24px;max-width:1200px;margin:0 auto;font-family:Inter,system-ui,sans-serif}
  .top{display:flex;justify-content:space-between;gap:16px;align-items:flex-start;margin-bottom:18px;flex-wrap:wrap}
  .eyebrow{color:#7c3aed;text-transform:uppercase;font-size:.72rem;font-weight:700;letter-spacing:.12em;margin:0 0 6px}
  h1{margin:0;font-size:2rem;color:#111827}.sub{color:#6b7280;margin:6px 0 0}
  .actions{display:flex;gap:10px}.btn{background:#7c3aed;color:#fff;border:0;border-radius:10px;padding:10px 16px;font-weight:700;cursor:pointer;text-decoration:none;display:inline-block}
  .btn.soft{background:#ede9fe;color:#6d28d9}
  .panel{background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:18px;box-shadow:0 6px 18px rgba(17,24,39,.04)}
  .filters{display:grid;grid-template-columns:2fr 1fr 1fr auto;gap:10px;margin-bottom:18px}
  input,select{padding:10px 12px;border:1px solid #d1d5db;border-radius:10px;font:inherit}
  .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
  .card-head{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}
  .tag{display:inline-block;background:#f3e8ff;color:#7c3aed;font-size:.72rem;font-weight:700;padding:4px 10px;border-radius:999px;margin-bottom:6px}
  h3{margin:0;color:#111827}.muted{color:#6b7280;margin:4px 0 0;font-size:.9rem}.desc{color:#374151;margin:10px 0}
  .meta{display:flex;flex-wrap:wrap;gap:10px 16px;font-size:.88rem;color:#4b5563}.meta a{color:#7c3aed;text-decoration:none}
  .items{margin-top:12px;border-top:1px solid #f1f5f9;padding-top:10px}.items h4{margin:0 0 8px;font-size:.85rem;color:#6b7280}
  .item{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px dashed #f1f5f9;font-size:.92rem}.item:last-child{border-bottom:0}
  .notice{padding:10px 0;color:#6b7280}.notice.error{color:#b91c1c}.empty{color:#6b7280;padding:30px 0;text-align:center}
  @media(max-width:900px){.filters{grid-template-columns:1fr}.grid{grid-template-columns:1fr}}
  `]
})
export class ProvidersPageComponent implements OnInit {
  providers: ProviderProfilePublic[] = [];
  listings: ProviderListingPublic[] = [];
  categories: string[] = [];
  search = ''; city = ''; category = '';
  loading = false; error = '';
  labels: Record<string,string> = {CATERING:'Traiteur',DECORATION:'Décoration',PHOTOGRAPHY:'Photographie',VIDEOGRAPHY:'Vidéographie',MUSIC:'Musique / DJ',VENUE:'Salle / Espace',HAUTE_COUTURE:'Haute couture',DRESS_RENTAL:'Location robes',WAITER:'Serveurs / personnel',BEAUTY:'Beauté / maquillage',RENTAL:'Location matériel',OTHER:'Autre'};

  constructor(private api: SmartLifeApiService) {}
  ngOnInit() { this.api.getMarketplaceCategories().subscribe({ next: c => this.categories = c }); this.load(); }
  load() {
    this.loading = true; this.error = '';
    this.api.getMarketplaceProviders({ category: this.category || undefined, city: this.city || undefined, search: this.search || undefined }).subscribe({
      next: p => { this.providers = p; this.loading = false; },
      error: () => { this.error = 'Impossible de charger les prestataires.'; this.loading = false; }
    });
    this.api.getMarketplaceListings({ category: this.category || undefined, city: this.city || undefined, search: this.search || undefined }).subscribe({ next: l => this.listings = l });
  }
  listingsFor(profileId: string) { return this.listings.filter(l => l.profile_id === profileId); }
  label(c: string) { return this.labels[c] || c; }
}
