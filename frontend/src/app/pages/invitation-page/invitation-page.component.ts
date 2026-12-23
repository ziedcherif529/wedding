import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { PublicNavComponent } from '../../components/public-nav/public-nav.component';
import { InvitationConfig, InvitationResponse, SmartLifeApiService } from '../../services/smartlife-api.service';

interface ProgramRow { time: string; label: string; }

const DEFAULT_CONFIG: InvitationConfig = {
  title: 'Notre mariage',
  partner_one: '',
  partner_two: '',
  event_date: '',
  event_time: '17:00',
  venue: '',
  address: '',
  dress_code: 'Tenue de soirée',
  message: 'Nous avons le plaisir de vous inviter à célébrer notre union. Votre présence sera notre plus beau cadeau.',
  theme: 'classic',
  accent: '',
  photo_data: '',
  rsvp_contact: '',
  show_rsvp: true,
  show_countdown: true,
  program: [
    { time: '17:00', label: 'Accueil & cocktail' },
    { time: '18:30', label: 'Cérémonie' },
    { time: '20:00', label: 'Dîner & soirée' },
  ],
};

@Component({
  selector: 'app-invitation-page',
  standalone: true,
  imports: [CommonModule, FormsModule, PublicNavComponent],
  template: `
    <app-public-nav *ngIf="!guestView"></app-public-nav>
    <main class="wrap" [attr.data-theme]="config.theme" [style.--accent]="effectiveAccent">
      <div class="ambient" aria-hidden="true"><i></i><i></i><i></i><i></i></div>

      <div class="gift-banner" *ngIf="giftBanner && owner && !guestView">
        <div class="gift-emoji">✦</div>
        <div>
          <strong>Votre cadeau e-wed est prêt : une e-invitation personnalisée offerte avec votre commande !</strong>
          <p>Personnalisez-la ci-dessous (1), cliquez <b>Enregistrer</b> (2), puis <b>Copier le lien</b> pour la partager avec vos invités (3).</p>
        </div>
      </div>

      <div class="owner-bar" *ngIf="owner && !guestView">
        <div>
          <p class="eyebrow">Cadeau inclus avec votre commande · {{ code }}</p>
          <h1>Votre invitation digitale personnalisée</h1>
          <p class="sub">Personnalisez chaque détail, enregistrez-la, puis partagez le lien avec vos invités.</p>
        </div>
        <div class="bar-actions">
          <button type="button" class="btn soft" (click)="copyLink()">{{ copied ? 'Lien copié !' : 'Copier le lien' }}</button>
          <button type="button" class="btn soft" (click)="guestView = true">Aperçu invité</button>
          <button type="button" class="btn soft" (click)="print()">Imprimer / PDF</button>
          <button type="button" class="btn primary" (click)="save()" [disabled]="saving">{{ saving ? 'Enregistrement...' : 'Enregistrer' }}</button>
        </div>
      </div>

      <p class="error" *ngIf="error">{{ error }}</p>
      <p class="saved" *ngIf="saved">{{ saved }}</p>

      <div class="layout" *ngIf="!loading">
        <section class="editor panel" *ngIf="owner && !guestView">
          <div class="editor-head">
            <h2>Personnalisation</h2>
            <p class="muted">Tout est modifiable, en direct, sans compte.</p>
          </div>

          <div class="field"><label>Thème</label>
            <div class="themes">
              <button type="button" *ngFor="let t of themes" class="swatch" [class.active]="config.theme === t.id"
                [attr.data-theme]="t.id" (click)="setTheme(t.id)" [title]="t.label">
                <span class="dot" [style.background]="t.color"></span>{{ t.label }}
              </button>
            </div>
          </div>

          <div class="field"><label>Couleur d'accent (facultatif)</label>
            <div class="color-row">
              <input type="color" [(ngModel)]="accentPicker" (ngModelChange)="config.accent = accentPicker" />
              <input type="text" [(ngModel)]="config.accent" placeholder="Ex: #b8860b" maxlength="30" />
              <button type="button" class="btn soft small" (click)="config.accent = ''; accentPicker = themeDefaultAccent()">Réinitialiser</button>
            </div>
          </div>

          <div class="field"><label>Photo de couverture</label>
            <div class="photo-row">
              <img *ngIf="config.photo_data" [src]="config.photo_data" alt="Aperçu" class="photo-thumb" />
              <input type="file" accept="image/*" (change)="onPhoto($event)" />
              <button type="button" *ngIf="config.photo_data" class="btn soft small" (click)="config.photo_data = ''">Retirer</button>
            </div>
          </div>

          <div class="grid2">
            <div class="field"><label>Titre</label><input [(ngModel)]="config.title" maxlength="160" /></div>
            <div class="field"><label>Heure</label><input [(ngModel)]="config.event_time" maxlength="40" placeholder="17:00" /></div>
            <div class="field"><label>Prénom / nom 1</label><input [(ngModel)]="config.partner_one" maxlength="120" /></div>
            <div class="field"><label>Prénom / nom 2</label><input [(ngModel)]="config.partner_two" maxlength="120" /></div>
            <div class="field"><label>Date de l'événement</label><input type="date" [(ngModel)]="config.event_date" /></div>
            <div class="field"><label>Lieu</label><input [(ngModel)]="config.venue" maxlength="200" /></div>
            <div class="field span2"><label>Adresse</label><input [(ngModel)]="config.address" maxlength="300" /></div>
            <div class="field span2"><label>Dress code</label><input [(ngModel)]="config.dress_code" maxlength="160" /></div>
          </div>

          <div class="field"><label>Message personnel</label><textarea rows="4" [(ngModel)]="config.message" maxlength="1200"></textarea></div>

          <div class="field">
            <label>Programme</label>
            <div class="program-edit" *ngFor="let row of config.program; let i = index">
              <input [(ngModel)]="row.time" placeholder="18:30" maxlength="30" />
              <input [(ngModel)]="row.label" placeholder="Cérémonie" maxlength="120" />
              <button type="button" class="btn soft small" (click)="removeProgram(i)">×</button>
            </div>
            <button type="button" class="btn soft small" (click)="addProgram()">+ Ajouter une étape</button>
          </div>

          <div class="grid2">
            <div class="field"><label>Contact RSVP</label><input [(ngModel)]="config.rsvp_contact" maxlength="80" /></div>
            <div class="field toggles">
              <label class="check"><input type="checkbox" [(ngModel)]="config.show_rsvp" /> Afficher le RSVP</label>
              <label class="check"><input type="checkbox" [(ngModel)]="config.show_countdown" /> Afficher le compte à rebours</label>
              <label class="check"><input type="checkbox" [(ngModel)]="published" /> Invitation publique</label>
            </div>
          </div>

          <div class="rsvp-admin" *ngIf="rsvps.length">
            <h3>Réponses reçues ({{ summary.yes }} oui · {{ summary.attending_people }} personnes)</h3>
            <div class="rsvp-row" *ngFor="let r of rsvps">
              <strong>{{ r.name }}</strong>
              <span>{{ r.attending ? 'Participe (' + r.guests + ')' : 'Ne participe pas' }}</span>
              <em *ngIf="r.message">{{ r.message }}</em>
            </div>
          </div>
        </section>

        <section class="preview-col">
          <div class="invite" [class.guest]="guestView">
            <div class="photo-hero" *ngIf="config.photo_data">
              <img [src]="config.photo_data" alt="Couverture" />
              <div class="photo-fade"></div>
            </div>
            <div class="ornament top" aria-hidden="true">✦ ─── ❀ ─── ✦</div>
            <p class="invite-eyebrow">Invitation</p>
            <h2 class="invite-title">{{ config.title || 'Notre mariage' }}</h2>
            <div class="couple">
              <span>{{ config.partner_one || 'Prénom 1' }}</span>
              <em>&amp;</em>
              <span>{{ config.partner_two || 'Prénom 2' }}</span>
            </div>
            <div class="ornament" aria-hidden="true">❧ ─── ✦ ─── ❧</div>

            <div class="when" *ngIf="config.event_date || config.event_time">
              <strong>{{ prettyDate(config.event_date) }}</strong>
              <span *ngIf="config.event_time">{{ config.event_time }}</span>
            </div>
            <p class="venue" *ngIf="config.venue">{{ config.venue }}</p>
            <p class="address" *ngIf="config.address">{{ config.address }}</p>

            <div class="countdown" *ngIf="config.show_countdown && daysLeft != null">
              <span *ngIf="daysLeft > 0">J-{{ daysLeft }} avant le grand jour</span>
              <span *ngIf="daysLeft === 0">C'est le grand jour !</span>
              <span *ngIf="daysLeft < 0">Un souvenir inoubliable</span>
            </div>

            <p class="message" *ngIf="config.message">{{ config.message }}</p>

            <div class="program" *ngIf="config.program.length">
              <h3>Programme</h3>
              <div class="program-row" *ngFor="let p of config.program">
                <span class="p-time">{{ p.time }}</span>
                <span class="p-line"></span>
                <span class="p-label">{{ p.label }}</span>
              </div>
            </div>

            <p class="dress" *ngIf="config.dress_code"><strong>Dress code :</strong> {{ config.dress_code }}</p>

            <div class="rsvp-box" *ngIf="config.show_rsvp && !guestView">
              <strong>Confirmez votre présence</strong>
              <p *ngIf="config.rsvp_contact">Contact : {{ config.rsvp_contact }}</p>
            </div>

            <div class="rsvp-guest" *ngIf="guestView && config.show_rsvp">
              <h3>Confirmer votre présence</h3>
              <p class="muted" *ngIf="summary.total">{{ summary.yes }} confirmation(s) · {{ summary.attending_people }} personne(s) attendue(s)</p>
              <p class="success" *ngIf="rsvpDone">Merci ! Votre réponse a bien été enregistrée.</p>
              <div class="rsvp-form" *ngIf="!rsvpDone">
                <input [(ngModel)]="guest.name" placeholder="Votre nom" maxlength="120" />
                <div class="choice">
                  <button type="button" [class.active]="guest.attending" (click)="guest.attending = true">Je participe</button>
                  <button type="button" [class.active]="!guest.attending" (click)="guest.attending = false">Désolé, absent(e)</button>
                </div>
                <input type="number" min="1" max="30" *ngIf="guest.attending" [(ngModel)]="guest.guests" />
                <textarea rows="2" [(ngModel)]="guest.message" placeholder="Un petit mot (facultatif)" maxlength="400"></textarea>
                <button type="button" class="btn primary" (click)="sendRsvp()" [disabled]="rsvpSending">{{ rsvpSending ? 'Envoi...' : 'Envoyer ma réponse' }}</button>
              </div>
            </div>

            <div class="invite-foot" *ngIf="guestView">
              <span>Offert par</span><strong>e-wed</strong><span>✦</span>
            </div>
          </div>

          <div class="guest-actions" *ngIf="guestView">
            <button type="button" class="btn soft" (click)="print()">Imprimer / Enregistrer en PDF</button>
            <button type="button" class="btn soft" *ngIf="owner" (click)="guestView = false">Retour à la personnalisation</button>
            <button type="button" class="btn soft" (click)="share()">Partager l'invitation</button>
          </div>
          <p class="gift-note" *ngIf="owner && !guestView">Cadeau e-wed : votre e-invitation est incluse et illimitée pour chaque commande.</p>
        </section>
      </div>
    </main>
  `,
  styles: [`
    :host { display:block; }
    .wrap { --accent:#1f4d3a; --paper:#fffdf8; --ink:#1c1917; --muted:#6b6258; --line:#e8dfd0; --wash:#fbf7f0;
      min-height:calc(100vh - 62px); padding:2.5rem 5vw 4rem; color:var(--ink); font-family:Inter,system-ui,sans-serif;
      background:radial-gradient(circle at 10% 10%, var(--wash), transparent 45%), radial-gradient(circle at 90% 20%, rgba(184,134,11,.08), transparent 40%), #f8f3ea;
      position:relative; overflow:hidden; }
    .wrap[data-theme="botanical"] { --wash:#eef5ee; --paper:#fcfff9; --ink:#1b3326; --line:#d5e4d2; }
    .wrap[data-theme="gold"] { --wash:#fbf4df; --paper:#fffdf6; --ink:#2b2210; --line:#ead9ac; }
    .wrap[data-theme="blush"] { --wash:#fdf0f1; --paper:#fffafc; --ink:#3b2028; --line:#f0d7dd; }
    .wrap[data-theme="midnight"] { --wash:#1b2434; --paper:#1f293b; --ink:#f5efe2; --muted:#c3bda9; --line:#3b475c; }
    .ambient i { position:absolute; width:260px; height:260px; border-radius:50%; border:1px solid var(--line); opacity:.45; pointer-events:none; }
    .ambient i:nth-child(1){ top:-90px; right:-60px; } .ambient i:nth-child(2){ bottom:-120px; left:-60px; width:340px; height:340px; }
    .ambient i:nth-child(3){ top:45%; left:3%; width:120px; height:120px; } .ambient i:nth-child(4){ top:20%; right:8%; width:90px; height:90px; }
    .gift-banner { position:relative; z-index:1; max-width:1400px; margin:0 auto 1.2rem; padding:1rem 1.3rem; border:1px solid #e6cf94; border-radius:18px; background:linear-gradient(120deg,#fdf4dc,#f6fbf4); display:flex; align-items:center; gap:1rem; box-shadow:0 12px 30px rgba(124,86,8,.08); }
    .gift-emoji { flex:none; width:44px; height:44px; border-radius:14px; background:#7c5608; color:#fff; display:grid; place-items:center; font-size:1.5rem; }
    .gift-banner strong { display:block; color:#3b2a06; font-size:1.02rem; }
    .gift-banner p { margin:.3rem 0 0; color:#57534e; font-size:.88rem; }
    .owner-bar { position:relative; z-index:1; max-width:1400px; margin:0 auto 1.5rem; display:flex; justify-content:space-between; align-items:end; gap:1.5rem; flex-wrap:wrap; }
    .eyebrow { color:var(--accent); text-transform:uppercase; font-size:.72rem; letter-spacing:.14em; font-weight:800; margin:0 0 .4rem; }
    h1 { margin:0 0 .4rem; font-family:Georgia,'Times New Roman',serif; font-size:clamp(1.6rem,3vw,2.4rem); }
    .sub, .muted { color:var(--muted); margin:0; font-size:.9rem; }
    .bar-actions { display:flex; gap:.5rem; flex-wrap:wrap; }
    .btn { border:1px solid var(--line); border-radius:10px; padding:.7rem 1rem; font:inherit; font-weight:700; cursor:pointer; background:var(--paper); color:var(--ink); }
    .btn.primary { background:var(--accent); color:#fff; border-color:var(--accent); }
    .btn.soft:hover { border-color:var(--accent); }
    .btn.small { padding:.4rem .65rem; font-size:.82rem; }
    .btn:disabled { opacity:.6; cursor:wait; }
    .error { color:#b91c1c; margin:0 auto 1rem; max-width:1400px; }
    .saved { color:#166534; margin:0 auto 1rem; max-width:1400px; font-weight:700; }
    .layout { position:relative; z-index:1; max-width:1400px; margin:0 auto; display:grid; grid-template-columns:minmax(0,1fr) minmax(330px,1.05fr); gap:2rem; align-items:start; }
    .layout:has(.editor:not(*)) { grid-template-columns:minmax(0,680px); justify-content:center; }
    .panel { background:var(--paper); border:1px solid var(--line); border-radius:20px; padding:1.5rem; box-shadow:0 14px 40px rgba(28,25,23,.06); }
    .editor-head h2 { margin:0 0 .25rem; font-family:Georgia,serif; font-size:1.3rem; }
    .field { margin-top:1rem; display:grid; gap:.4rem; }
    .field > label { font-weight:750; font-size:.82rem; color:var(--ink); }
    .grid2 { display:grid; grid-template-columns:1fr 1fr; gap:.6rem 1rem; }
    .span2 { grid-column:1 / -1; }
    .field input[type="text"], .field input:not([type]), .field input[type="date"], .field textarea,
    .rsvp-form input, .rsvp-form textarea { width:100%; box-sizing:border-box; padding:.65rem .75rem; border:1px solid var(--line); border-radius:10px; font:inherit; font-size:.9rem; background:var(--paper); color:var(--ink); }
    .themes { display:flex; gap:.5rem; flex-wrap:wrap; }
    .swatch { display:flex; align-items:center; gap:.4rem; padding:.45rem .7rem; border-radius:999px; border:1px solid var(--line); background:var(--paper); color:var(--ink); font:inherit; font-size:.82rem; font-weight:700; cursor:pointer; }
    .swatch.active { outline:2px solid var(--accent); }
    .swatch .dot { width:12px; height:12px; border-radius:50%; display:inline-block; }
    .color-row, .photo-row { display:flex; align-items:center; gap:.6rem; flex-wrap:wrap; }
    .color-row input[type="color"] { width:42px; height:36px; border:1px solid var(--line); border-radius:8px; padding:2px; background:var(--paper); }
    .color-row input[type="text"] { flex:1; min-width:120px; padding:.6rem .75rem; border:1px solid var(--line); border-radius:10px; font:inherit; background:var(--paper); color:var(--ink); }
    .photo-thumb { width:56px; height:56px; object-fit:cover; border-radius:10px; border:1px solid var(--line); }
    .photo-row input[type="file"] { font-size:.8rem; }
    .program-edit { display:grid; grid-template-columns:90px 1fr auto; gap:.45rem; margin-bottom:.45rem; }
    .toggles { gap:.45rem; align-content:center; }
    .check { display:flex; align-items:center; gap:.5rem; font-weight:600; font-size:.85rem; cursor:pointer; }
    .rsvp-admin { margin-top:1.5rem; border-top:1px solid var(--line); padding-top:1rem; }
    .rsvp-admin h3 { font-size:.95rem; margin:0 0 .6rem; }
    .rsvp-row { display:flex; gap:.6rem; flex-wrap:wrap; align-items:center; padding:.4rem 0; border-bottom:1px solid var(--line); font-size:.85rem; }
    .rsvp-row em { color:var(--muted); }
    .preview-col { position:sticky; top:1rem; display:grid; gap:1rem; justify-items:center; }
    .invite { width:100%; max-width:560px; background:var(--paper); color:var(--ink); border:1px solid var(--line); border-radius:22px;
      padding:2.6rem 2.2rem; text-align:center; box-shadow:0 24px 60px rgba(28,25,23,.14); position:relative; overflow:hidden; }
    .invite::before { content:''; position:absolute; inset:12px; border:1px solid var(--line); border-radius:14px; pointer-events:none; opacity:.9; }
    .invite.guest { padding:3.2rem 2.4rem; }
    .photo-hero { position:relative; margin:-2.6rem -2.2rem 2rem; height:210px; overflow:hidden; }
    .photo-hero img { width:100%; height:100%; object-fit:cover; display:block; }
    .photo-fade { position:absolute; inset:auto 0 0; height:70px; background:linear-gradient(transparent, var(--paper)); }
    .ornament { color:var(--accent); letter-spacing:.35em; font-size:.75rem; margin:1.1rem 0; opacity:.85; }
    .ornament.top { margin-top:0; }
    .invite-eyebrow { color:var(--accent); text-transform:uppercase; letter-spacing:.3em; font-size:.72rem; font-weight:800; margin:0; }
    .invite-title { font-family:Georgia,'Times New Roman',serif; font-size:clamp(1.6rem,3vw,2.3rem); font-weight:500; margin:.5rem 0 1rem; letter-spacing:.02em; }
    .couple { display:flex; flex-direction:column; align-items:center; gap:.2rem; font-family:Georgia,'Times New Roman',serif; font-size:clamp(1.5rem,3.4vw,2.4rem); }
    .couple em { font-style:italic; color:var(--accent); font-size:1.3rem; }
    .when { display:grid; gap:.2rem; margin-top:1.2rem; }
    .when strong { font-size:1.1rem; text-transform:capitalize; }
    .when span { color:var(--muted); }
    .venue { font-family:Georgia,serif; font-size:1.15rem; margin:.9rem 0 .15rem; }
    .address { color:var(--muted); font-size:.88rem; margin:0; }
    .countdown { display:inline-block; margin:1.2rem 0 .4rem; padding:.4rem .9rem; border-radius:999px; background:var(--accent); color:#fff; font-size:.78rem; font-weight:700; letter-spacing:.05em; }
    .message { max-width:440px; margin:1.4rem auto; line-height:1.8; font-family:Georgia,serif; font-style:italic; font-size:.98rem; color:var(--muted); white-space:pre-line; }
    .program { margin:1.4rem auto; max-width:360px; text-align:left; }
    .program h3, .rsvp-guest h3 { font-family:Georgia,serif; text-align:center; color:var(--accent); font-size:1rem; margin:0 0 .8rem; }
    .program-row { display:flex; align-items:center; gap:.7rem; margin:.45rem 0; font-size:.9rem; }
    .p-time { font-weight:800; color:var(--accent); min-width:52px; }
    .p-line { flex:1; height:1px; background:var(--line); }
    .p-label { flex:1.4; }
    .dress { font-size:.86rem; color:var(--muted); margin:1.2rem 0; }
    .rsvp-box { margin-top:1.4rem; padding:1rem; border:1px dashed var(--accent); border-radius:12px; }
    .rsvp-box strong { color:var(--accent); }
    .rsvp-box p { margin:.35rem 0 0; color:var(--muted); font-size:.85rem; }
    .rsvp-guest { margin-top:1.6rem; padding-top:1.2rem; border-top:1px solid var(--line); }
    .rsvp-form { display:grid; gap:.6rem; text-align:left; }
    .choice { display:flex; gap:.5rem; }
    .choice button { flex:1; padding:.6rem; border-radius:10px; border:1px solid var(--line); background:transparent; color:var(--ink); font:inherit; font-weight:700; cursor:pointer; }
    .choice button.active { background:var(--accent); color:#fff; border-color:var(--accent); }
    .success { color:#166534; font-weight:700; text-align:center; }
    .wrap[data-theme="midnight"] .success { color:#86efac; }
    .invite-foot { margin-top:1.8rem; display:flex; justify-content:center; gap:.4rem; align-items:center; font-size:.75rem; color:var(--muted); }
    .invite-foot strong { color:var(--accent); }
    .guest-actions { display:flex; gap:.5rem; flex-wrap:wrap; justify-content:center; }
    .gift-note { color:var(--muted); font-size:.8rem; text-align:center; }
    @media (max-width: 980px) { .layout { grid-template-columns:1fr; } .preview-col { position:static; } }
    @media (max-width: 600px) { .grid2 { grid-template-columns:1fr; } .invite { padding:2rem 1.3rem; } .photo-hero { margin:-2rem -1.3rem 1.5rem; } }
    @media print {
      app-public-nav, .owner-bar, .editor, .guest-actions, .gift-note, .ambient, .error, .saved { display:none !important; }
      .wrap { padding:0; background:var(--paper) !important; min-height:auto; }
      .layout { display:block; max-width:none; }
      .preview-col { display:block; position:static; }
      .invite { box-shadow:none; border:0; border-radius:0; max-width:none; padding:1.5rem; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
      .rsvp-guest { display:none; }
    }
  `]
})
export class InvitationPageComponent implements OnInit {
  code = '';
  phone = '';
  owner = false;
  giftBanner = false;
  guestView = false;
  loading = true;
  saving = false;
  copied = false;
  saved = '';
  error = '';
  published = true;
  accentPicker = '#1f4d3a';
  config: InvitationConfig = { ...DEFAULT_CONFIG, program: DEFAULT_CONFIG.program.map(p => ({ ...p })) };
  rsvps: InvitationResponse['rsvps'] = [];
  summary = { yes: 0, no: 0, attending_people: 0, total: 0 };
  rsvpDone = false;
  rsvpSending = false;
  guest = { name: '', attending: true, guests: 1, message: '' };

  themes = [
    { id: 'classic', label: 'Classique', color: '#1f4d3a' },
    { id: 'botanical', label: 'Botanique', color: '#3f6f4f' },
    { id: 'gold', label: 'Doré', color: '#b8860b' },
    { id: 'blush', label: 'Rose poudré', color: '#b76e79' },
    { id: 'midnight', label: 'Nuit étoilée', color: '#c9a227' },
  ];

  constructor(private api: SmartLifeApiService, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.code = (this.route.snapshot.paramMap.get('code') || '').toUpperCase();
    this.phone = this.route.snapshot.queryParamMap.get('phone') || this.findPhoneInHistory(this.code);
    this.giftBanner = this.route.snapshot.queryParamMap.get('gift') === '1';
    this.owner = !!this.phone;
    this.accentPicker = this.themeDefaultAccent();
    if (!this.code) { this.error = 'Invitation introuvable.'; this.loading = false; return; }
    if (this.owner) this.loadOwner(); else this.loadPublic();
  }

  private findPhoneInHistory(code: string): string {
    try {
      const list: { code: string; phone: string }[] = JSON.parse(localStorage.getItem('ewed_tracking') || '[]');
      return list.find(h => h.code.toUpperCase() === code.toUpperCase())?.phone || '';
    } catch { return ''; }
  }

  private apply(r: InvitationResponse, owner: boolean): void {
    this.config = { ...DEFAULT_CONFIG, ...r.config, program: (r.config?.program || []).map(p => ({ ...p })) };
    this.published = r.is_published !== false;
    this.accentPicker = this.config.accent || this.themeDefaultAccent();
    this.rsvps = r.rsvps || [];
    this.summary = r.rsvp_summary || this.summary;
    if (r.booking?.customer_name && !this.config.partner_one) this.config.partner_one = r.booking.customer_name;
    if (r.booking?.booking_date && !this.config.event_date) this.config.event_date = r.booking.booking_date;
    if (owner) this.guestView = false;
  }

  private loadOwner(): void {
    this.api.getOrderInvitation(this.code, this.phone).subscribe({
      next: (r) => { this.apply(r, true); this.loading = false; },
      error: () => { this.error = 'Commande introuvable. Vérifiez votre code et votre téléphone.'; this.loading = false; },
    });
  }

  private loadPublic(): void {
    this.api.getPublicInvitation(this.code).subscribe({
      next: (r) => { this.apply(r, false); this.guestView = true; this.loading = false; },
      error: () => { this.error = 'Cette invitation est introuvable ou non publiée.'; this.loading = false; },
    });
  }

  get effectiveAccent(): string {
    return this.config.accent || this.themeDefaultAccent();
  }

  themeDefaultAccent(): string {
    return (this.themes.find(t => t.id === this.config.theme) || this.themes[0]).color;
  }

  setTheme(id: string): void {
    this.config.theme = id;
    if (!this.config.accent) this.accentPicker = this.themeDefaultAccent();
  }

  get daysLeft(): number | null {
    if (!this.config.event_date) return null;
    const d = new Date(this.config.event_date + 'T00:00:00');
    if (isNaN(d.getTime())) return null;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return Math.round((d.getTime() - today.getTime()) / 86400000);
  }

  prettyDate(value: string): string {
    if (!value) return '';
    const d = new Date(value + 'T00:00:00');
    return isNaN(d.getTime()) ? value : d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }

  addProgram(): void { this.config.program = [...this.config.program, { time: '', label: '' }]; }
  removeProgram(i: number): void { this.config.program = this.config.program.filter((_, idx) => idx !== i); }

  onPhoto(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (file.size > 2.5 * 1024 * 1024) { this.error = 'Photo trop volumineuse (max 2,5 Mo).'; return; }
    this.error = '';
    const reader = new FileReader();
    reader.onload = () => { this.config.photo_data = String(reader.result || ''); };
    reader.readAsDataURL(file);
  }

  save(): void {
    this.saving = true; this.saved = ''; this.error = '';
    this.api.saveOrderInvitation(this.code, this.phone, this.config, this.published).subscribe({
      next: (r) => { this.apply(r, true); this.saving = false; this.saved = 'Invitation enregistrée ! Partagez maintenant votre lien.'; },
      error: (e) => { this.saving = false; this.error = e?.error?.detail || 'Enregistrement impossible.'; },
    });
  }

  publicLink(): string {
    return `${window.location.origin}/invitation/${encodeURIComponent(this.code)}`;
  }

  copyLink(): void {
    navigator.clipboard?.writeText(this.publicLink()).then(() => {
      this.copied = true;
      setTimeout(() => this.copied = false, 2500);
    }).catch(() => { this.copied = false; });
  }

  share(): void {
    const data = { title: this.config.title || 'Invitation', text: `${this.config.partner_one} & ${this.config.partner_two} vous invitent`, url: this.publicLink() };
    if (navigator.share) navigator.share(data).catch(() => {});
    else this.copyLink();
  }

  print(): void { window.print(); }

  sendRsvp(): void {
    if (!this.guest.name.trim()) { this.error = 'Indiquez votre nom.'; return; }
    this.error = ''; this.rsvpSending = true;
    this.api.submitRsvp(this.code, { ...this.guest, name: this.guest.name.trim() }).subscribe({
      next: (r) => { this.rsvps = r.rsvps; this.summary = r.rsvp_summary; this.rsvpDone = true; this.rsvpSending = false; },
      error: (e) => { this.rsvpSending = false; this.error = e?.error?.detail || 'Envoi impossible.'; },
    });
  }
}
