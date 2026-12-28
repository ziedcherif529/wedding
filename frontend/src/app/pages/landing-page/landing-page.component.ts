import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { InvitationPromoComponent } from '../../components/invitation-promo/invitation-promo.component';
import { PublicNavComponent } from '../../components/public-nav/public-nav.component';

@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PublicNavComponent, InvitationPromoComponent],
  template: `
    <div class="page">
      <app-public-nav></app-public-nav>

      <section class="hero">
        <div class="hero-left">
          <p class="kicker">Planification de mariage en Tunisie</p>
          <h1>Le mariage de vos reves,<br><span class="accent">au bon prix.</span></h1>
          <p class="lead">e-wed reunit les meilleurs prestataires, calcule ce que votre budget peut offrir par invite, et vous aide a organiser chaque detail sans stress.</p>
          <div class="hero-actions">
            <a routerLink="/suppliers" class="btn solid">Explorer les categories</a>
            <a routerLink="/commande" class="btn ghost">Voir ma commande</a>
          </div>
          <div class="trust">
            <div class="trust-item"><strong>+10</strong><span>categories</span></div>
            <div class="sep"></div>
            <div class="trust-item"><strong>TND</strong><span>prix par personne</span></div>
            <div class="sep"></div>
            <div class="trust-item"><strong>100%</strong><span>personnalise</span></div>
          </div>
        </div>

        <div class="hero-right">
          <div class="planner-card">
            <div class="planner-head">
              <span class="planner-dot"></span>
              <p>Simulateur rapide</p>
            </div>
            <h3>Qu'est-ce que je peux avoir ?</h3>
            <div class="field">
              <label>Votre budget</label>
              <div class="input-wrap">
                <input type="number" [(ngModel)]="budget" min="0" placeholder="15000">
                <span class="unit">TND</span>
              </div>
            </div>
            <div class="field">
              <label>Nombre d'invites</label>
              <div class="input-wrap">
                <input type="number" [(ngModel)]="guests" min="1" placeholder="200">
                <span class="unit">pers.</span>
              </div>
            </div>
            <div class="result" *ngIf="budget && guests">
              <div class="result-row">
                <span>Budget par invite</span>
                <strong>{{ (budget / guests) | number:'1.0-2' }} TND</strong>
              </div>
              <p class="result-note">Decouvrez les offres compatibles dans chaque categorie.</p>
            </div>
            <button class="btn solid full" (click)="goSearch()">Voir les offres compatibles</button>
          </div>
        </div>
      </section>

      <section class="categories">
        <p class="kicker center">Tout pour votre jour J</p>
        <h2>Choisissez votre categorie</h2>
        <div class="cat-grid">
          <a class="cat" *ngFor="let c of categories" [routerLink]="['/suppliers']" [queryParams]="{ category: c.name }">
            <span class="cat-icon">{{ c.icon }}</span>
            <span class="cat-name">{{ c.name }}</span>
          </a>
        </div>
      </section>

      <section class="gift-offer">
        <div class="gift-copy">
          <p class="kicker">Cadeau e-wed</p>
          <h2>Une invitation digitale offerte selon votre commande</h2>
          <p class="lead dark">Confirmez votre commande et recevez votre invitation en cadeau. Plus votre total est eleve, plus le format est premium.</p>
          <a routerLink="/commande" class="btn solid">Voir mon offre</a>
        </div>
        <div class="gift-tiers">
          <div class="gift-tier">
            <span class="gift-amount">1 500 TND+</span>
            <strong>Carte</strong>
            <p>Invitation carte digitale offerte.</p>
          </div>
          <div class="gift-tier featured">
            <span class="gift-amount">3 000 TND+</span>
            <strong>Video</strong>
            <p>Invitation video offerte.</p>
          </div>
          <div class="gift-tier">
            <span class="gift-amount">4 500 TND+</span>
            <strong>Site web</strong>
            <p>Invitation site web offerte.</p>
          </div>
        </div>
      </section>

      <section class="how">
        <div class="how-left">
          <p class="kicker">Comment ca marche</p>
          <h2>Trois etapes. Zero confusion.</h2>
          <p class="lead dark">Une experience pensee pour les couples tunisiens qui veulent organiser leur mariage avec clarte.</p>
        </div>
        <div class="steps">
          <div class="step">
            <div class="step-num">01</div>
            <div>
              <h3>Definissez votre budget</h3>
              <p>Indiquez votre budget total et le nombre d'invites. On calcule ce qui est realiste pour vous.</p>
            </div>
          </div>
          <div class="step">
            <div class="step-num">02</div>
            <div>
              <h3>Comparez les offres</h3>
              <p>Parcourez les offres par categorie : maquillage, bijoux & or, salle, serveurs, hlou & sale, photo & video.</p>
            </div>
          </div>
          <div class="step">
            <div class="step-num">03</div>
            <div>
              <h3>Composez votre mariage</h3>
              <p>Choisissez les offres qui rentrent dans votre budget et construisez un mariage qui vous ressemble.</p>
            </div>
          </div>
        </div>
      </section>

      <section class="cta-band">
        <div>
          <p class="kicker">Pret a commencer ?</p>
          <h2>Votre mariage merite une organisation a la hauteur.</h2>
        </div>
        <a routerLink="/suppliers" class="btn solid light">Decouvrir les categories</a>
      </section>

      <footer class="footer">
        <div class="brand"><span class="brand-mark">eW</span><span class="brand-name">e-wed</span></div>
        <p>Planifiez mieux. Celebrez plus.</p>
      </footer>
    </div>
  `,
  styles: [`
    :host { display:block; }
    .page { min-height:100vh; background:#fbf8f4; color:#1c1917; font-family: Georgia, 'Times New Roman', serif; }
    .nav, .hero, .categories, .how, .cta-band, .footer { padding-left:6vw; padding-right:6vw; }
    .nav { display:flex; justify-content:space-between; align-items:center; padding-top:1.25rem; padding-bottom:1.25rem; position:sticky; top:0; background:rgba(251,248,244,.92); backdrop-filter:blur(10px); z-index:20; border-bottom:1px solid rgba(28,25,23,.06); gap:1rem; }
    .brand { display:flex; align-items:center; gap:.7rem; text-decoration:none; color:inherit; }
    .brand-mark { width:40px; height:40px; border-radius:12px; background:#1f4d3a; color:#f6f1e8; display:grid; place-items:center; font-weight:800; font-size:.9rem; font-family: Inter, system-ui, sans-serif; letter-spacing:-.03em; }
    .brand-name { font-size:1.45rem; font-weight:700; letter-spacing:-.03em; font-family: Inter, system-ui, sans-serif; }
    .links { display:flex; align-items:center; gap:1rem; flex-wrap:wrap; }
    .links a:not(.btn) { text-decoration:none; color:#44403c; font-family: Inter, system-ui, sans-serif; font-size:.92rem; }
    .btn { display:inline-flex; align-items:center; justify-content:center; padding:.85rem 1.35rem; border-radius:999px; text-decoration:none; font-family: Inter, system-ui, sans-serif; font-weight:600; font-size:.92rem; border:1px solid transparent; cursor:pointer; transition:transform .15s, box-shadow .15s; }
    .btn:hover { transform:translateY(-1px); }
    .btn.solid { background:#1f4d3a; color:#f8f5ef; box-shadow:0 8px 24px rgba(31,77,58,.18); }
    .btn.ghost { background:transparent; color:#1f4d3a; border-color:rgba(31,77,58,.25); }
    .btn.ghost-dark { background:#1f4d3a; color:#fff; border-color:#1f4d3a; }
    .btn.solid.light { background:#f6f1e8; color:#1f4d3a; box-shadow:none; }
    .btn.full { width:100%; margin-top:1rem; }
    .hero { display:grid; grid-template-columns:1.1fr .9fr; gap:3rem; padding-top:4.5rem; padding-bottom:4rem; align-items:center; }
    .kicker { font-family: Inter, system-ui, sans-serif; font-size:.74rem; font-weight:700; letter-spacing:.16em; text-transform:uppercase; color:#8a6a3d; margin:0 0 1rem; }
    .kicker.center { text-align:center; }
    h1 { font-size:clamp(2.4rem,5.2vw,4.6rem); line-height:1.06; margin:0 0 1.25rem; letter-spacing:-.03em; font-weight:700; color:#1c1917; }
    .accent { color:#1f4d3a; font-style:italic; }
    .lead { font-family: Inter, system-ui, sans-serif; font-size:1.05rem; line-height:1.8; color:#57534e; max-width:600px; margin:0; }
    .lead.dark { color:#57534e; }
    .hero-actions { display:flex; gap:1rem; margin-top:2rem; flex-wrap:wrap; }
    .trust { display:flex; align-items:center; gap:1.5rem; margin-top:2.5rem; flex-wrap:wrap; }
    .trust-item { display:flex; align-items:baseline; gap:.5rem; font-family: Inter, system-ui, sans-serif; }
    .trust-item strong { font-size:1rem; color:#1f4d3a; }
    .trust-item span { font-size:.82rem; color:#78716c; text-transform:lowercase; }
    .sep { width:1px; height:28px; background:#d6d3d1; }
    .planner-card { background:#fff; border:1px solid #e7e0d6; border-radius:28px; padding:2rem; box-shadow:0 20px 60px rgba(28,25,23,.07); max-width:480px; margin-left:auto; }
    .planner-head { display:flex; align-items:center; gap:.6rem; margin-bottom:1.25rem; font-family: Inter, system-ui, sans-serif; font-size:.8rem; color:#78716c; }
    .planner-dot { width:8px; height:8px; background:#7c9a6d; border-radius:50%; box-shadow:0 0 0 4px rgba(124,154,109,.15); }
    .planner-card h3 { margin:0 0 1.5rem; font-size:1.6rem; line-height:1.2; letter-spacing:-.02em; }
    .field { margin-bottom:1rem; }
    .field label { display:block; font-family: Inter, system-ui, sans-serif; font-size:.82rem; font-weight:600; color:#44403c; margin-bottom:.45rem; }
    .input-wrap { display:flex; align-items:center; border:1px solid #d6d3d1; border-radius:14px; background:#fcfaf7; overflow:hidden; }
    .input-wrap input { flex:1; padding:.9rem 1rem; border:0; background:transparent; font:inherit; font-family: Inter, system-ui, sans-serif; font-size:1rem; color:#1c1917; min-width:0; outline:none; }
    .unit { padding:0 1rem; font-family: Inter, system-ui, sans-serif; font-size:.8rem; color:#78716c; font-weight:600; }
    .result { margin-top:1.25rem; padding:1rem 1.1rem; background:#f3f7f1; border-radius:16px; border:1px solid #dbe6d6; }
    .result-row { display:flex; justify-content:space-between; gap:1rem; align-items:center; font-family: Inter, system-ui, sans-serif; }
    .result-row span { color:#57534e; font-size:.9rem; }
    .result-row strong { color:#1f4d3a; font-size:1.2rem; }
    .result-note { margin:.55rem 0 0; font-family: Inter, system-ui, sans-serif; font-size:.78rem; color:#6b7280; }
    .categories { padding-top:2rem; padding-bottom:4.5rem; }
    .categories h2, .how h2, .cta-band h2 { font-size:clamp(1.8rem,3.5vw,3rem); line-height:1.15; margin:0 0 2rem; letter-spacing:-.02em; text-align:center; }
    .cat-grid { display:grid; grid-template-columns:repeat(5, minmax(0,1fr)); gap:1rem; }
    .cat { background:#fff; border:1px solid #ebe5db; border-radius:20px; padding:1.25rem 1rem; text-align:center; transition:transform .15s, box-shadow .15s; text-decoration:none; color:inherit; }
    .cat:hover { transform:translateY(-3px); box-shadow:0 10px 30px rgba(28,25,23,.06); }
    .cat-icon { display:block; font-size:1rem; margin-bottom:.7rem; font-family: Inter, system-ui, sans-serif; color:#1f4d3a; font-weight:800; }
    .cat-name { font-family: Inter, system-ui, sans-serif; font-size:.84rem; color:#44403c; font-weight:500; line-height:1.4; }
    .gift-offer { display:grid; grid-template-columns:1fr 1.1fr; gap:2rem; padding-top:4rem; padding-bottom:4rem; border-top:1px solid #e7e0d6; align-items:center; }
    .gift-copy h2 { margin:0 0 .8rem; font-size:clamp(1.8rem,3.5vw,3rem); line-height:1.08; letter-spacing:-.03em; }
    .gift-copy .lead { margin-bottom:1.2rem; }
    .gift-tiers { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:1rem; }
    .gift-tier { background:#fff; border:1px solid #e7e0d6; border-radius:20px; padding:1.25rem; box-shadow:0 8px 24px rgba(28,25,23,.04); }
    .gift-tier.featured { border-color:#d8c389; background:linear-gradient(180deg,#fffdf6,#fbf4df); }
    .gift-amount { display:inline-block; font-family:Inter,system-ui,sans-serif; font-size:.72rem; font-weight:800; letter-spacing:.08em; color:#7c5608; margin-bottom:.7rem; }
    .gift-tier strong { display:block; font-family:Inter,system-ui,sans-serif; font-size:1.2rem; color:#1c1917; margin-bottom:.35rem; }
    .gift-tier p { margin:0; color:#57534e; font-family:Inter,system-ui,sans-serif; font-size:.88rem; line-height:1.6; }
    .how { display:grid; grid-template-columns:.9fr 1.1fr; gap:3rem; padding-top:4.5rem; padding-bottom:4.5rem; border-top:1px solid #e7e0d6; border-bottom:1px solid #e7e0d6; align-items:start; }
    .how h2 { text-align:left; margin-bottom:1rem; }
    .steps { display:grid; gap:1.5rem; }
    .step { display:flex; gap:1.25rem; padding:1.25rem 0; border-bottom:1px solid #eae4da; }
    .step:last-child { border-bottom:0; padding-bottom:0; }
    .step-num { font-family: Inter, system-ui, sans-serif; font-size:.78rem; font-weight:700; color:#8a6a3d; letter-spacing:.08em; padding-top:.2rem; min-width:28px; }
    .step h3 { margin:0 0 .4rem; font-size:1.25rem; letter-spacing:-.01em; }
    .step p { margin:0; font-family: Inter, system-ui, sans-serif; color:#57534e; line-height:1.75; font-size:.92rem; }
    .cta-band { margin:0 6vw 4rem; padding:2.5rem 3rem; background:#e9e1d4; border-radius:30px; display:flex; justify-content:space-between; align-items:center; gap:2rem; }
    .cta-band h2 { text-align:left; margin:0; max-width:700px; }
    .cta-band .kicker { margin-bottom:.75rem; }
    .footer { padding-top:2rem; padding-bottom:2.5rem; display:flex; justify-content:space-between; align-items:center; gap:1rem; border-top:1px solid #e7e0d6; }
    .footer p { margin:0; font-family: Inter, system-ui, sans-serif; color:#78716c; font-size:.9rem; }
    @media (max-width: 1000px) { .cat-grid { grid-template-columns:repeat(3, minmax(0,1fr)); } .gift-tiers { grid-template-columns:1fr; } }
    @media (max-width: 860px) {
      .hero, .how, .gift-offer { grid-template-columns:1fr; }
      .planner-card { max-width:none; margin-left:0; }
      .cta-band { flex-direction:column; align-items:flex-start; margin:0 4vw 3rem; padding:2rem; }
      .nav { flex-wrap:wrap; }
    }
    @media (max-width: 560px) { .cat-grid { grid-template-columns:repeat(2, minmax(0,1fr)); } .trust { gap:1rem; } .sep { display:none; } .footer { flex-direction:column; align-items:flex-start; } }
  `]
})
export class LandingPageComponent {
  budget = 15000;
  guests = 200;
  categories = [
    { icon: '01', name: 'Maquillage' },
    { icon: '02', name: 'Bijoux & or' },
    { icon: '03', name: 'Salle / espace' },
    { icon: '04', name: 'Serveurs' },
    { icon: '05', name: 'Hlou & sale' },
    { icon: '06', name: 'Photo & video' },
    { icon: '07', name: 'Decoration' },
    { icon: '08', name: 'Fleuriste' },
    { icon: '09', name: 'Hammam & soins' },
    { icon: '10', name: 'Remise en forme' },
  ];
  constructor(private router: Router) {}
  goSearch(): void {
    this.router.navigate(['/suppliers'], { queryParams: { budget: this.budget, guests: this.guests } });
  }
}
