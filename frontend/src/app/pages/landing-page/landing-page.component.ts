import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { PublicNavComponent } from '../../components/public-nav/public-nav.component';
import { CartService } from '../../services/cart.service';
import { SmartLifeApiService, resolveImageUrl } from '../../services/smartlife-api.service';

@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PublicNavComponent],
  template: `
    <div class="page">
      <app-public-nav></app-public-nav>

      <div class="ambient" aria-hidden="true"></div>

      <section class="hero">
        <div class="hero-left">
          <p class="badge"><span class="badge-dot"></span> Planification de mariage en Tunisie</p>
          <h1>Un mariage d'exception, <span class="accent">jamais à tout prix.</span></h1>
          <p class="lead">e-wed réunit les meilleurs prestataires, calcule ce que votre budget peut offrir par invité, et vous accompagne à chaque étape avec clarté.</p>
          <div class="hero-actions">
            <a routerLink="/suppliers" class="btn solid">Explorer les catégories <span class="arr">&rarr;</span></a>
            <a routerLink="/commande" class="btn ghost">Voir ma commande <span class="cart-pill" *ngIf="cart.count()">{{ cart.count() }}</span></a>
          </div>
          <div class="trust">
            <div class="trust-item"><strong>{{ categories.length }}</strong><span>{{ categories.length > 1 ? 'catégories au choix' : 'catégorie au choix' }}</span></div>
            <div class="sep"></div>
            <div class="trust-item"><strong>TND</strong><span>prix / pers. ou forfait</span></div>
            <div class="sep"></div>
            <div class="trust-item"><strong>100%</strong><span>sur mesure</span></div>
          </div>
        </div>

        <div class="hero-right">
          <div class="planner-card">
            <div class="planner-head">
              <span class="planner-dot"></span>
              <p>Simulateur de budget</p>
              <span class="planner-pill">Gratuit</span>
            </div>
            <h3>Qu'est-ce que je peux avoir ?</h3>
            <div class="field">
              <label for="hero-budget">Votre budget</label>
              <div class="input-wrap">
                <input id="hero-budget" type="number" [(ngModel)]="budget" min="0" placeholder="15000">
                <span class="unit">TND</span>
              </div>
              <div class="chips" aria-label="Budgets suggérés">
                <button type="button" class="chip" *ngFor="let p of budgetPresets" [class.active]="budget === p" (click)="budget = p">{{ p | number:'1.0-0' }}</button>
              </div>
            </div>
            <div class="field">
              <label for="hero-guests">Nombre d'invités</label>
              <div class="input-wrap">
                <input id="hero-guests" type="number" [(ngModel)]="guests" min="1" placeholder="200">
                <span class="unit">pers.</span>
              </div>
            </div>
            <div class="field">
              <label for="hero-cat-select">Catégories à inclure dans mes packs</label>
              <select id="hero-cat-select" class="sel-cat" [ngModel]="categoryToAdd" (ngModelChange)="addPlannerCategory($event)">
                <option value="" disabled>Choisir une catégorie dans la liste…</option>
                <option *ngFor="let n of availableCategoryOptions" [value]="n">{{ n }}</option>
              </select>
              <div class="pick-list" *ngIf="selectedCategories.length">
                <span class="pick-chip" *ngFor="let cat of selectedCategories">{{ cat }}<button type="button" (click)="removePlannerCategory(cat)" [attr.aria-label]="'Retirer ' + cat">&times;</button></span>
              </div>
              <div class="pick-tools" *ngIf="categories.length">
                <button type="button" (click)="selectAllPlannerCategories()">Tout sélectionner</button>
                <button type="button" *ngIf="selectedCategories.length" (click)="clearPlannerCategories()">Réinitialiser</button>
              </div>
              <p class="mini-hint" *ngIf="!selectedCategories.length">Vide = toutes les catégories seront incluses.</p>
            </div>
            <div class="result" *ngIf="budget && guests">
              <div class="result-row">
                <span>Budget moyen par invité</span>
                <strong>{{ (budget / guests) | number:'1.0-2' }} TND</strong>
              </div>
              <p class="result-note">Découvrez toutes les combinaisons qui respectent votre budget{{ selectedCategories.length ? ' pour vos ' + selectedCategories.length + ' catégorie(s) choisie(s)' : ' dans toutes les catégories' }}.</p>
            </div>
            <button type="button" class="btn solid full" (click)="goSearch()">Voir les offres compatibles <span class="arr">&rarr;</span></button>
            <p class="micro-note">Sans inscription &middot; Estimation immédiate</p>
          </div>
        </div>
      </section>

      <section class="perks reveal">
        <article class="perk" *ngFor="let p of perks">
          <span class="perk-num">{{ p.num }}</span>
          <div>
            <h3>{{ p.title }}</h3>
            <p>{{ p.text }}</p>
          </div>
        </article>
      </section>

      <section class="categories reveal">
        <p class="kicker center">Tout pour votre jour J</p>
        <h2>Choisissez votre catégorie</h2>
        <p class="section-sub">Des plus petits détails aux grandes signatures, composez un mariage à votre image.</p>
        <div class="cat-grid" *ngIf="categories.length">
          <a class="cat" *ngFor="let c of categories" [routerLink]="['/suppliers']" [queryParams]="{ category: c.name }">
            <span class="cat-icon" [class.has-logo]="c.logoUrl"><img *ngIf="c.logoUrl" [src]="c.logoUrl" [alt]="c.label" loading="lazy" decoding="async" /><ng-container *ngIf="!c.logoUrl">{{ c.icon }}</ng-container></span>
            <span class="cat-arrow" aria-hidden="true">&rarr;</span>
            <span class="cat-name">{{ c.label }}</span>
            <span class="cat-tag">{{ c.tag }}</span>
          </a>
        </div>
        <p class="section-sub" *ngIf="!categories.length">Notre catalogue de catégories est en cours de préparation.</p>
      </section>

      <section class="gift-wrap reveal">
        <div class="gift-offer">
          <div class="gift-copy">
            <p class="kicker">Cadeau e-wed</p>
            <h2>Une invitation digitale offerte selon votre commande</h2>
            <p class="lead">Confirmez votre commande et recevez votre invitation en cadeau. Plus votre total est élevé, plus le format est premium.</p>
            <a routerLink="/commande" class="btn solid">Voir mon offre <span class="arr">&rarr;</span></a>
          </div>
          <div class="gift-tiers">
            <div class="gift-tier">
              <span class="gift-amount">1 500 TND+</span>
              <strong>Carte</strong>
              <p>Invitation carte digitale offerte, prête à partager.</p>
            </div>
            <div class="gift-tier featured">
              <span class="tier-ribbon">Le plus choisi</span>
              <span class="gift-amount">3 000 TND+</span>
              <strong>Vidéo</strong>
              <p>Invitation vidéo animée offerte pour surprendre vos invités.</p>
            </div>
            <div class="gift-tier">
              <span class="gift-amount">4 500 TND+</span>
              <strong>Site web</strong>
              <p>Invitation site web personnalisée avec tous vos détails.</p>
            </div>
          </div>
        </div>
      </section>

      <section class="how reveal">
        <div class="how-left">
          <p class="kicker">Comment ça marche</p>
          <h2>Trois étapes. Zéro confusion.</h2>
          <p class="lead">Une expérience pensée pour les couples tunisiens qui veulent organiser leur mariage en toute sérénité, sans dépasser leur budget.</p>
          <a routerLink="/suppliers" class="link-more">Commencer mon budget <span>&rarr;</span></a>
        </div>
        <div class="steps">
          <div class="step">
            <div class="step-num">01</div>
            <div>
              <h3>Définissez votre budget</h3>
              <p>Indiquez votre budget total et le nombre d'invités. On calcule ce qui est réaliste pour vous.</p>
            </div>
          </div>
          <div class="step">
            <div class="step-num">02</div>
            <div>
              <h3>Comparez les offres</h3>
              <p>Parcourez toutes les catégories disponibles, comparez les tarifs par personne et les forfaits fixes.</p>
            </div>
          </div>
          <div class="step">
            <div class="step-num">03</div>
            <div>
              <h3>Composez votre mariage</h3>
              <p>Choisissez les offres qui rentrent dans votre budget, suivez vos demandes et recevez votre cadeau.</p>
            </div>
          </div>
        </div>
      </section>

      <section class="faq reveal">
        <div class="faq-head">
          <p class="kicker center">Questions fréquentes</p>
          <h2>Tout savoir avant de commencer</h2>
        </div>
        <div class="faq-list">
          <details class="faq-item" open>
            <summary>Dois-je créer un compte pour commander ?</summary>
            <p>Non. Vous composez votre sélection librement, indiquez votre nom et votre téléphone, puis vous recevez un code de suivi pour suivre l'état de chaque demande.</p>
          </details>
          <details class="faq-item">
            <summary>Comment les recommandations de budget sont-elles calculées ?</summary>
            <p>À partir de votre budget, du nombre d'invités et des catégories que vous choisissez, e-wed combine les tarifs par personne (multipliés par vos invités) et les forfaits à prix fixe pour vous proposer toutes les compositions qui respectent votre enveloppe.</p>
          </details>
          <details class="faq-item">
            <summary>Comment fonctionne l'invitation digitale offerte ?</summary>
            <p>Elle est offerte selon le montant de votre commande confirmée : format carte dès 1 500 TND, format vidéo dès 3 000 TND et format site web dès 4 500 TND.</p>
          </details>
          <details class="faq-item">
            <summary>Comment suivre ma commande après l'envoi ?</summary>
            <p>Rendez-vous sur « Suivi commande » et saisissez votre code de suivi ainsi que votre numéro de téléphone pour consulter le statut et les messages du prestataire.</p>
          </details>
        </div>
      </section>

      <section class="cta-band reveal">
        <div>
          <p class="kicker">Prêt à commencer ?</p>
          <h2>Votre mariage mérite une organisation à la hauteur.</h2>
        </div>
        <div class="cta-actions">
          <a routerLink="/suppliers" class="btn solid light">Découvrir les catégories <span class="arr">&rarr;</span></a>
          <a routerLink="/suivi-commande" class="btn glass-dark">Suivre ma commande</a>
        </div>
      </section>

      <footer class="footer">
        <div class="footer-grid">
          <div class="footer-brand">
            <div class="brand"><span class="brand-mark">eW</span><span class="brand-name">e-wed</span></div>
            <p class="footer-tagline">Planifiez mieux. Célébrez plus.</p>
            <p class="footer-desc">La plateforme tunisienne pour trouver vos prestataires, maîtriser votre budget et composer un mariage qui vous ressemble.</p>
          </div>
          <div class="footer-col">
            <h4>Explorer</h4>
            <a routerLink="/suppliers">Tous les prestataires</a>
            <a routerLink="/commande">Ma commande</a>
            <a routerLink="/suivi-commande">Suivre ma commande</a>
          </div>
          <div class="footer-col">
            <h4>Prestataires</h4>
            <a routerLink="/login">Espace professionnel</a>
            <a routerLink="/login">Se connecter</a>
            <a *ngFor="let c of categories.slice(0, 2)" [routerLink]="['/suppliers']" [queryParams]="{ category: c.name }">{{ c.label }}</a>
          </div>
        </div>
        <div class="footer-bottom">
          <span>&copy; {{ year }} e-wed. Tous droits réservés.</span>
          <span>Conçu avec soin en Tunisie</span>
        </div>
      </footer>
    </div>
  `,
  styles: [`:host{display:block}.page{min-height:100vh;background:var(--cream);color:var(--ink);font-family:var(--font-sans);position:relative;overflow-x:hidden}.ambient{position:absolute;top:-120px;right:-10vw;width:68vw;height:62vw;max-width:980px;max-height:880px;pointer-events:none;background:radial-gradient(circle at 68% 28%,rgba(185,141,71,.15),transparent 56%),radial-gradient(circle at 28% 62%,rgba(31,77,58,.10),transparent 62%);z-index:0}.ambient::after{content:'';position:absolute;top:115vh;left:-20vw;width:48vw;height:48vw;border-radius:50%;background:radial-gradient(circle,rgba(185,141,71,.07),transparent 65%)}.hero,.perks,.categories,.gift-wrap,.how,.faq,.cta-band,.footer{position:relative;z-index:1}.btn{display:inline-flex;align-items:center;justify-content:center;gap:.55rem;padding:.95rem 1.6rem;border-radius:999px;text-decoration:none;font-family:var(--font-sans);font-weight:700;font-size:.92rem;border:1px solid transparent;cursor:pointer;transition:transform .22s cubic-bezier(.2,.7,.2,1),box-shadow .22s,background .22s,border-color .22s}.btn .arr{display:inline-block;transition:transform .22s ease}.btn:hover{transform:translateY(-2px)}.btn:hover .arr{transform:translateX(4px)}.btn.solid{background:linear-gradient(135deg,#2f6a52,#173b2c);color:#f8f5ef;box-shadow:0 14px 32px rgba(31,77,58,.24),inset 0 1px 0 rgba(255,255,255,.14)}.btn.solid:hover{box-shadow:0 18px 38px rgba(31,77,58,.30),inset 0 1px 0 rgba(255,255,255,.18)}.btn.ghost{background:rgba(255,255,255,.72);color:var(--forest);border-color:rgba(31,77,58,.2);backdrop-filter:blur(8px)}.btn.ghost:hover{background:#fff;border-color:var(--forest);box-shadow:0 10px 26px rgba(28,25,23,.06)}.cart-pill{display:inline-grid;place-items:center;min-width:22px;height:22px;padding:0 .35rem;border-radius:999px;background:var(--forest);color:#fff;font-size:.75rem}.btn.solid.light{background:#fffdf8;color:var(--forest-deep);box-shadow:0 12px 28px rgba(0,0,0,.14)}.btn.glass-dark{background:rgba(255,255,255,.1);color:#f6f1e8;border-color:rgba(255,255,255,.24)}.btn.glass-dark:hover{background:rgba(255,255,255,.18);border-color:rgba(255,255,255,.4)}.btn.full{width:100%;margin-top:1.25rem}.hero{display:grid;grid-template-columns:1.08fr .92fr;gap:3.5rem;padding:4.5rem 6vw 3.5rem;align-items:center;max-width:1480px;margin:0 auto}.hero-left{animation:rise .7s cubic-bezier(.2,.7,.2,1)both}.hero-right{animation:rise .8s .12s cubic-bezier(.2,.7,.2,1)both}.badge{display:inline-flex;align-items:center;gap:.55rem;padding:.42rem .9rem;border-radius:999px;background:rgba(255,255,255,.8);border:1px solid var(--line);color:var(--gold);font-size:.72rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin:0 0 1.4rem;box-shadow:0 6px 18px rgba(28,25,23,.03)}.badge-dot{width:7px;height:7px;border-radius:50%;background:var(--gold-bright);box-shadow:0 0 0 4px rgba(185,141,71,.16)}h1{font-family:var(--font-serif);font-weight:600;font-size:clamp(2.9rem,5.6vw,5.1rem);line-height:1.02;margin:0 0 1.35rem;letter-spacing:-.025em;color:#1c1917}.accent{color:var(--forest);font-style:italic;background:linear-gradient(110deg,#1f4d3a 20%,#5d7c3a 70%,#9a7332);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}.lead{font-family:var(--font-sans);font-size:1.06rem;line-height:1.8;color:var(--muted);max-width:580px;margin:0}.hero-actions{display:flex;gap:.85rem;margin-top:2.1rem;flex-wrap:wrap}.trust{display:flex;align-items:center;gap:1.6rem;margin-top:2.6rem;flex-wrap:wrap}.trust-item{display:flex;align-items:baseline;gap:.5rem;font-family:var(--font-sans)}.trust-item strong{font-family:var(--font-serif);font-size:1.65rem;font-weight:700;color:var(--forest)}.trust-item span{font-size:.82rem;color:var(--soft)}.sep{width:1px;height:26px;background:#ddd5c8}.planner-card{background:rgba(255,255,255,.94);border:1px solid rgba(232,225,214,.95);border-radius:30px;padding:2.1rem;box-shadow:0 32px 80px rgba(23,59,44,.11),0 4px 16px rgba(28,25,23,.04);max-width:500px;margin-left:auto;position:relative;overflow:hidden;backdrop-filter:blur(10px)}.planner-card::before{content:'';position:absolute;top:0;left:0;right:0;height:4px;background:linear-gradient(90deg,#1f4d3a,#b98d47 50%,#2f6a52)}.planner-head{display:flex;align-items:center;gap:.6rem;margin-bottom:1.1rem;font-family:var(--font-sans);font-size:.8rem;color:var(--soft)}.planner-head p{margin:0;font-weight:600}.planner-dot{width:8px;height:8px;background:#5f9468;border-radius:50%;box-shadow:0 0 0 4px rgba(95,148,104,.16)}.planner-pill{margin-left:auto;background:var(--gold-tint);color:var(--gold);border:1px solid var(--gold-line);font-size:.68rem;font-weight:800;padding:.22rem .6rem;border-radius:999px;letter-spacing:.05em;text-transform:uppercase}.planner-card h3{margin:0 0 1.4rem;font-family:var(--font-serif);font-weight:600;font-size:1.85rem;line-height:1.15;letter-spacing:-.015em;color:var(--ink)}.field{margin-bottom:1rem}.field label{display:block;font-family:var(--font-sans);font-size:.82rem;font-weight:700;color:#44403c;margin-bottom:.45rem}.input-wrap{display:flex;align-items:center;border:1px solid #dcd6cc;border-radius:14px;background:#fcfaf7;overflow:hidden;transition:border-color .18s,box-shadow .18s,background .18s}.input-wrap:focus-within{border-color:var(--forest);background:#fff;box-shadow:0 0 0 4px rgba(31,77,58,.10)}.input-wrap input{flex:1;padding:.88rem 1rem;border:0;background:transparent;font:inherit;font-family:var(--font-sans);font-size:1.05rem;font-weight:600;color:var(--ink);min-width:0;outline:none}.unit{padding:0 1rem;font-family:var(--font-sans);font-size:.8rem;color:var(--soft);font-weight:700}.chips{display:flex;gap:.45rem;flex-wrap:wrap;margin-top:.6rem}.chip{padding:.32rem .7rem;border-radius:999px;font-size:.75rem;font-weight:600;border:1px solid var(--line);background:#fff;color:var(--muted);cursor:pointer;transition:all .18s ease}.chip:hover{border-color:var(--gold-bright);color:var(--gold)}.chip.active{background:var(--forest-tint);border-color:var(--forest);color:var(--forest)}.result{margin-top:1.15rem;padding:1rem 1.15rem;background:linear-gradient(135deg,#f1f7ee,#f8fbf5);border-radius:16px;border:1px solid #d7e4d1;animation:fadeIn .25s ease-out}.result-row{display:flex;justify-content:space-between;gap:1rem;align-items:center;font-family:var(--font-sans)}.result-row span{color:var(--muted);font-size:.88rem;font-weight:600}.result-row strong{color:var(--forest);font-size:1.35rem;font-weight:800}.result-note{margin:.45rem 0 0;font-family:var(--font-sans);font-size:.78rem;color:#5f6b5d;line-height:1.5}.micro-note{text-align:center;font-size:.76rem;color:var(--soft);margin:.75rem 0 0}.perks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1.25rem;padding:0 6vw 3.5rem;max-width:1480px;margin:0 auto}.perk{display:flex;gap:1rem;align-items:flex-start;background:rgba(255,255,255,.78);border:1px solid var(--line);border-radius:22px;padding:1.35rem 1.45rem;box-shadow:0 10px 28px rgba(28,25,23,.03);transition:transform .22s,box-shadow .22s,border-color .22s}.perk:hover{transform:translateY(-3px);box-shadow:0 16px 36px rgba(31,77,58,.08);border-color:#d8e2d1}.perk-num{font-family:var(--font-serif);font-size:1.5rem;font-weight:700;font-style:italic;color:var(--gold-bright);line-height:1;padding-top:.2rem}.perk h3{margin:0 0 .3rem;font-family:var(--font-serif);font-size:1.32rem;font-weight:600;color:var(--ink)}.perk p{margin:0;font-size:.86rem;line-height:1.65;color:var(--muted)}.categories{padding:2.5rem 6vw 4.5rem;max-width:1480px;margin:0 auto}.kicker{font-family:var(--font-sans);font-size:.73rem;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:var(--gold);margin:0 0 1rem;display:flex;align-items:center;gap:.6rem}.kicker::before{content:'';width:24px;height:2px;background:var(--gold-bright);border-radius:2px;display:inline-block}.kicker.center{justify-content:center}.kicker.center::after{content:'';width:24px;height:2px;background:var(--gold-bright);border-radius:2px;display:inline-block}h2{font-family:var(--font-serif);font-weight:600;font-size:clamp(2.1rem,3.8vw,3.2rem);line-height:1.1;margin:0 0 1rem;letter-spacing:-.02em}.categories h2,.faq h2{text-align:center}.section-sub{text-align:center;color:var(--muted);max-width:560px;margin:0 auto 2.4rem;font-size:.98rem;line-height:1.7}.cat-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1.1rem}.cat{position:relative;display:flex;flex-direction:column;background:#fff;border:1px solid var(--line);border-radius:22px;padding:1.8rem 1.5rem;text-decoration:none;color:inherit;box-shadow:0 6px 20px rgba(28,25,23,.03);overflow:hidden;transition:transform .24s cubic-bezier(.2,.7,.2,1),box-shadow .24s,border-color .24s}.cat::before{content:'';position:absolute;inset:0 0 auto;height:3px;background:linear-gradient(90deg,var(--forest),var(--gold-bright));transform:scaleX(0);transform-origin:left;transition:transform .3s ease}.cat:hover{transform:translateY(-6px);box-shadow:0 20px 44px rgba(31,77,58,.11);border-color:#c4d2bb}.cat:hover::before{transform:scaleX(1)}.cat-icon{width:48px;height:48px;margin-bottom:1.1rem;border-radius:12px;background:var(--forest-tint);color:var(--forest);display:grid;place-items:center;font-family:var(--font-serif);font-size:1.05rem;font-weight:700;transition:background .22s,color .22s,transform .22s}.cat:hover .cat-icon{background:var(--forest);color:#fff;transform:scale(1.05)}.cat-arrow{position:absolute;top:1.35rem;right:1.15rem;color:var(--gold-bright);font-size:1.1rem;opacity:0;transform:translateX(-6px);transition:opacity .22s,transform .22s}.cat:hover .cat-arrow{opacity:1;transform:none}.cat-name{font-family:var(--font-serif);font-size:1.25rem;font-weight:600;color:var(--ink);line-height:1.2;margin-bottom:.3rem}.cat-tag{font-family:var(--font-sans);font-size:.78rem;color:var(--soft);line-height:1.45}.gift-wrap{padding:0 6vw 4rem;max-width:1480px;margin:0 auto}.gift-offer{display:grid;grid-template-columns:1fr 1.15fr;gap:2.5rem;padding:3.2rem;border-radius:32px;background:linear-gradient(135deg,#fffdf7,#faf2df 58%,#f3f8f0);border:1px solid var(--gold-line);box-shadow:0 24px 60px rgba(138,106,61,.08);align-items:center;position:relative;overflow:hidden}.gift-offer::after{content:'';position:absolute;width:360px;height:360px;right:-120px;top:-120px;border-radius:50%;background:radial-gradient(circle,rgba(185,141,71,.14),transparent 68%);pointer-events:none}.gift-copy{position:relative;z-index:1}.gift-copy h2{margin:0 0 1rem}.gift-copy .lead{margin-bottom:1.6rem;font-size:1rem}.gift-tiers{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1rem;position:relative;z-index:1}.gift-tier{background:#fff;border:1px solid rgba(234,216,173,.8);border-radius:22px;padding:1.5rem 1.2rem;box-shadow:0 10px 28px rgba(124,86,8,.05);transition:transform .24s,box-shadow .24s;position:relative;display:flex;flex-direction:column;align-items:flex-start}.gift-tier:hover{transform:translateY(-5px);box-shadow:0 18px 38px rgba(124,86,8,.1)}.gift-tier.featured{background:linear-gradient(155deg,#285b45,#173b2c);border-color:#173b2c;color:#f8f5ef;box-shadow:0 20px 44px rgba(23,59,44,.24);transform:translateY(-8px)}.gift-tier.featured:hover{transform:translateY(-12px)}.tier-ribbon{position:absolute;top:-11px;right:14px;background:linear-gradient(120deg,#e8c98a,#c79a45);color:#2d2110;font-size:.64rem;font-weight:800;text-transform:uppercase;letter-spacing:.08em;padding:.25rem .6rem;border-radius:999px;box-shadow:0 4px 10px rgba(0,0,0,.12)}.gift-amount{display:inline-block;font-family:var(--font-sans);font-size:.72rem;font-weight:800;letter-spacing:.06em;color:#7c5608;background:#f9efd2;padding:.3rem .6rem;border-radius:999px;margin-bottom:.85rem}.gift-tier.featured .gift-amount{background:rgba(232,201,138,.18);color:#f2d59b}.gift-tier strong{display:block;font-family:var(--font-serif);font-size:1.65rem;font-weight:600;color:var(--ink);margin-bottom:.4rem}.gift-tier.featured strong{color:#fffdf8}.gift-tier p{margin:0;color:var(--muted);font-family:var(--font-sans);font-size:.83rem;line-height:1.6}.gift-tier.featured p{color:rgba(248,245,239,.82)}.how{display:grid;grid-template-columns:.92fr 1.08fr;gap:3.5rem;padding:4rem 6vw 4.5rem;border-top:1px solid var(--line);align-items:start;max-width:1480px;margin:0 auto}.how h2{text-align:left;margin-bottom:1rem}.link-more{display:inline-flex;align-items:center;gap:.5rem;margin-top:1.5rem;color:var(--forest);font-weight:700;font-size:.92rem;text-decoration:none;border-bottom:1px solid rgba(31,77,58,.3);padding-bottom:.2rem;transition:gap .2s,color .2s}.link-more:hover{gap:.8rem;color:var(--forest-deep)}.steps{display:grid;gap:1rem}.step{display:flex;gap:1.25rem;padding:1.35rem 1.4rem;background:#fff;border:1px solid var(--line);border-radius:20px;box-shadow:0 6px 20px rgba(28,25,23,.025);transition:transform .2s,border-color .2s,box-shadow .2s}.step:hover{transform:translateX(4px);border-color:#c9d6c2;box-shadow:0 12px 28px rgba(31,77,58,.07)}.step-num{width:46px;height:46px;display:grid;place-items:center;border-radius:14px;background:linear-gradient(135deg,var(--forest-tint),#e4efe0);font-family:var(--font-serif);font-size:1.2rem;font-weight:700;color:var(--forest);flex-shrink:0}.step h3{margin:0 0 .35rem;font-family:var(--font-serif);font-weight:600;font-size:1.38rem;letter-spacing:-.01em}.step p{margin:0;font-family:var(--font-sans);color:var(--muted);line-height:1.7;font-size:.92rem}.faq{padding:3rem 6vw 4rem;max-width:980px;margin:0 auto}.faq-list{display:grid;gap:.85rem;margin-top:1.6rem}.faq-item{background:#fff;border:1px solid var(--line);border-radius:18px;padding:1.15rem 1.4rem;box-shadow:0 4px 16px rgba(28,25,23,.025);transition:border-color .2s,box-shadow .2s}.faq-item[open]{border-color:#cbd9c4;box-shadow:0 12px 30px rgba(31,77,58,.06)}.faq-item summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;gap:1rem;font-family:var(--font-serif);font-size:1.25rem;font-weight:600;color:var(--ink)}.faq-item summary::-webkit-details-marker{display:none}.faq-item summary::after{content:'+';font-family:var(--font-sans);font-size:1.3rem;font-weight:500;color:var(--gold);width:28px;height:28px;display:grid;place-items:center;border-radius:50%;background:var(--gold-tint);flex-shrink:0;transition:background .2s}.faq-item[open] summary::after{content:'–';background:var(--forest-tint);color:var(--forest)}.faq-item p{margin:.85rem 0 0;color:var(--muted);font-size:.92rem;line-height:1.75;max-width:820px}.cta-band{width:calc(100% - 12vw);max-width:1240px;margin:0 auto 4rem;padding:3.4rem 3.8rem;background:radial-gradient(circle at 88% 15%,rgba(232,201,138,.2),transparent 45%),linear-gradient(120deg,#132e22,#1f4d3a 65%,#2b6149);border-radius:32px;display:flex;justify-content:space-between;align-items:center;gap:2rem;color:#f6f1e8;box-shadow:0 24px 56px rgba(23,59,44,.22);position:relative;overflow:hidden}.cta-band h2{text-align:left;margin:0;max-width:720px;color:#fbf8f4;font-size:clamp(2rem,3.4vw,3rem)}.cta-band .kicker{color:#e8c98a}.cta-band .kicker::before{background:#e8c98a}.cta-actions{display:flex;gap:.75rem;flex-wrap:wrap;flex-shrink:0}.footer{background:#f5f1e9;border-top:1px solid var(--line);padding:3.5rem 6vw 1.6rem}.footer-grid{max-width:1320px;margin:0 auto;display:grid;grid-template-columns:1.6fr 1fr 1fr;gap:2.5rem}.brand{display:flex;align-items:center;gap:.65rem}.brand-mark{width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,#2f6a52,#173b2c);color:#f7eed8;display:grid;place-items:center;font-family:var(--font-serif);font-size:.9rem;font-weight:700;box-shadow:0 8px 18px rgba(23,59,44,.2)}.brand-name{font-family:var(--font-serif);font-size:1.75rem;font-weight:700;letter-spacing:-.02em;color:var(--forest-deep)}.footer-tagline{margin:.85rem 0 .35rem;font-family:var(--font-serif);font-size:1.25rem;font-style:italic;color:var(--gold)}.footer-desc{margin:0;max-width:400px;color:var(--muted);font-size:.88rem;line-height:1.7}.footer-col{display:flex;flex-direction:column;gap:.55rem}.footer-col h4{margin:0 0 .5rem;font-family:var(--font-sans);font-size:.75rem;font-weight:800;text-transform:uppercase;letter-spacing:.12em;color:var(--gold)}.footer-col a{color:var(--muted);text-decoration:none;font-size:.9rem;width:fit-content;transition:color .18s,transform .18s}.footer-col a:hover{color:var(--forest);transform:translateX(3px)}.footer-bottom{max-width:1320px;margin:2.5rem auto 0;padding-top:1.25rem;border-top:1px solid #e3dcd0;display:flex;justify-content:space-between;gap:1rem;flex-wrap:wrap;color:var(--soft);font-size:.8rem}.reveal{opacity:0;transform:translateY(22px);transition:opacity .7s ease,transform .7s cubic-bezier(.2,.7,.2,1)}.reveal.in{opacity:1;transform:none}@keyframes rise{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}@keyframes fadeIn{from{opacity:0}to{opacity:1}}@media (prefers-reduced-motion:reduce){.reveal{opacity:1 !important;transform:none !important;transition:none !important}.hero-left,.hero-right{animation:none !important}}@media (max-width:1100px){.gift-offer{grid-template-columns:1fr;padding:2.5rem}.perks{grid-template-columns:1fr}.cta-band{flex-direction:column;align-items:flex-start;padding:2.5rem}}@media (max-width:860px){.cat-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.hero,.how{grid-template-columns:1fr;gap:2.2rem}.hero{padding-top:2.8rem}.planner-card{max-width:none;margin-left:0}.how{padding-top:2.5rem;padding-bottom:2.5rem}}@media (max-width:640px){.cat-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:.8rem}.cat{padding:1.1rem .95rem;border-radius:18px}.cat-name{font-size:1.1rem}.gift-offer{padding:1.8rem 1.3rem;border-radius:24px}.gift-tiers{grid-template-columns:1fr}.gift-tier.featured{transform:none}.gift-tier.featured:hover{transform:translateY(-4px)}.cta-band{width:calc(100% - 8vw);margin:0 auto 2.5rem;padding:2rem 1.6rem;border-radius:24px}.cta-actions{width:100%}.cta-actions .btn{width:100%}.footer-grid{grid-template-columns:1fr;gap:1.8rem}.trust{gap:1rem}.sep{display:none}}.sel-cat{width:100%;padding:.8rem 1rem;border:1px solid #dcd6cc;border-radius:14px;background:#fcfaf7;font:inherit;font-size:.92rem;color:var(--ink)}.pick-list{display:flex;flex-wrap:wrap;gap:.35rem;margin-top:.5rem}.pick-chip{display:inline-flex;align-items:center;gap:.35rem;background:var(--forest-tint);color:var(--forest);border-radius:999px;padding:.25rem .65rem;font-size:.75rem;font-weight:700}.pick-chip button{border:0;background:none;color:inherit;cursor:pointer;font-size:.95rem;line-height:1;padding:0}.pick-tools{display:flex;gap:.8rem;margin-top:.45rem}.pick-tools button{border:0;background:none;color:var(--forest);font-size:.74rem;font-weight:700;cursor:pointer;padding:0;text-decoration:underline}.mini-hint{font-size:.74rem;color:var(--soft);margin:.4rem 0 0}.cat-icon.has-logo,.cat:hover .cat-icon.has-logo{background:#fff;border:1px solid var(--line);overflow:hidden}.cat-icon img{width:100%;height:100%;object-fit:contain;padding:4px;box-sizing:border-box}`]
})
export class LandingPageComponent implements AfterViewInit, OnInit, OnDestroy {
  budget = 15000;
  guests = 200;
  budgetPresets = [10000, 15000, 20000, 30000];
  readonly year = new Date().getFullYear();
  private observer: IntersectionObserver | null = null;
  private catSub: Subscription | null = null;

  categoryToAdd = '';
  selectedCategories: string[] = [];

  get availableCategoryOptions(): string[] {
    return this.categories.map((c) => c.name).filter((n) => !this.selectedCategories.includes(n));
  }

  perks = [
    { num: 'I', title: 'Budget maîtrisé', text: 'Comparez le prix par invité et découvrez des compositions adaptées à votre enveloppe, sans mauvaise surprise.' },
    { num: 'II', title: 'Choix transparents', text: 'Offres détaillées, disponibilités par date et informations claires pour décider sereinement, sans engagement.' },
    { num: 'III', title: 'Cadeau invitation', text: 'Votre commande confirmée vous offre une invitation digitale élégante : carte, vidéo ou site web.' },
  ];

  categories: { icon: string; name: string; label: string; tag: string; logoUrl: string }[] = [];

  constructor(private router: Router, private host: ElementRef<HTMLElement>, public cart: CartService, private api: SmartLifeApiService) {}

  ngOnInit(): void {
    this.catSub = this.api.getSupplierCategories().subscribe({
      next: (cats) => {
        this.categories = (cats || []).map((c, i) => ({
          icon: String(i + 1).padStart(2, '0'),
          name: c.name,
          label: c.name,
          tag: c.pricing_mode === 'flat' ? 'Prix fixe par forfait' : 'Prix par personne',
          logoUrl: c.logo_url ? resolveImageUrl(c.logo_url) : '',
        }));
        this.selectedCategories = this.selectedCategories.filter((n) => this.categories.some((c) => c.name === n));
      },
      error: () => {},
    });
  }

  addPlannerCategory(name: string): void {
    const value = (name || '').trim();
    if (value && !this.selectedCategories.includes(value)) this.selectedCategories = [...this.selectedCategories, value];
    this.categoryToAdd = '';
  }

  removePlannerCategory(name: string): void {
    this.selectedCategories = this.selectedCategories.filter((c) => c !== name);
  }

  selectAllPlannerCategories(): void {
    this.selectedCategories = this.categories.map((c) => c.name);
  }

  clearPlannerCategories(): void {
    this.selectedCategories = [];
  }

  ngAfterViewInit(): void {
    const els = Array.from(this.host.nativeElement.querySelectorAll('.reveal')) as HTMLElement[];
    const reduced = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof IntersectionObserver === 'undefined') {
      els.forEach((el) => el.classList.add('in'));
      return;
    }
    this.observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          this.observer?.unobserve(entry.target);
        }
      }
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    els.forEach((el) => this.observer?.observe(el));
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.catSub?.unsubscribe();
  }

  goSearch(): void {
    const budget = Number(this.budget) > 0 ? Number(this.budget) : null;
    const guests = Number(this.guests) > 0 ? Number(this.guests) : 100;
    this.router.navigate(['/suppliers'], { queryParams: { budget, guests, cats: this.selectedCategories.length ? this.selectedCategories.join(',') : null } });
  }
}
