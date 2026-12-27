import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-invitation-promo',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="promo">
      <span class="tag">Offre e-wed</span>
      <h3>{{ confirmed ? 'Votre cadeau apres confirmation' : 'Invitation digitale offerte' }}</h3>
      <p class="intro" *ngIf="confirmed">Commande confirmee : {{ total | number:'1.0-2' }} TND. Voici votre invitation offerte :</p>
      <p class="intro" *ngIf="!confirmed">Plus votre commande est grande, plus votre invitation est complete :</p>
      <div class="tiers">
        <div class="tier" [class.on]="tier() === 'site'" [class.won]="confirmed && tier() === 'site'">
          <strong>Site web</strong>
          <span>Plus de 4 500 TND</span>
        </div>
        <div class="tier" [class.on]="tier() === 'video'" [class.won]="confirmed && tier() === 'video'">
          <strong>Video</strong>
          <span>Plus de 3 000 TND</span>
        </div>
        <div class="tier" [class.on]="tier() === 'carte'" [class.won]="confirmed && tier() === 'carte'">
          <strong>Carte</strong>
          <span>Plus de 1 500 TND</span>
        </div>
      </div>
      <p class="level" *ngIf="confirmed && tier()">Vous beneficiez de l'invitation <strong>{{ label() }}</strong>.</p>
      <p class="level" *ngIf="confirmed && !tier()">Ajoutez plus de 1 500 TND a votre commande pour recevoir une invitation carte offerte.</p>
    </div>
  `,
  styles: [`
    .promo { margin-top:1.1rem; padding:1.1rem 1.25rem; border:1px solid #e6cf94; background:linear-gradient(120deg,#fdf6e4,#f7fbf5); border-radius:14px; }
    .tag { display:inline-block; background:#7c5608; color:#fff; padding:.3rem .65rem; border-radius:999px; font-size:.7rem; font-weight:800; letter-spacing:.04em; }
    h3 { margin:.6rem 0 .25rem; font-family:Georgia,'Times New Roman',serif; font-size:1.05rem; color:#1c1917; }
    .intro, .level { color:#57534e; font-size:.85rem; margin:.25rem 0; line-height:1.5; }
    .level { margin-top:.7rem; color:#1f4d3a; }
    .tiers { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:.6rem; margin-top:.8rem; }
    .tier { padding:.7rem .8rem; border:1px solid #e7e0d6; background:#fff; border-radius:10px; display:grid; gap:.2rem; }
    .tier strong { font-size:.9rem; color:#1c1917; }
    .tier span { font-size:.78rem; color:#78716c; }
    .tier.on { border-color:#1f4d3a; background:#f3f7f1; }
    .tier.won { border-color:#1f4d3a; background:#1f4d3a; }
    .tier.won strong, .tier.won span { color:#fff; }
    @media (max-width:600px) { .tiers { grid-template-columns:1fr; } }
  `]
})
export class InvitationPromoComponent {
  @Input() total = 0;
  @Input() confirmed = false;

  tier(): 'carte' | 'video' | 'site' | '' {
    if (this.total > 4500) return 'site';
    if (this.total > 3000) return 'video';
    if (this.total > 1500) return 'carte';
    return '';
  }

  label(): string {
    return ({ carte: 'carte', video: 'video', site: 'site web' } as any)[this.tier()] || '';
  }
}
