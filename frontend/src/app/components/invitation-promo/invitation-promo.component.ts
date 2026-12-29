import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-invitation-promo',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="promo">
      <span class="tag">Offre e-wed &middot; Cadeau</span>
      <h3>{{ confirmed ? 'Votre cadeau après confirmation' : 'Invitation digitale offerte' }}</h3>
      <p class="intro" *ngIf="confirmed">Commande confirmée : {{ total | number:'1.0-2' }} TND. Voici votre invitation offerte :</p>
      <p class="intro" *ngIf="!confirmed">Plus votre commande est importante, plus votre invitation est complète :</p>
      <div class="tiers">
        <div class="tier" [class.on]="tier() === 'site'" [class.won]="confirmed && tier() === 'site'">
          <strong>Site web</strong>
          <span>4 500 TND et plus</span>
        </div>
        <div class="tier" [class.on]="tier() === 'video'" [class.won]="confirmed && tier() === 'video'">
          <strong>Vidéo</strong>
          <span>3 000 TND et plus</span>
        </div>
        <div class="tier" [class.on]="tier() === 'carte'" [class.won]="confirmed && tier() === 'carte'">
          <strong>Carte</strong>
          <span>1 500 TND et plus</span>
        </div>
      </div>
      <p class="level won-msg" *ngIf="confirmed && tier()">Félicitations ! Vous bénéficiez de l'invitation <strong>{{ label() }}</strong>.</p>
      <p class="level" *ngIf="confirmed && !tier()">Atteignez 1 500 TND pour recevoir une invitation carte offerte.</p>
      <p class="level pending" *ngIf="!confirmed && tier()">Votre sélection atteint déjà le palier <strong>{{ label() }}</strong> — confirmez votre commande pour le recevoir.</p>
    </div>
  `,
  styles: [`.promo{position:relative;margin-top:1.25rem;padding:1.5rem 1.6rem;border:1px solid var(--gold-line);background:linear-gradient(135deg,#fdf8eb,#f7fbf4 72%);border-radius:22px;box-shadow:0 12px 32px rgba(124,86,8,.07);overflow:hidden}.promo::before{content:'';position:absolute;top:0;left:0;right:0;height:3px;background:linear-gradient(90deg,#b98d47,#e8c98a,#2f6a52)}.tag{display:inline-block;background:linear-gradient(120deg,#9a6d14,#7c5608);color:#fff;padding:.3rem .75rem;border-radius:999px;font-family:var(--font-sans);font-size:.68rem;font-weight:800;letter-spacing:.07em;text-transform:uppercase}h3{margin:.8rem 0 .35rem;font-family:var(--font-serif);font-weight:600;font-size:1.45rem;color:var(--ink)}.intro,.level{color:var(--muted);font-family:var(--font-sans);font-size:.87rem;margin:.25rem 0;line-height:1.6}.level{margin-top:.9rem;color:var(--forest);font-weight:600}.level.pending{color:#7c5608}.tiers{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.8rem;margin-top:1rem}.tier{padding:.9rem 1rem;border:1px solid var(--line);background:#fff;border-radius:14px;display:grid;gap:.25rem;transition:border-color .2s,background .2s,transform .2s}.tier strong{font-family:var(--font-sans);font-size:.95rem;color:var(--ink)}.tier span{font-family:var(--font-sans);font-size:.78rem;color:var(--soft)}.tier.on{border-color:var(--gold-bright);background:#fffaf0;box-shadow:0 0 0 3px rgba(185,141,71,.12)}.tier.won{border-color:var(--forest);background:linear-gradient(135deg,#2f6a52,#173b2c);box-shadow:0 10px 22px rgba(23,59,44,.2)}.tier.won strong{color:#fff}.tier.won span{color:rgba(255,255,255,.82)}@media (max-width:600px){.tiers{grid-template-columns:1fr}}`]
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
    return ({ carte: 'carte', video: 'vidéo', site: 'site web' } as Record<string, string>)[this.tier()] || '';
  }
}
