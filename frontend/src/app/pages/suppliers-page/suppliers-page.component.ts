import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, catchError, forkJoin, of, shareReplay } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { PublicNavComponent } from '../../components/public-nav/public-nav.component';
import { CartService } from '../../services/cart.service';
import { RecommendationPack, RecommendationResponse, SmartLifeApiService, SupplierCategory, SupplierOffer, SupplierPublic, SupplierRecommendation, resolveImageUrl } from '../../services/smartlife-api.service';

@Component({
  selector: 'app-suppliers-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PublicNavComponent],
  template: `
    <div class="page">
      <app-public-nav></app-public-nav>

      <section class="hero">
        <div class="hero-inner">
          <p class="eyebrow">Catalogue e-wed</p>
          <h1>Trouvez les meilleures offres pour votre mariage</h1>
          <p class="sub">Choisissez vos catégories, comparez les tarifs par personne et les forfaits à prix fixe, et composez un mariage adapté à votre budget.</p>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <div><p class="eyebrow">Catégories</p><h2>Parcourir par catégorie</h2></div>
          <button type="button" class="ghost" *ngIf="selectedCategory" (click)="selectCategory('')">Voir tout le catalogue</button>
        </div>
        <div class="cat-grid" *ngIf="categories.length">
          <button type="button" class="cat-card" *ngFor="let c of categories" [class.active]="selectedCategory === c.name" (click)="selectCategory(c.name)">
            <span class="cat-top">
              <span class="cat-logo"><img *ngIf="c.logoUrl" [src]="c.logoUrl" [alt]="c.name" loading="lazy" decoding="async" /><ng-container *ngIf="!c.logoUrl">{{ c.name.charAt(0) | uppercase }}</ng-container></span>
              <span class="cat-mode">{{ c.pricingMode === 'flat' ? 'Forfait' : 'Par pers.' }}</span>
            </span>
            <span class="cat-name">{{ catLabel(c.name) }}</span>
            <span class="cat-count">{{ c.count }} {{ c.count > 1 ? 'prestataires' : 'prestataire' }}</span>
          </button>
        </div>
        <p class="empty" *ngIf="!categories.length && !loading">Aucune catégorie publiée pour le moment.</p>
      </section>

      <section class="reco panel">
        <div class="panel-head">
          <div>
            <p class="eyebrow">Recommandation budget</p>
            <h2>Que puis-je avoir avec mon budget ?</h2>
          </div>
        </div>
        <div class="reco-form">
          <label>Budget total (TND)<input type="number" min="0" [(ngModel)]="budget" placeholder="Ex: 20000"></label>
          <label>Nombre d'invités<input type="number" min="1" [(ngModel)]="guests" placeholder="Ex: 200"></label>
          <label>Catégories à inclure (liste déroulante)
            <select [ngModel]="categoryToAdd" (ngModelChange)="onCategoryPicked($event)" aria-label="Choisir une catégorie à ajouter à la liste">
              <option value="" disabled>Choisir une catégorie à ajouter…</option>
              <option *ngFor="let c of categories" [value]="c.name" [disabled]="selectedCategories.includes(c.name)">{{ c.name }} ({{ c.pricingMode === 'flat' ? 'forfait' : 'par personne' }})</option>
            </select>
          </label>
        </div>
        <div class="picked-bar">
          <div class="picked-chips" *ngIf="selectedCategories.length">
            <span class="pick-chip" *ngFor="let cat of selectedCategories">{{ cat }}<button type="button" (click)="removeSelectedCategory(cat)" [attr.aria-label]="'Retirer ' + cat">&times;</button></span>
          </div>
          <p class="picked-hint" *ngIf="!selectedCategories.length">Aucune catégorie dans votre liste : les combinaisons porteront sur <strong>toutes les catégories</strong>.</p>
          <div class="picked-actions">
            <button type="button" class="ghost tiny" (click)="selectAllCategories()" *ngIf="categories.length">Tout sélectionner</button>
            <button type="button" class="ghost tiny" (click)="clearSelectedCategories()" *ngIf="selectedCategories.length">Réinitialiser</button>
          </div>
        </div>
        <div class="reco-submit">
          <button type="button" class="primary" (click)="recommend()" [disabled]="loadingReco">{{ loadingReco ? 'Calcul en cours…' : 'Voir les offres compatibles' }}</button>
        </div>
        <p class="notice error" *ngIf="recoError">{{ recoError }}</p>
        <div *ngIf="reco" class="reco-result">
          <p class="reco-summary">
            Pour <strong>{{ reco.guests }}</strong> invités et <strong>{{ reco.budget | number:'1.0-2' }} TND</strong> de budget
            <ng-container *ngIf="selectedCategories.length">avec <strong>{{ selectedCategories.length }}</strong> catégorie(s) choisie(s)</ng-container>
            <ng-container *ngIf="!selectedCategories.length">sur <strong>toutes les catégories</strong></ng-container> :
          </p>

          <div class="warn-box" *ngIf="reco.min_complete_budget != null && reco.min_complete_budget > reco.budget">
            Budget insuffisant pour couvrir tous vos choix : il faut au moins <strong>{{ reco.min_complete_budget | number:'1.0-2' }} TND</strong> pour {{ reco.guests }} invités.
            Voici les meilleures sélections possibles avec votre budget actuel (certaines catégories restent à ajouter).
          </div>
          <div class="warn-box" *ngIf="reco.unavailable_categories && reco.unavailable_categories.length">
            Aucune offre disponible pour ces catégories : <strong>{{ reco.unavailable_categories.join(', ') }}</strong>.
          </div>

          <div class="packs" *ngIf="reco.packs && reco.packs.length">
            <div class="packs-head">
              <div>
                <p class="eyebrow">Compositions prêtes</p>
                <h3>{{ reco.packs[0].is_complete === false ? 'Meilleures sélections dans votre budget' : 'Packs recommandés : le moins cher, l’équilibre, le plus complet' }}</h3>
                <p class="muted">Tarifs par personne multipliés par {{ reco.guests }} invités, forfaits comptés une seule fois. Équivalent « par invité » affiché à titre indicatif.</p>
              </div>
            </div>
            <div class="pack-grid">
              <article class="pack-card" *ngFor="let p of reco.packs; let i = index" [class.featured]="i===0 && p.is_complete !== false" [class.partial]="p.is_complete === false">
                <div class="pack-top">
                  <span class="pack-badge" [class.partial]="p.is_complete === false">{{ p.tag || (i===0 ? 'Le moins cher' : i===1 ? 'Meilleur équilibre' : 'Le plus complet') }}</span>
                  <h4>{{ p.name }}</h4>
                  <p class="pack-total">{{ p.total | number:'1.0-2' }} TND</p>
                  <p class="small"><strong>{{ (p.per_person_cost ?? (p.total / (reco.guests || 1))) | number:'1.0-2' }} TND / invité</strong> &middot; reste {{ p.remaining_budget | number:'1.0-2' }} TND</p>
                  <p class="small">{{ p.categories_count }} / {{ p.selected_count || p.categories_count }} catégorie(s)</p>
                  <p class="missing-line" *ngIf="p.is_complete === false && p.missing_categories && p.missing_categories.length">Reste à ajouter : {{ p.missing_categories.join(', ') }}</p>
                </div>
                <ul class="pack-items">
                  <li *ngFor="let it of p.items">
                    <span class="pack-cat">{{ catLabel(it.category) }}</span>
                    <div class="pack-item-main">
                      <strong>{{ it.offer_title }}</strong>
                      <small>{{ it.company_name }}<span *ngIf="it.city"> &middot; {{ it.city }}</span></small>
                      <small>{{ it.pricing_mode === 'flat' ? 'Forfait à prix fixe' : ((it.price_per_person | number:'1.0-2') + ' TND × ' + it.guests + ' invités') }}</small>
                    </div>
                    <span class="pack-price">{{ it.estimated_total | number:'1.0-2' }} TND</span>
                  </li>
                </ul>
                <button type="button" class="primary full" (click)="addPack(p.items)">{{ p.is_complete === false ? 'Ajouter cette sélection' : 'Ajouter tout le pack' }}</button>
              </article>
            </div>
          </div>

          <div class="combos-box" *ngIf="reco.combinations && reco.combinations.length">
            <div class="combos-head">
              <h3>{{ reco.combinations[0].is_complete === false ? 'Toutes les sélections compatibles' : 'Toutes les combinaisons compatibles' }} <span class="combos-count" *ngIf="reco.combinations[0].is_complete !== false && reco.total_combinations">({{ reco.total_combinations }})</span></h3>
              <p class="small" *ngIf="reco.combinations[0].is_complete !== false && reco.total_combinations && (reco.combinations?.length || 0) < reco.total_combinations">Affichage des {{ reco.combinations?.length }} meilleures combinaisons (par coût croissant).</p>
            </div>
            <div class="combo-list">
              <div class="combo-row" *ngFor="let c of displayedCombinations(); let idx = index">
                <div class="combo-top">
                  <strong>{{ c.is_complete === false ? ('Sélection ' + (idx + 1)) : ('Combinaison ' + (idx + 1)) }}</strong>
                  <span class="combo-total">{{ c.total | number:'1.0-2' }} TND</span>
                  <span class="combo-pp">{{ (c.per_person_cost ?? (c.total / (reco.guests || 1))) | number:'1.0-2' }} TND / invité</span>
                  <button type="button" class="add combo-add" (click)="addPack(c.items)">+ Ajouter le pack</button>
                </div>
                <p class="combo-detail">
                  <ng-container *ngFor="let it of c.items; let last = last">
                    <span class="combo-pill">{{ it.category }} : {{ it.offer_title }} ({{ it.estimated_total | number:'1.0-0' }} TND{{ it.pricing_mode === 'flat' ? ' forfait' : '' }})</span>
                  </ng-container>
                </p>
              </div>
            </div>
            <div class="combos-more" *ngIf="visibleCombos < (reco.combinations?.length || 0)">
              <button type="button" class="ghost" (click)="visibleCombos = visibleCombos + 10">Voir plus ({{ (reco.combinations?.length || 0) - visibleCombos }} restantes)</button>
            </div>
          </div>

          <p class="empty" *ngIf="(!reco.packs || !reco.packs.length) && (!reco.combinations || !reco.combinations.length) && !reco.total_matches">Aucune offre ne rentre dans ce budget pour le moment. Essayez d'augmenter le budget ou de modifier votre liste de catégories.</p>

          <details class="indiv-details" *ngIf="recoCategories().length">
            <summary>Voir les offres individuelles compatibles par catégorie ({{ reco.total_matches }})</summary>
            <div class="reco-group" *ngFor="let cat of recoCategories()">
              <h3>{{ catLabel(cat) }}</h3>
              <div class="offers">
                <article class="offer" *ngFor="let m of (reco?.by_category?.[cat] || [])">
                  <div class="offer-top"><span class="pill">{{ catLabel(m.category) }}</span><strong>{{ m.estimated_total | number:'1.0-2' }} TND</strong></div>
                  <h4>{{ m.offer_title }}</h4>
                  <p class="muted">{{ m.company_name }} <span *ngIf="m.city">&middot; {{ m.city }}</span></p>
                  <p class="small">{{ m.pricing_mode === 'flat' ? (m.price_per_person | number:'1.0-2') + ' TND (forfait fixe)' : (m.price_per_person | number:'1.0-2') + ' TND / personne × ' + m.guests + ' invités' }}</p>
                  <p class="desc" *ngIf="m.offer_description">{{ m.offer_description }}</p>
                  <button type="button" class="add" (click)="addRecommendation(m)">+ Ajouter à ma commande</button>
                </article>
              </div>
            </div>
          </details>
        </div>
      </section>

      <section class="panel" id="catalogue">
        <div class="panel-head row">
          <div><p class="eyebrow">Catalogue</p><h2>{{ selectedCategory ? catLabel(selectedCategory) : 'Toutes les offres' }}</h2></div>
          <div class="filters">
            <select [ngModel]="selectedCategory" (ngModelChange)="selectCategory($event)" aria-label="Filtrer par catégorie">
              <option value="">Toutes les catégories</option>
              <option *ngFor="let c of categories" [value]="c.name">{{ catLabel(c.name) }}</option>
            </select>
          </div>
        </div>
        <p class="notice" *ngIf="loading">Chargement des prestataires…</p>
        <p class="notice error" *ngIf="error">{{ error }}</p>
        <div class="supplier-grid" *ngIf="!loading">
          <article class="supplier-card" *ngFor="let s of suppliers">
            <div class="supplier-head">
              <div>
                <span class="pill">{{ catLabel(s.category) }}</span>
                <h3>{{ s.company_name }}</h3>
                <p class="muted">{{ s.city || 'Tunisie' }}<span *ngIf="s.phone"> &middot; {{ s.phone }}</span></p>
              </div>
            </div>
            <p class="desc" *ngIf="s.description">{{ s.description }}</p>
            <div class="offers" *ngIf="s.offers.length">
              <div class="offer mini" *ngFor="let o of s.offers">
                <a class="photo-link" *ngIf="o.images?.length" [routerLink]="['/offers', o.id]">
                  <img class="offer-photo" [src]="imageSrc(o.images![0].url)" [alt]="o.title" loading="lazy" decoding="async" />
                </a>
                <div class="offer-top"><strong><a [routerLink]="['/offers', o.id]">{{ o.title }}</a></strong><span class="price">{{ o.price_per_person | number:'1.0-2' }} TND {{ o.pricing_mode === 'flat' ? '(forfait)' : '/ pers.' }}</span></div>
                <p class="small"><ng-container *ngIf="o.pricing_mode !== 'flat'">Min {{ o.min_guests }} invités<span *ngIf="o.max_guests"> &middot; Max {{ o.max_guests }}</span></ng-container><ng-container *ngIf="o.pricing_mode === 'flat'">Prix fixe pour le forfait</ng-container><span *ngIf="o.availability_mode && o.availability_mode!=='none'"> &middot; Réservation par date</span></p>
                <p class="desc" *ngIf="o.description">{{ o.description }}</p>
                <div class="offer-actions">
                  <a class="detail" [routerLink]="['/offers', o.id]">Voir l'offre &amp; choisir une date &rarr;</a>
                  <button type="button" class="add" (click)="addOffer(s, o)">+ Ajouter à ma commande</button>
                </div>
              </div>
            </div>
            <p class="empty" *ngIf="!s.offers.length">Aucune offre publiée pour le moment.</p>
          </article>
        </div>
        <div class="empty-block" *ngIf="!loading && !error && !suppliers.length">
          <p class="empty-title">{{ selectedCategory ? 'Aucune offre dans cette catégorie pour le moment.' : 'Aucune offre disponible pour le moment.' }}</p>
          <p class="empty-sub">{{ selectedCategory ? 'Cette catégorie est disponible mais aucun prestataire n’y a encore publié d’offre.' : 'Explorez les catégories proposées par e-wed.' }}</p>
          <button type="button" class="primary" *ngIf="selectedCategory" (click)="selectCategory('')">Voir toutes les offres</button>
        </div>
      </section>

      <div class="toast" *ngIf="cartMessage" role="status" aria-live="polite">
        <div class="toast-body">
          <strong>Commande mise à jour</strong>
          <span>{{ cartMessage }}</span>
        </div>
        <a routerLink="/commande">Voir ma commande &rarr;</a>
        <button type="button" class="toast-close" (click)="cartMessage = ''" aria-label="Fermer la notification">&times;</button>
      </div>
    </div>
  `,
  styles: [`:host{display:block}.page{min-height:100vh;background:var(--cream);color:var(--ink);font-family:var(--font-sans);padding-bottom:4rem;position:relative}.hero{padding:3.2rem 6vw 1.2rem;position:relative;overflow:hidden}.hero::before{content:'';position:absolute;top:-180px;right:-80px;width:620px;height:520px;border-radius:50%;background:radial-gradient(circle,rgba(185,141,71,.13),transparent 65%);pointer-events:none}.hero-inner{max-width:1200px;position:relative}.eyebrow{color:var(--gold);text-transform:uppercase;font-size:.72rem;font-weight:800;letter-spacing:.15em;margin:0 0 .5rem}h1{margin:0 0 .7rem;font-size:clamp(2.3rem,4.4vw,3.8rem);line-height:1.08;font-weight:600;letter-spacing:-.02em;max-width:860px;font-family:var(--font-serif);color:var(--ink)}.sub{color:var(--muted);max-width:720px;margin:0;line-height:1.75;font-size:1rem}.panel{background:#fff;border:1px solid var(--line);border-radius:26px;box-shadow:0 16px 44px rgba(28,25,23,.04);padding:1.8rem;margin:1.4rem 6vw 0}.panel-head{margin-bottom:1.2rem;display:flex;justify-content:space-between;gap:1rem;align-items:flex-start;flex-wrap:wrap}.panel-head.row{align-items:end}h2{margin:0;font-size:clamp(1.6rem,2.6vw,2.1rem);font-weight:600;letter-spacing:-.015em;font-family:var(--font-serif)}h3{margin:.35rem 0 .2rem;font-family:var(--font-serif);font-size:1.3rem;font-weight:600}h4{margin:.35rem 0 .2rem;font-size:1rem}.cat-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:.85rem}.cat-card{text-align:left;padding:1.05rem 1.1rem;border-radius:16px;border:1px solid var(--line);background:#fcfaf7;cursor:pointer;font:inherit;transition:transform .2s,border-color .2s,box-shadow .2s,background .2s}.cat-card:hover{transform:translateY(-3px);border-color:#b7c7ad;box-shadow:0 10px 24px rgba(31,77,58,.08);background:#fff}.cat-card.active{background:linear-gradient(135deg,#285b45,#173b2c);border-color:#173b2c;box-shadow:0 12px 26px rgba(23,59,44,.2)}.cat-card.active .cat-name{color:#fff}.cat-card.active .cat-count{color:rgba(247,238,216,.85)}.cat-name{display:block;font-weight:700;color:var(--ink);font-size:.94rem;margin-bottom:.3rem}.cat-count{display:block;font-size:.77rem;color:var(--soft)}.reco-form{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1rem;align-items:end}label{display:grid;gap:.4rem;font-weight:600;font-size:.88rem;color:#3f3b36}input,select{padding:.85rem 1rem;border:1px solid #d8d3ca;border-radius:12px;font:inherit;background:#fcfaf7;transition:border-color .18s,box-shadow .18s,background .18s;color:var(--ink)}input:focus,select:focus{outline:none;border-color:var(--forest);background:#fff;box-shadow:0 0 0 4px rgba(31,77,58,.10)}select{cursor:pointer}.primary{padding:.88rem 1.2rem;border:0;border-radius:999px;background:linear-gradient(135deg,#2f6a52,#173b2c);color:#fff;font-weight:700;cursor:pointer;box-shadow:0 10px 24px rgba(31,77,58,.2);transition:transform .18s,box-shadow .18s}.primary:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 14px 28px rgba(31,77,58,.26)}.primary:disabled{opacity:.7;cursor:wait}.ghost{background:#f7f4ee;border:1px solid var(--line);color:#44403c;padding:.62rem 1rem;border-radius:999px;cursor:pointer;font:inherit;font-weight:600;font-size:.85rem;transition:background .18s,border-color .18s}.ghost:hover{background:#efeae1;border-color:#d6cfc2}.add{margin-top:.85rem;padding:.58rem .95rem;border:1px solid #bfd0b7;background:var(--forest-tint);color:var(--forest);border-radius:999px;cursor:pointer;font:inherit;font-weight:700;font-size:.8rem;transition:background .18s,transform .18s,box-shadow .18s}.add:hover{background:var(--forest);border-color:var(--forest);color:#fff;transform:translateY(-1px);box-shadow:0 8px 18px rgba(31,77,58,.16)}.reco-result{margin-top:.5rem}.reco-summary{margin:1.15rem 0 .5rem;color:#334155;background:#f7faf5;border:1px solid #e1ebdc;padding:.85rem 1.1rem;border-radius:14px;font-size:.92rem}.reco-group{margin-top:1.5rem}.offers{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:1rem;margin-top:.75rem}.offer{border:1px solid var(--line);border-radius:18px;padding:1.1rem;background:#fcfaf7;transition:border-color .2s,box-shadow .2s,transform .2s}.offer:hover{border-color:#c9d8c2;box-shadow:0 12px 26px rgba(28,25,23,.06);transform:translateY(-2px);background:#fff}.offer.mini{background:#fcfaf7;display:flex;flex-direction:column}.offer.mini .offer-actions{margin-top:auto}.photo-link{display:block;border-radius:12px;overflow:hidden;margin-bottom:.75rem;background:#f3efe8}.offer-photo{width:100%;height:155px;object-fit:cover;display:block;border-radius:12px;transition:transform .45s cubic-bezier(.2,.7,.2,1)}.photo-link:hover .offer-photo{transform:scale(1.05)}.offer-top strong a{color:var(--ink);text-decoration:none}.offer-top strong a:hover{color:var(--forest)}.offer-actions{display:flex;flex-direction:column;gap:.4rem;align-items:flex-start}.detail{font-size:.8rem;font-weight:700;color:var(--forest);text-decoration:none;margin-top:.65rem;transition:color .18s}.detail:hover{color:var(--forest-deep);text-decoration:underline}.offer-top{display:flex;justify-content:space-between;gap:.65rem;align-items:flex-start;flex-wrap:wrap}.pill{display:inline-block;background:var(--forest-tint);color:var(--forest);padding:.25rem .7rem;border-radius:999px;font-size:.72rem;font-weight:700}.muted{color:#6b7280;margin:.25rem 0;font-size:.87rem}.small{color:#57534e;font-size:.8rem;margin:.3rem 0;line-height:1.55}.desc{color:#4b5563;font-size:.86rem;margin:.45rem 0 0;line-height:1.6;white-space:pre-line;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.price{color:var(--forest);font-weight:800;font-size:.85rem;white-space:nowrap}.packs{margin:1.2rem 0 1.6rem;padding:1.5rem;border:1px solid var(--gold-line);border-radius:22px;background:linear-gradient(135deg,#fdfaf2,#f6faf4)}.packs-head h3{margin:.2rem 0 .35rem;font-size:1.4rem}.pack-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:1.1rem;margin-top:1.2rem}.pack-card{background:#fff;border:1px solid var(--line);border-radius:20px;padding:1.25rem;display:flex;flex-direction:column;gap:.8rem;box-shadow:0 10px 28px rgba(28,25,23,.04);transition:transform .2s,box-shadow .2s}.pack-card:hover{transform:translateY(-4px);box-shadow:0 18px 38px rgba(31,77,58,.1)}.pack-card.featured{border:1.5px solid var(--forest);box-shadow:0 16px 38px rgba(31,77,58,.12);position:relative}.pack-badge{display:inline-block;font-size:.7rem;font-weight:800;color:#7c5608;background:#fdf4dc;border:1px solid #ecd89a;border-radius:999px;padding:.25rem .65rem;margin-bottom:.5rem}.pack-card.featured .pack-badge{background:var(--forest);color:#fff;border-color:var(--forest)}.pack-card h4{margin:0;font-family:var(--font-serif);font-size:1.35rem;font-weight:600}.pack-total{margin:.2rem 0 0;font-family:var(--font-serif);font-size:2rem;font-weight:700;color:var(--forest);line-height:1.1}.pack-items{list-style:none;padding:0;margin:0;display:grid;gap:.55rem}.pack-items li{display:grid;grid-template-columns:auto 1fr auto;gap:.6rem;align-items:start;padding-top:.6rem;border-top:1px dashed var(--line)}.pack-cat{font-size:.67rem;font-weight:800;color:var(--forest);background:var(--forest-tint);padding:.2rem .5rem;border-radius:999px;white-space:nowrap}.pack-item-main strong{display:block;font-size:.85rem;color:var(--ink);line-height:1.35}.pack-item-main small{color:var(--soft);font-size:.74rem}.pack-price{font-weight:700;font-size:.8rem;color:#44403c;white-space:nowrap}.primary.full{width:100%;margin-top:auto;border-radius:12px}.supplier-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:1.1rem}.supplier-card{border:1px solid var(--line);border-radius:22px;padding:1.25rem;background:#fff;box-shadow:0 6px 20px rgba(28,25,23,.03);transition:transform .2s,box-shadow .2s,border-color .2s;display:flex;flex-direction:column}.supplier-card:hover{transform:translateY(-3px);border-color:#cbd8c4;box-shadow:0 16px 36px rgba(31,77,58,.08)}.supplier-card>.offers{grid-template-columns:1fr}.notice{color:#475569}.error{color:#b91c1c}.empty{color:#64748b;padding:.5rem 0;font-size:.88rem}.empty-block{text-align:center;padding:2.4rem 1rem 1.5rem;background:#fcfaf7;border:1px dashed var(--line);border-radius:20px}.empty-title{margin:0 0 .35rem;font-family:var(--font-serif);font-size:1.35rem;font-weight:600;color:var(--ink)}.empty-sub{margin:0 0 1.1rem;color:var(--soft);font-size:.88rem}.toast{position:fixed;right:22px;bottom:22px;z-index:80;display:flex;align-items:center;gap:1rem;background:#173b2c;color:#f8f5ef;padding:1rem 1.2rem;border-radius:18px;box-shadow:0 20px 50px rgba(23,59,44,.32);border:1px solid rgba(232,201,138,.28);max-width:calc(100vw - 32px);animation:toastIn .25s cubic-bezier(.2,.7,.2,1)}.toast-body{display:grid;gap:.15rem}.toast-body strong{font-size:.86rem;color:#f2d59b}.toast-body span{font-size:.85rem;color:#eef4ea}.toast a{color:#fff;font-weight:700;font-size:.84rem;text-decoration:none;white-space:nowrap;background:rgba(255,255,255,.12);padding:.5rem .85rem;border-radius:999px;transition:background .18s}.toast a:hover{background:rgba(255,255,255,.22)}.toast-close{background:transparent;border:0;color:rgba(255,255,255,.65);font-size:1.2rem;cursor:pointer;padding:0 .1rem;line-height:1}.toast-close:hover{color:#fff}@keyframes toastIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}@media (max-width:800px){.reco-form{grid-template-columns:1fr}.panel{margin:1.1rem 4vw 0;padding:1.25rem;border-radius:22px}.hero{padding:2.2rem 4vw 1rem}.toast{left:16px;right:16px;bottom:16px;flex-wrap:wrap;justify-content:space-between}}.cat-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:.6rem;gap:.5rem}.cat-logo{width:42px;height:42px;border-radius:11px;background:var(--forest-tint);color:var(--forest);display:grid;place-items:center;font-weight:800;font-size:1rem;overflow:hidden;flex-shrink:0}.cat-logo img{width:100%;height:100%;object-fit:contain;background:#fff;padding:2px;box-sizing:border-box}.cat-card.active .cat-logo{background:#fff}.cat-mode{font-size:.68rem;font-weight:700;color:var(--forest);background:var(--forest-tint);padding:.18rem .5rem;border-radius:999px}.cat-card.active .cat-mode{background:rgba(255,255,255,.18);color:#fff}.picked-bar{margin-top:.9rem;padding:.85rem 1rem;border:1px dashed #d6cfc2;border-radius:16px;background:#fcfaf7;display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;justify-content:space-between}.picked-chips{display:flex;flex-wrap:wrap;gap:.4rem}.pick-chip{display:inline-flex;align-items:center;gap:.4rem;background:var(--forest-tint);color:var(--forest);border-radius:999px;padding:.3rem .7rem;font-size:.8rem;font-weight:700}.pick-chip button{border:0;background:none;color:inherit;cursor:pointer;font-size:1rem;line-height:1;padding:0;font-weight:700}.picked-hint{margin:0;font-size:.83rem;color:var(--soft)}.picked-actions{display:flex;gap:.4rem}.ghost.tiny{padding:.4rem .75rem;font-size:.78rem}.reco-submit{margin-top:1rem}.warn-box{margin:1rem 0;padding:.95rem 1.2rem;border-radius:14px;background:#fffbeb;border:1px solid #fde68a;color:#92400e;font-size:.92rem;line-height:1.6}.pack-card.partial{border-style:dashed}.pack-badge.partial{background:#fef3c7;color:#92400e;border-color:#fcd34d}.missing-line{margin:.3rem 0 0;font-size:.8rem;font-weight:700;color:#b45309}.combos-box{margin:0 0 1.5rem;padding:1.4rem;border:1px solid var(--line);border-radius:22px;background:#fff}.combos-head h3{margin:0 0 .25rem;font-size:1.35rem}.combos-count{color:var(--forest);font-size:1rem}.combo-list{display:grid;gap:.65rem;margin-top:1rem}.combo-row{border:1px solid var(--line);border-radius:14px;padding:.85rem 1rem;background:#fcfaf7}.combo-top{display:flex;flex-wrap:wrap;align-items:center;gap:.85rem}.combo-top>strong{font-family:var(--font-serif);font-size:1.05rem;color:var(--ink)}.combo-total{font-weight:800;color:var(--forest);font-size:1.08rem}.combo-pp{font-size:.83rem;color:var(--soft);font-weight:600}.combo-add{margin:0 0 0 auto;padding:.45rem .85rem}.combo-detail{margin:.6rem 0 0;display:flex;flex-wrap:wrap;gap:.4rem}.combo-pill{font-size:.76rem;background:#fff;border:1px solid var(--line);border-radius:8px;padding:.22rem .55rem;color:#374151}.combos-more{margin-top:1rem;text-align:center}.indiv-details{margin-top:1rem}.indiv-details summary{cursor:pointer;font-weight:700;color:var(--forest);font-size:.95rem;padding:.6rem 0}`]
})
export class SuppliersPageComponent implements OnInit, OnDestroy {
  categories: { name: string; count: number; logoUrl: string; pricingMode: string }[] = [];
  apiCategories: SupplierCategory[] = [];
  suppliers: SupplierPublic[] = [];
  allSuppliers: SupplierPublic[] = [];
  selectedCategory = '';
  loading = true;
  error = '';
  budget: number | null = null;
  guests: number | null = 200;
  selectedCategories: string[] = [];
  categoryToAdd = '';
  visibleCombos = 10;
  reco: RecommendationResponse | null = null;
  loadingReco = false;
  recoError = '';
  cartMessage = '';
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly destroy$ = new Subject<void>();
  private loadSeq = 0;
  private lastRecoKey = '';
  private lastBudgetParam: string | null = null;

  constructor(private api: SmartLifeApiService, private route: ActivatedRoute, private router: Router, public cart: CartService) {}

  ngOnInit(): void {
    this.loadCategories();
    this.route.queryParamMap.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      this.selectedCategory = params.get('category') || '';
      const budgetRaw = params.get('budget');
      const guestsRaw = params.get('guests');
      const catsRaw = params.get('cats');
      const budget = Number(budgetRaw);
      const guests = Number(guestsRaw);
      this.budget = budgetRaw && Number.isFinite(budget) && budget > 0 ? budget : this.budget;
      this.guests = guestsRaw && Number.isFinite(guests) && guests > 0 ? guests : (guestsRaw === null ? this.guests : 100);
      if (catsRaw !== null) {
        this.selectedCategories = Array.from(new Set(catsRaw.split(',').map((c) => c.trim()).filter(Boolean)));
      }
      const recoKey = `${this.budget ?? ''}:${this.guests}:${this.selectedCategories.join('|')}`;
      if (this.budget && (recoKey !== this.lastRecoKey || budgetRaw !== this.lastBudgetParam)) {
        this.lastRecoKey = recoKey;
        this.lastBudgetParam = budgetRaw;
        this.recommend();
      }
      this.loadSuppliers();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.toastTimer) clearTimeout(this.toastTimer);
  }

  private loadCategories(): void {
    this.api.getSupplierCategories().pipe(takeUntil(this.destroy$)).subscribe({
      next: (cats) => { this.apiCategories = cats || []; this.mergeCategories(); },
      error: () => {},
    });
  }

  loadSuppliers(): void {
    this.loading = true;
    this.error = '';
    const seq = ++this.loadSeq;
    const list$ = (this.selectedCategory ? this.api.getSuppliers(this.selectedCategory) : this.api.getSuppliers()).pipe(shareReplay(1));
    const all$ = !this.selectedCategory
      ? list$
      : this.api.getSuppliers().pipe(catchError(() => of(this.allSuppliers)));

    forkJoin({ list: list$, all: all$ }).pipe(takeUntil(this.destroy$)).subscribe({
      next: ({ list, all }) => {
        if (seq !== this.loadSeq) return;
        this.suppliers = list || [];
        this.allSuppliers = all || [];
        this.mergeCategories();
        this.loading = false;
      },
      error: () => {
        if (seq !== this.loadSeq) return;
        this.error = 'Impossible de charger les prestataires.';
        this.loading = false;
      }
    });
  }

  mergeCategories(): void {
    const counts: Record<string, number> = {};
    for (const s of this.allSuppliers) counts[s.category] = (counts[s.category] || 0) + 1;
    const byName: Record<string, SupplierCategory> = {};
    const names: string[] = [];
    for (const c of this.apiCategories) {
      byName[c.name] = c;
      if (!names.includes(c.name)) names.push(c.name);
    }
    for (const name of Object.keys(counts).sort((a, b) => a.localeCompare(b))) {
      if (!names.includes(name)) names.push(name);
    }
    if (this.selectedCategory && !names.includes(this.selectedCategory)) names.push(this.selectedCategory);
    this.categories = names.map((name) => {
      const cat = byName[name];
      return {
        name,
        count: counts[name] || 0,
        logoUrl: cat?.logo_url ? resolveImageUrl(cat.logo_url) : '',
        pricingMode: cat?.pricing_mode || 'per_person',
      };
    });
  }

  catLabel(name?: string | null): string {
    return name || '';
  }

  onCategoryPicked(name: string): void {
    const value = (name || '').trim();
    if (value && !this.selectedCategories.includes(value)) {
      this.selectedCategories = [...this.selectedCategories, value];
    }
    this.categoryToAdd = '';
  }

  removeSelectedCategory(name: string): void {
    this.selectedCategories = this.selectedCategories.filter((c) => c !== name);
  }

  selectAllCategories(): void {
    this.selectedCategories = this.categories.map((c) => c.name);
  }

  clearSelectedCategories(): void {
    this.selectedCategories = [];
  }

  displayedCombinations(): RecommendationPack[] {
    return (this.reco?.combinations || []).slice(0, this.visibleCombos);
  }

  selectCategory(name: string): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { category: name || null },
      queryParamsHandling: 'merge',
    });
  }

  recommend(): void {
    this.recoError = '';
    if (!this.budget || this.budget <= 0 || !this.guests || this.guests < 1) {
      this.recoError = "Indiquez un budget et un nombre d'invités valides.";
      return;
    }
    this.loadingReco = true;
    this.visibleCombos = 10;
    this.api.recommendSuppliers({ budget: this.budget, guests: this.guests, categories: this.selectedCategories }).subscribe({
      next: (r) => { this.reco = r; this.visibleCombos = 10; this.loadingReco = false; },
      error: (e) => { this.recoError = e?.error?.detail || 'Impossible de calculer les recommandations.'; this.loadingReco = false; }
    });
  }

  recoCategories(): string[] { return this.reco ? Object.keys(this.reco.by_category) : []; }

  imageSrc(url: string): string { return resolveImageUrl(url); }

  addRecommendation(item: SupplierRecommendation): void {
    this.addRecoItem(item);
    this.flashCart('Offre ajoutée à votre commande.');
  }

  addPack(items: SupplierRecommendation[]): void {
    items.forEach((i) => this.addRecoItem(i));
    this.flashCart(`Pack ajouté (${items.length} services) à votre commande.`);
  }

  private addRecoItem(item: SupplierRecommendation): void {
    const found = this.allSuppliers.flatMap((s) => s.offers.map((o) => ({ s, o }))).find((x) => x.o.id === item.offer_id);
    const isFlat = (item.pricing_mode || found?.o.pricing_mode || 'per_person') === 'flat';
    this.cart.add({
      offerId: item.offer_id,
      supplierId: item.supplier_id,
      supplierName: item.company_name,
      category: item.category,
      offerTitle: item.offer_title,
      pricePerPerson: item.price_per_person,
      pricingMode: isFlat ? 'flat' : 'per_person',
      guests: isFlat ? 1 : (item.guests || Math.max(item.min_guests || 1, this.guests || 1)),
      minGuests: isFlat ? 1 : item.min_guests,
      city: item.city,
      availabilityMode: (found?.o.availability_mode as 'none' | 'calendar' | 'stock' | undefined) || (item.availability_mode as 'none' | 'calendar' | 'stock' | undefined) || 'none',
      dailyCapacity: isFlat ? null : (found?.o.daily_capacity ?? item.daily_capacity ?? null),
    });
  }

  addOffer(supplier: SupplierPublic, offer: SupplierOffer): void {
    const isFlat = offer.pricing_mode === 'flat';
    this.cart.add({
      offerId: offer.id,
      supplierId: supplier.id,
      supplierName: supplier.company_name,
      category: supplier.category,
      offerTitle: offer.title,
      pricePerPerson: offer.price_per_person,
      pricingMode: isFlat ? 'flat' : 'per_person',
      guests: isFlat ? 1 : Math.max(offer.min_guests || 1, this.guests || 1),
      minGuests: isFlat ? 1 : offer.min_guests,
      city: supplier.city,
      availabilityMode: offer.availability_mode || 'none',
      dailyCapacity: isFlat ? null : (offer.daily_capacity ?? null),
    });
    this.flashCart(`« ${offer.title} » a été ajouté à votre commande.`);
  }

  private flashCart(message: string): void {
    this.cartMessage = message;
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { this.cartMessage = ''; this.toastTimer = null; }, 4500);
  }
}
