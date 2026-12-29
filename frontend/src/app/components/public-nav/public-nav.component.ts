import { CommonModule } from '@angular/common';
import { Component, HostListener } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-public-nav',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <header class="nav">
      <a class="brand" routerLink="/" (click)="menuOpen = false">
        <span class="brand-mark">eW</span>
        <span class="brand-name">e-wed</span>
      </a>
      <button type="button" class="toggle" [attr.aria-expanded]="menuOpen" aria-label="Menu" (click)="menuOpen = !menuOpen">
        <span></span><span></span><span></span>
      </button>
      <nav class="links" [class.open]="menuOpen">
        <a *ngFor="let c of categories" [routerLink]="['/suppliers']" [queryParams]="{ category: c.name }" (click)="menuOpen = false">{{ c.label }}</a>
        <div class="actions">
          <a routerLink="/suivi-commande" class="track-link" (click)="menuOpen = false">Suivi commande</a>
          <a routerLink="/commande" class="gift-link" title="Invitation offerte selon le montant de votre commande" (click)="menuOpen = false">Offre : e-invitation</a>
          <a routerLink="/commande" class="order-link" (click)="menuOpen = false">Ma commande <span>{{ cart.count() }}</span></a>
          <a routerLink="/login" class="pro-link" (click)="menuOpen = false">Espace pro</a>
        </div>
      </nav>
    </header>
  `,
  styles: [`
    :host { display: block; }
    .nav { display:flex; justify-content:space-between; align-items:center; padding:.8rem 6vw; background:rgba(251,248,244,.92); backdrop-filter:blur(14px); border-bottom:1px solid rgba(28,25,23,.07); box-shadow:0 4px 24px rgba(28,25,23,.03); position:sticky; top:0; z-index:30; gap:1rem; }
    .brand { display:flex; align-items:center; gap:.65rem; text-decoration:none; color:var(--ink); flex-shrink:0; }
    .brand-mark { width:38px; height:38px; border-radius:12px; background:linear-gradient(135deg,#2f6a52,#1f4d3a); color:#f6f1e8; display:grid; place-items:center; font-size:.82rem; font-weight:800; font-family:var(--font-sans); box-shadow:0 6px 16px rgba(31,77,58,.22); }
    .brand-name { font-size:1.35rem; font-weight:800; font-family:var(--font-sans); letter-spacing:-.03em; }
    .links { display:flex; gap:.35rem; align-items:center; flex-wrap:wrap; }
    .links > a, .actions a { color:#44403c; text-decoration:none; font-family:var(--font-sans); font-size:.84rem; font-weight:600; padding:.45rem .7rem; border-radius:999px; white-space:nowrap; transition:background .15s, color .15s, transform .15s; }
    .links > a:hover, .actions a:hover { background:#eee9e1; color:var(--forest); transform:translateY(-1px); }
    .actions { display:flex; gap:.4rem; align-items:center; padding-left:.5rem; border-left:1px solid var(--line); margin-left:.4rem; }
    .gift-link { background:linear-gradient(120deg,#fbf1d9,#f7e6b8); color:#7c5608 !important; border:1px solid #e6cf94; font-weight:800 !important; }
    .gift-link:hover { background:linear-gradient(120deg,#f8e9c6,#f3dda4) !important; }
    .order-link { background:var(--forest-tint); color:var(--forest) !important; }
    .order-link span { display:inline-grid; place-items:center; min-width:20px; height:20px; padding:0 .35rem; margin-left:.25rem; border-radius:999px; background:var(--forest); color:#fff; font-size:.75rem; }
    .pro-link { border:1px solid rgba(31,77,58,.25); color:var(--forest) !important; }
    .toggle { display:none; width:40px; height:40px; border:1px solid var(--line); border-radius:12px; background:#fff; cursor:pointer; padding:0; align-items:center; justify-content:center; flex-direction:column; gap:4px; }
    .toggle span { width:18px; height:2px; background:var(--forest); border-radius:2px; display:block; }
    @media (max-width: 1100px) { .actions { border-left:0; margin-left:0; padding-left:0; } }
    @media (max-width: 900px) {
      .nav { padding:.75rem 4vw; flex-wrap:wrap; }
      .toggle { display:flex; }
      .links { display:none; width:100%; order:3; flex-direction:column; align-items:stretch; gap:.25rem; padding:.75rem 0 .25rem; border-top:1px solid var(--line); margin-top:.5rem; }
      .links.open { display:flex; }
      .links > a, .actions a { padding:.7rem .85rem; border-radius:12px; }
      .actions { flex-direction:column; align-items:stretch; border-left:0; margin:0; padding:.5rem 0 0; border-top:1px dashed var(--line); }
    }
  `]
})
export class PublicNavComponent {
  menuOpen = false;
  categories = [
    { label: 'Maquillage', name: 'Maquillage' },
    { label: 'Bijoux & or', name: 'Bijoux & or' },
    { label: 'Salle / espace', name: 'Salle / espace' },
    { label: 'Serveurs', name: 'Serveurs' },
    { label: 'Hlou & sale', name: 'Hlou & sale' },
    { label: 'Photo & video', name: 'Photo & video' },
  ];

  constructor(public cart: CartService) {}

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.menuOpen = false;
  }
}
