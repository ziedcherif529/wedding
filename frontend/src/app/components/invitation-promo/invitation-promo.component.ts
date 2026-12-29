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
          <span>4 500 TND et plus</span>
        </div>
        <div class="tier" [class.on]="tier() === 'video'" [class.won]="confirmed && tier() === 'video'">
          <strong>Video</strong>
          <span>3 000 TND et plus</span>
        </div>
        <div class="tier" [class.on]="tier() === 'carte'" [class.won]="confirmed && tier() === 'carte'">
          <strong>Carte</strong>
          <span>1 500 TND et plus</span>
        </div>
      </div>
      <p class="level" *ngIf="confirmed && tier()">Vous beneficiez de l'invitation <strong>{{ label() }}</strong>.</p>
      <p class="level" *ngIf="confirmed && !tier()">Atteignez 1 500 TND pour recevoir une invitation carte offerte.</p>
    </div>
  `,
  styles: [`
    .promo { margin-top:1.1rem; padding:1.25rem 1.4rem; border:1px solid #e6cf94; background:linear-gradient(135deg,#fdf6e4,#f7fbf5 70%); border-radius:18px; box-shadow:0 10px 28px rgba(124,86,8,.06); }
    .tag { display:inline-block; background:linear-gradient(120deg,#9a6d14,#7c5608); color:#fff; padding:.32rem .75rem; border-radius:999px; font-family:var(--font-sans); font-size:.7rem; font-weight:800; letter-spacing:.06em; text-transform:uppercase; }
    h3 { margin:.7rem 0 .3rem; font-family:var(--font-serif); font-size:1.15rem; color:var(--ink); }
    .intro, .level { color:var(--muted); font-family:var(--font-sans); font-size:.86rem; margin:.25rem 0; line-height:1.55; }
    .level { margin-top:.8rem; color:var(--forest); font-weight:600; }
    .tiers { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:.7rem; margin-top:.9rem; }
    .tier { padding:.8rem .9rem; border:1px solid var(--line); background:#fff; border-radius:12px; display:grid; gap:.25rem; }
    .tier strong { font-family:var(--font-sans); font-size:.92rem; color:var(--ink); }
    .tier span { font-family:var(--font-sans); font-size:.78rem; color:var(--soft); }
    .tier.on { border-color:var(--forest); background:var(--forest-tint); box-shadow:0 0 0 2px rgba(31,77,58,.08); }
    .tier.won { border-color:var(--forest); background:linear-gradient(135deg,#2f6a52,#1f4d3a); }
    .tier.won strong, .tier.won span { color:#fff; }
    @media (max-width:600px) { .tiers { grid-template-columns:1fr; } }
  `]
})
export class InvitationPromoComponent {
  @Input() total = 0;
  @Input() confirmed = false;

  tier(): 'carte' | 'video' | 'site' | '' {
    if (this.total >= 4500) return 'site';
    if (this.total >= 3000) return 'video';
    if (this.total >= 1500) return 'carte';
    return '';
  }

  label(): string {
    return ({ carte: 'carte', video: 'video', site: 'site web' } as any)[this.tier()] || '';
  }
}
