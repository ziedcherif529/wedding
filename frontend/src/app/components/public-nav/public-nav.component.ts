import { CommonModule } from '@angular/common';
import { Component, HostListener, OnInit } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { SmartLifeApiService } from '../../services/smartlife-api.service';

@Component({
  selector: 'app-public-nav',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <header class="nav">
      <a class="brand" routerLink="/" (click)="menuOpen = false" aria-label="e-wed, accueil">
        <span class="brand-mark">eW</span>
        <span class="brand-name">e-wed</span>
      </a>
      <button type="button" class="toggle" [class.open]="menuOpen" [attr.aria-expanded]="menuOpen" [attr.aria-label]="menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'" (click)="menuOpen = !menuOpen">
        <span></span><span></span><span></span>
      </button>
      <nav class="links" [class.open]="menuOpen" aria-label="Navigation principale">
        <a class="cat-link" *ngFor="let c of categories" [routerLink]="['/suppliers']" [queryParams]="{ category: c.name }" (click)="menuOpen = false">{{ c.label }}</a>
        <div class="actions">
          <a routerLink="/suivi-commande" routerLinkActive="active" class="track-link" (click)="menuOpen = false">Suivi commande</a>
          <a routerLink="/commande" class="gift-link" title="Invitation digitale offerte selon le montant de votre commande" (click)="menuOpen = false">Cadeau invitation</a>
          <a routerLink="/commande" routerLinkActive="active" class="order-link" (click)="menuOpen = false">Ma commande <span>{{ cart.count() }}</span></a>
          <a routerLink="/login" class="pro-link" (click)="menuOpen = false">Espace pro</a>
        </div>
      </nav>
    </header>
  `,
  styles: [`:host{display:block}.nav{display:flex;justify-content:space-between;align-items:center;padding:.75rem 5vw;background:linear-gradient(180deg,rgba(251,248,244,.96),rgba(251,248,244,.88));backdrop-filter:blur(18px)saturate(160%);-webkit-backdrop-filter:blur(18px)saturate(160%);border-bottom:1px solid rgba(28,25,23,.07);box-shadow:0 6px 28px rgba(28,25,23,.04);position:sticky;top:0;z-index:40;gap:1rem}.brand{display:flex;align-items:center;gap:.6rem;text-decoration:none;color:var(--ink);flex-shrink:0}.brand-mark{width:36px;height:36px;border-radius:11px;background:linear-gradient(135deg,#2f6a52,#173b2c);color:#f7eed8;display:grid;place-items:center;font-size:.82rem;font-weight:800;font-family:var(--font-serif);letter-spacing:.02em;box-shadow:0 6px 16px rgba(23,59,44,.22),inset 0 0 0 1px rgba(247,238,216,.18)}.brand-name{font-size:1.4rem;font-weight:800;font-family:var(--font-serif);letter-spacing:-.02em;color:var(--forest-deep)}.links{display:flex;gap:.15rem;align-items:center;flex-wrap:nowrap}.links>a,.actions a{position:relative;color:#44403c;text-decoration:none;font-family:var(--font-sans);font-size:.82rem;font-weight:600;padding:.45rem .58rem;border-radius:999px;white-space:nowrap;transition:background .18s,color .18s,transform .18s}.links>a:hover{color:var(--forest);background:rgba(238,244,234,.7)}.cat-link::after{content:'';position:absolute;left:50%;bottom:2px;width:14px;height:2px;border-radius:2px;background:var(--gold-bright);transform:translateX(-50%)scaleX(0);transition:transform .2s}.cat-link:hover::after{transform:translateX(-50%)scaleX(1)}.actions{display:flex;gap:.3rem;align-items:center;padding-left:.45rem;border-left:1px solid var(--line);margin-left:.3rem}.track-link.active{color:var(--forest);background:var(--forest-tint)}.gift-link{background:linear-gradient(120deg,#fbf1d9,#f7e6b8);color:#7c5608 !important;border:1px solid #e6cf94;font-weight:700 !important}.gift-link:hover{background:linear-gradient(120deg,#f8e9c6,#f3dda4)!important;transform:translateY(-1px)}.order-link{background:var(--forest-tint);color:var(--forest)!important}.order-link:hover,.order-link.active{background:#e2eddc}.order-link span{display:inline-grid;place-items:center;min-width:19px;height:19px;padding:0 .32rem;margin-left:.25rem;border-radius:999px;background:var(--forest);color:#fff;font-size:.72rem;font-weight:700}.pro-link{border:1px solid rgba(31,77,58,.24);color:var(--forest)!important}.pro-link:hover{background:var(--forest);color:#fff !important;border-color:var(--forest)}.toggle{display:none;width:40px;height:40px;border:1px solid var(--line);border-radius:12px;background:#fff;cursor:pointer;padding:0;align-items:center;justify-content:center;flex-direction:column;gap:4px;box-shadow:0 2px 8px rgba(28,25,23,.04)}.toggle span{width:18px;height:2px;background:var(--forest);border-radius:2px;display:block;transition:transform .22s ease,opacity .2s ease}.toggle.open span:nth-child(1){transform:translateY(6px)rotate(45deg)}.toggle.open span:nth-child(2){opacity:0}.toggle.open span:nth-child(3){transform:translateY(-6px)rotate(-45deg)}@media (max-width:1200px) and (min-width:1081px){.nav{padding:.7rem 3.5vw;gap:.5rem}.links>a,.actions a{font-size:.77rem;padding:.42rem .45rem}.actions{padding-left:.3rem;margin-left:.2rem;gap:.2rem}}@media (max-width:1080px){.nav{padding:.75rem 4vw;flex-wrap:wrap}.toggle{display:flex}.links{display:none;width:100%;order:3;flex-direction:column;align-items:stretch;gap:.2rem;padding:.85rem 0 .35rem;border-top:1px solid var(--line);margin-top:.65rem}.links.open{display:flex;animation:menuIn .24s ease-out}.links>a,.actions a{padding:.72rem .9rem;border-radius:12px;font-size:.88rem}.cat-link::after{display:none}.links>a:hover{background:var(--forest-tint)}.actions{flex-direction:column;align-items:stretch;border-left:0;margin:.35rem 0 0;padding:.6rem 0 0;border-top:1px dashed var(--line);gap:.3rem}}@keyframes menuIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}`]
})
export class PublicNavComponent implements OnInit {
  menuOpen = false;
  categories: { label: string; name: string }[] = [];

  constructor(public cart: CartService, private api: SmartLifeApiService) {}

  ngOnInit(): void {
    this.api.getSupplierCategories().subscribe({
      next: (cats) => { this.categories = (cats || []).slice(0, 6).map((c) => ({ label: c.name, name: c.name })); },
      error: () => {},
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.menuOpen = false;
  }

  @HostListener('window:resize')
  onResize(): void {
    if (this.menuOpen && window.innerWidth > 1080) this.menuOpen = false;
  }
}
