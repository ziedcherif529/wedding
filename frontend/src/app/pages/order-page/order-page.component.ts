import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PublicNavComponent } from '../../components/public-nav/public-nav.component';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-order-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PublicNavComponent],
  template: `
    <app-public-nav></app-public-nav>
    <main class="page">
      <section class="hero">
        <p class="eyebrow">Sans compte</p>
        <h1>Ma commande personnalisée</h1>
        <p class="sub">Composez votre sélection, changez le nombre d'invités pour chaque offre, et voyez le total estimé immédiatement.</p>
      </section>

      <section class="panel" *ngIf="cart.count(); else empty">
        <div class="items">
          <article class="item" *ngFor="let item of cart.items()">
            <div class="item-main">
              <span class="pill">{{ item.category }}</span>
              <h2>{{ item.offerTitle }}</h2>
              <p class="muted">{{ item.supplierName }} <span *ngIf="item.city">· {{ item.city }}</span></p>
            </div>
            <div class="item-side">
              <label>Invités
                <input type="number" min="1" [(ngModel)]="item.guests" (ngModelChange)="cart.setGuests(item.key, item.guests)" />
              </label>
              <p class="unit">{{ item.pricePerPerson | number:'1.0-2' }} TND / pers.</p>
              <strong>{{ item.pricePerPerson * item.guests | number:'1.0-2' }} TND</strong>
              <button type="button" class="remove" (click)="cart.remove(item.key)">Retirer</button>
            </div>
          </article>
        </div>

        <div class="summary">
          <div>
            <p class="label">Total estimé</p>
            <p class="note">Prix indicatif calculé sur {{ totalGuests() }} invités.</p>
          </div>
          <strong>{{ cart.total() | number:'1.0-2' }} TND</strong>
        </div>

        <div class="actions">
          <button type="button" class="ghost" (click)="cart.clear()">Tout effacer</button>
          <button type="button" class="primary" (click)="prepare()">Préparer ma demande</button>
        </div>
        <p class="success" *ngIf="submitted">Votre sélection est prête. Vous pouvez continuer à la modifier sans créer de compte.</p>
      </section>

      <ng-template #empty>
        <section class="panel empty-state">
          <h2>Votre sélection est vide</h2>
          <p>Choisissez une catégorie, puis ajoutez des offres à votre commande.</p>
          <a routerLink="/suppliers" class="primary link">Voir les catégories</a>
        </section>
      </ng-template>
    </main>
  `,
  styles: [`
    :host { display:block; }
    .page { min-height:calc(100vh - 62px); background:#fbf8f4; padding:3rem 6vw 4rem; color:#1c1917; font-family:Inter,system-ui,sans-serif; }
    .eyebrow { color:#8a6a3d; text-transform:uppercase; font-size:.72rem; font-weight:750; letter-spacing:.14em; margin:0 0 .5rem; }
    h1 { margin:0 0 .6rem; font-family:Georgia,'Times New Roman',serif; font-size:clamp(2rem,4vw,3.2rem); letter-spacing:-.04em; }
    .sub { color:#57534e; max-width:760px; line-height:1.75; margin:0; }
    .panel { background:#fff; border:1px solid #e7e0d6; border-radius:22px; padding:1.5rem; margin-top:2rem; box-shadow:0 10px 30px rgba(28,25,23,.04); }
    .items { display:grid; gap:1rem; }
    .item { display:flex; justify-content:space-between; gap:1.5rem; padding:1rem; border:1px solid #ece7dd; border-radius:16px; background:#fcfaf7; flex-wrap:wrap; }
    .item-main { flex:1 1 280px; }
    h2 { margin:.4rem 0 .15rem; font-size:1.1rem; font-family:Georgia,'Times New Roman',serif; }
    .muted { color:#64748b; margin:0; font-size:.88rem; }
    .item-side { display:flex; align-items:center; gap:.75rem; flex-wrap:wrap; }
    label { display:grid; gap:.3rem; font-size:.78rem; font-weight:700; color:#374151; }
    input { width:90px; padding:.6rem .7rem; border:1px solid #d6d3d1; border-radius:10px; font:inherit; }
    .unit { color:#64748b; font-size:.8rem; margin:0; }
    .item-side strong { color:#1f4d3a; min-width:110px; text-align:right; }
    .remove { border:1px solid #e5c7c7; background:#fff; color:#b91c1c; border-radius:10px; padding:.55rem .8rem; cursor:pointer; font-weight:600; }
    .pill { display:inline-block; background:#eef4ea; color:#1f4d3a; padding:.25rem .6rem; border-radius:999px; font-size:.72rem; font-weight:700; }
    .summary { display:flex; justify-content:space-between; align-items:center; gap:1rem; margin-top:1.5rem; padding:1.25rem; border-radius:16px; background:#f3f7f1; border:1px solid #dbe6d6; }
    .label { margin:0; font-weight:700; }
    .note { margin:.25rem 0 0; color:#64748b; font-size:.82rem; }
    .summary strong { color:#1f4d3a; font-size:1.6rem; }
    .actions { display:flex; gap:.75rem; margin-top:1rem; flex-wrap:wrap; }
    .primary, .ghost { padding:.8rem 1.1rem; border-radius:12px; cursor:pointer; font-weight:700; font:inherit; }
    .primary { border:0; background:#1f4d3a; color:#fff; }
    .ghost { border:1px solid #d6d3d1; background:#fff; color:#44403c; }
    .link { text-decoration:none; display:inline-block; }
    .success { color:#166534; margin:1rem 0 0; }
    .empty-state { text-align:center; padding:3rem 1.5rem; }
    .empty-state h2 { font-size:1.4rem; }
    .empty-state p { color:#64748b; }
    @media (max-width: 760px) { .page { padding:2rem 4vw 3rem; } .item-side strong { text-align:left; } .summary strong { font-size:1.25rem; } }
  `]
})
export class OrderPageComponent {
  submitted = false;

  constructor(public cart: CartService) {}

  totalGuests(): number {
    return this.cart.items().reduce((sum, item) => sum + item.guests, 0);
  }

  prepare(): void {
    this.submitted = true;
  }
}
