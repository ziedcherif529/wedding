import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { PublicNavComponent } from '../../components/public-nav/public-nav.component';
import { CartService } from '../../services/cart.service';
import { RecommendationResponse, SmartLifeApiService, SupplierOffer, SupplierPublic, SupplierRecommendation } from '../../services/smartlife-api.service';

@Component({
  selector: 'app-suppliers-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PublicNavComponent],
  template: `
    <div class="page">
      <app-public-nav></app-public-nav>

      <section class="hero">
        <p class="eyebrow">Catalogue e-wed</p>
        <h1>Trouvez les bonnes offres pour votre mariage</h1>
        <p class="sub">Choisissez une categorie, comparez les offres par personne, et trouvez ce qui correspond a votre budget.</p>
        <p class="cart-msg" *ngIf="cartMessage">{{ cartMessage }}</p>
      </section>

      <section class="panel">
        <div class="panel-head">
          <div><p class="eyebrow">Categories</p><h2>Parcourir par categorie</h2></div>
          <button class="ghost" *ngIf="selectedCategory" (click)="selectCategory('')">Voir tout</button>
        </div>
        <div class="cat-grid">
          <button class="cat-card" *ngFor="let c of categories" [class.active]="selectedCategory === c.name" (click)="selectCategory(c.name)">
            <span class="cat-name">{{ c.name }}</span>
            <span class="cat-count">{{ c.count }} offre(s)</span>
          </button>
        </div>
      </section>

      <section class="reco panel">
        <div class="panel-head">
          <div>
            <p class="eyebrow">Recommandation budget</p>
            <h2>Que puis-je avoir avec mon budget ?</h2>
          </div>
        </div>
        <div class="reco-form">
          <label>Budget total (TND)<input type="number" min="0" [(ngModel)]="budget" placeholder="Ex: 15000"></label>
          <label>Nombre d'invites<input type="number" min="1" [(ngModel)]="guests" placeholder="Ex: 200"></label>
          <button class="primary" (click)="recommend()" [disabled]="loadingReco">{{ loadingReco ? 'Calcul...' : 'Voir les recommandations' }}</button>
        </div>
        <p class="notice error" *ngIf="recoError">{{ recoError }}</p>
        <div *ngIf="reco" class="reco-result">
          <p class="reco-summary"><strong>{{ reco.total_matches }}</strong> offre(s) compatibles pour <strong>{{ reco.guests }}</strong> invites avec <strong>{{ reco.budget | number:'1.0-2' }} TND</strong>.</p>

          <div class="packs" *ngIf="reco.packs .length">
            <div class="packs-head">
              <div>
                <p class="eyebrow">Compositions pretes</p>
                <h3>Packs recommandes (du plus malin au plus complet)</h3>
                <p class="muted">Chaque pack combine plusieurs categories et prestataires, sans depasser votre budget.</p>
              </div>
            </div>
            <div class="pack-grid">
              <article class="pack-card" *ngFor="let p of reco.packs; let i = index" [class.featured]="i===1">
                <div class="pack-top">
                  <span class="pack-badge">{{ i===0 ? 'Le moins cher' : i===1 ? 'Meilleur equilibre' : 'Le plus complet' }}</span>
                  <h4>{{ p.name }}</h4>
                  <p class="pack-total">{{ p.total | number:'1.0-2' }} TND</p>
                  <p class="small">Reste {{ p.remaining_budget | number:'1.0-2' }} TND - {{ p.categories_count }} categorie(s)</p>
                </div>
                <p class="desc">{{ p.description }}</p>
                <ul class="pack-items">
                  <li *ngFor="let it of p.items">
                    <span class="pack-cat">{{ it.category }}</span>
                    <div class="pack-item-main">
                      <strong>{{ it.offer_title }}</strong>
                      <small>{{ it.company_name }}<span *ngIf="it.city"> - {{ it.city }}</span></small>
                    </div>
                    <span class="pack-price">{{ it.estimated_total | number:'1.0-2' }} TND</span>
                  </li>
                </ul>
                <button type="button" class="primary full" (click)="addPack(p.items)">Ajouter tout le pack</button>
              </article>
            </div>
          </div>

          <div class="reco-group" *ngFor="let cat of recoCategories()">
            <h3>{{ cat }}</h3>
            <div class="offers">
              <article class="offer" *ngFor="let m of reco!.by_category[cat]">
                <div class="offer-top"><span class="pill">{{ m.category }}</span><strong>{{ m.estimated_total | number:'1.0-2' }} TND</strong></div>
                <h4>{{ m.offer_title }}</h4>
                <p class="muted">{{ m.company_name }} <span *ngIf="m.city">- {{ m.city }}</span></p>
                <p class="small">{{ m.price_per_person | number:'1.0-2' }} TND / personne - reste {{ m.remaining_budget | number:'1.0-2' }} TND</p>
                <p class="desc" *ngIf="m.offer_description">{{ m.offer_description }}</p>
                <button type="button" class="add" (click)="addRecommendation(m)">Ajouter - ma commande</button>
              </article>
            </div>
          </div>
          <p class="empty" *ngIf="reco.total_matches === 0">Aucune offre ne correspond a ce budget pour ce nombre d'invites. Essayez d'augmenter le budget ou de reduire le nombre d'invites.</p>
        </div>      </section>

      <section class="panel">
        <div class="panel-head row">
          <div><p class="eyebrow">Catalogue</p><h2>{{ selectedCategory || 'Toutes les offres' }}</h2></div>
          <div class="filters">
            <select [(ngModel)]="selectedCategory" (change)="loadSuppliers()">
              <option value="">Toutes les categories</option>
              <option *ngFor="let c of categories" [value]="c.name">{{ c.name }}</option>
            </select>
          </div>
        </div>
        <p class="notice" *ngIf="loading">Chargement...</p>
        <p class="notice error" *ngIf="error">{{ error }}</p>
        <div class="supplier-grid">
          <article class="supplier-card" *ngFor="let s of suppliers">
            <div class="supplier-head">
              <div>
                <span class="pill">{{ s.category }}</span>
                <h3>{{ s.company_name }}</h3>
                <p class="muted">{{ s.city || 'Tunisie' }} <span *ngIf="s.phone"> {{ s.phone }}</span></p>
              </div>
            </div>
            <p class="desc" *ngIf="s.description">{{ s.description }}</p>
            <div class="offers" *ngIf="s.offers.length">
              <div class="offer mini" *ngFor="let o of s.offers">
                <img class="offer-photo" *ngIf="o.images?.length" [src]="imageSrc(o.images![0].url)" [alt]="o.title" loading="lazy" decoding="async" />
                <div class="offer-top"><strong><a [routerLink]="['/offers', o.id]">{{ o.title }}</a></strong><span class="price">{{ o.price_per_person | number:'1.0-2' }} TND / pers.</span></div>
                <p class="small">Min {{ o.min_guests }} invites<span *ngIf="o.max_guests">  Max {{ o.max_guests }}</span><span *ngIf="o.availability_mode && o.availability_mode!=='none'">  Calendrier / date</span></p>
                <p class="desc" *ngIf="o.description">{{ o.description }}</p>
                <div class="offer-actions">
                  <a class="detail" [routerLink]="['/offers', o.id]">Voir l'offre &amp; choisir une date</a>
                  <button type="button" class="add" (click)="addOffer(s, o)">Ajouter a ma commande</button>
                </div>
              </div>
            </div>
            <p class="empty" *ngIf="!s.offers.length">Aucune offre publiee pour le moment.</p>
          </article>
        </div>
        <p class="empty" *ngIf="!loading && !suppliers.length">Aucune offre dans cette categorie.</p>
      </section>
    </div>
  `,
  styles: [`
    :host { display:block; }
    .page { min-height:100vh; background:var(--cream); color:var(--ink); font-family:var(--font-sans); }
    .hero { padding:3rem 6vw 1rem; max-width:1100px; }
    .eyebrow { color:var(--gold); text-transform:uppercase; font-size:.72rem; font-weight:800; letter-spacing:.14em; margin:0 0 .45rem; }
    h1 { margin:0 0 .6rem; font-size:clamp(1.9rem,4vw,3.2rem); letter-spacing:-.04em; max-width:820px; font-family:var(--font-serif); color:var(--ink); }
    .sub { color:var(--muted); max-width:760px; margin:0; line-height:1.75; }
    .panel { background:#fff; border:1px solid var(--line); border-radius:22px; box-shadow:0 12px 34px rgba(28,25,23,.045); padding:1.5rem; margin:1.25rem 6vw; }
    .panel-head { margin-bottom:1rem; display:flex; justify-content:space-between; gap:1rem; align-items:flex-start; flex-wrap:wrap; }
    .panel-head.row { align-items:end; }
    h2 { margin:0; font-size:1.35rem; letter-spacing:-.03em; font-family: Georgia, 'Times New Roman', serif; } h3 { margin:.2rem 0; font-size:1.05rem; } h4 { margin:.35rem 0 .2rem; font-size:1rem; }
    .cat-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(180px,1fr)); gap:.9rem; }
    .cat-card { text-align:left; padding:1.05rem; border-radius:16px; border:1px solid var(--line); background:#fcfaf7; cursor:pointer; transition:transform .16s, border-color .16s, box-shadow .16s; }
    .cat-card:hover { transform:translateY(-3px); border-color:#b7c7ad; box-shadow:0 8px 22px rgba(31,77,58,.08); }
    .cat-card.active { background:var(--forest-tint); border-color:#7c9a6d; box-shadow:0 0 0 2px rgba(124,154,109,.15); }
    .cat-name { display:block; font-weight:700; color:var(--ink); font-size:.92rem; margin-bottom:.35rem; }
    .cat-count { display:block; font-size:.76rem; color:var(--soft); }
    .reco-form { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:1rem; align-items:end; }
    label { display:grid; gap:.35rem; font-weight:600; font-size:.9rem; color:#374151; }
    input, select { padding:.8rem .9rem; border:1px solid #d8d3ca; border-radius:12px; font:inherit; background:#fff; transition:border-color .15s, box-shadow .15s; }
    input:focus, select:focus { outline:none; border-color:var(--forest); box-shadow:0 0 0 3px rgba(31,77,58,.10); }
    .primary { padding:.85rem 1.1rem; border:0; border-radius:12px; background:linear-gradient(135deg,#2f6a52,#1f4d3a); color:#fff; font-weight:700; cursor:pointer; box-shadow:0 6px 18px rgba(31,77,58,.18); transition:transform .15s, box-shadow .15s; }
    .primary:hover { transform:translateY(-1px); box-shadow:0 10px 24px rgba(31,77,58,.24); }
    .primary:disabled { opacity:.7; cursor:wait; }
    .ghost { background:#f5f3ef; border:1px solid var(--line); color:#44403c; padding:.65rem .9rem; border-radius:10px; cursor:pointer; font-weight:600; }
    .ghost:hover { background:#ece7df; }
    .add { margin-top:.75rem; padding:.55rem .85rem; border:1px solid #b7c7ad; background:var(--forest-tint); color:var(--forest); border-radius:10px; cursor:pointer; font:inherit; font-weight:700; font-size:.8rem; transition:background .15s, transform .15s; }
    .add:hover { background:#e4efe0; transform:translateY(-1px); }
    .cart-msg { color:#166534; font-size:.85rem; margin:.75rem 0 0; }
    .reco-summary { margin:1rem 0; color:#334155; }
    .reco-group { margin-top:1.2rem; }
    .offers { display:grid; grid-template-columns:repeat(auto-fill,minmax(240px,1fr)); gap:1rem; margin-top:.75rem; }
    .offer { border:1px solid var(--line); border-radius:16px; padding:1rem; background:#fcfaf7; transition:border-color .15s, box-shadow .15s; }
    .offer:hover { border-color:#c9d8c2; box-shadow:0 8px 22px rgba(28,25,23,.05); }
    .offer.mini { background:#faf8f4; }
    .offer-photo { width:100%; height:140px; object-fit:cover; border-radius:12px; margin-bottom:.6rem; }
    .offer-top strong a { color:var(--ink); text-decoration:none; }
    .offer-top strong a:hover { color:var(--forest); text-decoration:underline; }
    .offer-actions { display:flex; flex-direction:column; gap:.45rem; align-items:flex-start; }
    .detail { font-size:.8rem; font-weight:700; color:var(--forest); text-decoration:none; margin-top:.75rem; }
    .detail:hover { text-decoration:underline; }
    .offer-top { display:flex; justify-content:space-between; gap:.75rem; align-items:flex-start; }
    .pill { display:inline-block; background:var(--forest-tint); color:var(--forest); padding:.25rem .65rem; border-radius:999px; font-size:.72rem; font-weight:700; }
    .muted { color:#64748b; margin:.2rem 0; font-size:.88rem; } .small { color:#475569; font-size:.82rem; margin:.25rem 0; }
    .desc { color:#4b5563; font-size:.88rem; margin:.45rem 0 0; white-space:pre-line; }
    .price { color:var(--forest); font-weight:700; font-size:.85rem; white-space:nowrap; }
    .packs { margin:1rem 0 1.5rem; padding:1.25rem; border:1px solid var(--line); border-radius:18px; background:#faf8f3; }
    .packs-head h3 { margin:.2rem 0 .35rem; font-size:1.2rem; }
    .pack-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:1rem; margin-top:1rem; }
    .pack-card { background:#fff; border:1px solid var(--line); border-radius:18px; padding:1.15rem; display:flex; flex-direction:column; gap:.75rem; box-shadow:0 8px 24px rgba(28,25,23,.04); transition:transform .16s, box-shadow .16s; }
    .pack-card:hover { transform:translateY(-3px); box-shadow:0 14px 32px rgba(31,77,58,.10); }
    .pack-card.featured { border-color:#b7c7ad; box-shadow:0 10px 28px rgba(31,77,58,.10); }
    .pack-badge { display:inline-block; font-size:.72rem; font-weight:800; color:#7c5608; background:#fdf4dc; border:1px solid #ecd89a; border-radius:999px; padding:.25rem .65rem; margin-bottom:.5rem; }
    .pack-card h4 { margin:0; font-size:1.05rem; }
    .pack-total { margin:.3rem 0 0; font-size:1.5rem; font-weight:800; color:var(--forest); }
    .pack-items { list-style:none; padding:0; margin:0; display:grid; gap:.55rem; }
    .pack-items li { display:grid; grid-template-columns:auto 1fr auto; gap:.6rem; align-items:start; padding-top:.55rem; border-top:1px dashed var(--line); }
    .pack-cat { font-size:.68rem; font-weight:800; color:var(--forest); background:var(--forest-tint); padding:.2rem .5rem; border-radius:999px; white-space:nowrap; }
    .pack-item-main strong { display:block; font-size:.86rem; color:var(--ink); }
    .pack-item-main small { color:var(--soft); font-size:.75rem; }
    .pack-price { font-weight:700; font-size:.8rem; color:#44403c; white-space:nowrap; }
    .primary.full { width:100%; margin-top:auto; }
    .supplier-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(300px,1fr)); gap:1rem; }
    .supplier-card { border:1px solid var(--line); border-radius:18px; padding:1.15rem; background:#fff; box-shadow:0 4px 16px rgba(28,25,23,.025); }
    .notice { color:#475569; } .error { color:#b91c1c; } .empty { color:#64748b; padding:.75rem 0; }
    @media (max-width: 800px) { .reco-form { grid-template-columns:1fr; } .panel { margin:1rem 4vw; } .hero { padding:2rem 4vw 1rem; } }
  `]
})
export class SuppliersPageComponent implements OnInit {
  categories: { name: string; count: number }[] = [];
  suppliers: SupplierPublic[] = [];
  allSuppliers: SupplierPublic[] = [];
  selectedCategory = '';
  loading = true;
  error = '';
  budget: number | null = null;
  guests: number | null = 100;
  reco: RecommendationResponse | null = null;
  loadingReco = false;
  recoError = '';
  cartMessage = '';

  constructor(private api: SmartLifeApiService, private route: ActivatedRoute, public cart: CartService) {}

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      this.selectedCategory = params.get('category') || '';
      const budget = Number(params.get('budget'));
      const guests = Number(params.get('guests'));
      this.budget = Number.isFinite(budget) && budget > 0 ? budget : null;
      this.guests = Number.isFinite(guests) && guests > 0 ? guests : 100;
      if (this.budget) this.recommend();
      this.loadSuppliers();
    });
  }

  loadSuppliers(): void {
    this.loading = true;
    this.error = '';
    const req$ = this.selectedCategory
      ? this.api.getSuppliers(this.selectedCategory)
      : this.api.getSuppliers();

    req$.subscribe({
      next: (s) => {
        this.suppliers = s;
        if (!this.selectedCategory) {
          this.allSuppliers = s;
          this.mergeCategories();
          this.loading = false;
        } else if (this.allSuppliers.length) {
          this.mergeCategories();
          this.loading = false;
        } else {
          this.api.getSuppliers().subscribe({
            next: (all) => { this.allSuppliers = all; this.mergeCategories(); this.loading = false; },
            error: () => { this.mergeCategories(); this.loading = false; }
          });
        }
      },
      error: () => { this.error = 'Impossible de charger les prestataires.'; this.loading = false; }
    });
  }

  mergeCategories(): void {
    const counts: Record<string, number> = {};
    for (const s of this.allSuppliers) counts[s.category] = (counts[s.category] || 0) + 1;
    const names = Object.keys(counts).sort((a, b) => a.localeCompare(b));
    this.categories = names.map((name) => ({ name, count: counts[name] || 0 }));
  }

  selectCategory(name: string): void {
    this.selectedCategory = name;
    this.loadSuppliers();
  }

  recommend(): void {
    this.recoError = '';
    if (!this.budget || this.budget <= 0 || !this.guests || this.guests < 1) {
      this.recoError = "Indiquez un budget et un nombre d'invites valides.";
      return;
    }
    this.loadingReco = true;
    this.api.recommendSuppliers({ budget: this.budget, guests: this.guests }).subscribe({
      next: (r) => { this.reco = r; this.loadingReco = false; },
      error: () => { this.recoError = 'Impossible de calculer les recommandations.'; this.loadingReco = false; }
    });
  }

  recoCategories(): string[] { return this.reco ? Object.keys(this.reco.by_category) : []; }

  imageSrc(url: string): string { return environment.apiUrl + url.replace(/^\/api\/v1/, ''); }

  addRecommendation(item: SupplierRecommendation): void {
    this.addRecoItem(item);
    this.cartMessage = 'Ajoute a votre commande.';
  }

  addPack(items: SupplierRecommendation[]): void {
    items.forEach(i => this.addRecoItem(i));
    this.cartMessage = `Pack ajoute (${items.length} services) a votre commande.`;
  }

  private addRecoItem(item: SupplierRecommendation): void {
    const found = this.allSuppliers.flatMap(s => s.offers.map(o => ({ s, o }))).find(x => x.o.id === item.offer_id);
    this.cart.add({
      offerId: item.offer_id,
      supplierId: item.supplier_id,
      supplierName: item.company_name,
      category: item.category,
      offerTitle: item.offer_title,
      pricePerPerson: item.price_per_person,
      guests: this.guests || 1,
      city: item.city,
      availabilityMode: (found .o.availability_mode as any) || 'none',
      dailyCapacity: found?.o.daily_capacity ?? null,
    });
    this.cartMessage = 'Ajoute a votre commande.';
  }

  addOffer(supplier: SupplierPublic, offer: SupplierOffer): void {
    this.cart.add({
      offerId: offer.id,
      supplierId: supplier.id,
      supplierName: supplier.company_name,
      category: supplier.category,
      offerTitle: offer.title,
      pricePerPerson: offer.price_per_person,
      guests: this.guests || 1,
      city: supplier.city,
      availabilityMode: offer.availability_mode || 'none',
      dailyCapacity: offer.daily_capacity ?? null,
    });
    this.cartMessage = 'Ajoute a votre commande.';
  }

}

