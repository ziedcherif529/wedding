import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-public-nav',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <header class="nav">
      <a class="brand" routerLink="/">
        <span class="brand-mark">eW</span>
        <span class="brand-name">e-wed</span>
      </a>
      <nav class="links">
        <a *ngFor="let c of categories" [routerLink]="['/suppliers']" [queryParams]="{ category: c.name }">{{ c.label }}</a>
        <a routerLink="/suivi-commande" class="track-link">Suivi commande</a>
        <a routerLink="/suivi-commande" [queryParams]="{ gift: '1' }" class="gift-link" title="Cadeau offert avec chaque commande">Cadeau : e-invitation</a>
        <a routerLink="/commande" class="order-link">Ma commande <span>{{ cart.count() }}</span></a>
        <a routerLink="/login" class="pro-link">Espace pro</a>
      </nav>
    </header>
  `,
  styles: [`
    :host { display: block; }
    .nav { display:flex; justify-content:space-between; align-items:center; padding:.9rem 6vw; background:rgba(251,248,244,.94); backdrop-filter:blur(10px); border-bottom:1px solid rgba(28,25,23,.07); position:sticky; top:0; z-index:30; gap:1rem; flex-wrap:wrap; }
    .brand { display:flex; align-items:center; gap:.6rem; text-decoration:none; color:#1c1917; }
    .brand-mark { width:38px; height:38px; border-radius:12px; background:#1f4d3a; color:#f6f1e8; display:grid; place-items:center; font-size:.82rem; font-weight:800; font-family:Inter,system-ui,sans-serif; }
    .brand-name { font-size:1.35rem; font-weight:800; font-family:Inter,system-ui,sans-serif; letter-spacing:-.03em; }
    .links { display:flex; gap:.85rem; align-items:center; flex-wrap:wrap; }
    .links a { color:#44403c; text-decoration:none; font-family:Inter,system-ui,sans-serif; font-size:.84rem; font-weight:600; padding:.45rem .6rem; border-radius:999px; white-space:nowrap; }
    .links a:hover { background:#f0ece5; color:#1f4d3a; }
    .gift-link { background:linear-gradient(120deg,#fbf1d9,#f7e6b8); color:#7c5608 !important; border:1px solid #e6cf94; font-weight:800 !important; }
    .order-link { background:#e8f0e4; color:#1f4d3a !important; }
    .order-link span { display:inline-grid; place-items:center; min-width:20px; height:20px; padding:0 .35rem; margin-left:.25rem; border-radius:999px; background:#1f4d3a; color:#fff; font-size:.75rem; }
    .pro-link { border:1px solid rgba(31,77,58,.25); color:#1f4d3a !important; }
    @media (max-width: 760px) { .nav { padding:.8rem 4vw; } .links { gap:.4rem; } .links a { font-size:.78rem; padding:.4rem .5rem; } }
  `]
})
export class PublicNavComponent {
  categories = [
    { label: 'Maquillage', name: 'Maquillage' },
    { label: 'Bijoux & or', name: 'Bijoux & or' },
    { label: 'Salle / espace', name: 'Salle / espace' },
    { label: 'Serveurs', name: 'Serveurs' },
    { label: 'Hlou & salé', name: 'Hlou & salé' },
    { label: 'Photo & vidéo', name: 'Photo & vidéo' },
  ];

  constructor(public cart: CartService) {}
}
