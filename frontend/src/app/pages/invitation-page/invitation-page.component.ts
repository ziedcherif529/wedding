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
  model: 'classic',
  font: 'serif',
  frame: 'double',
  ornament: 'flourish',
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

          <div class="field"><label>Modèle d'invitation (10 modèles)</label>
            <div class="models">
              <button type="button" *ngFor="let t of themes" class="model-card" [class.active]="activeModel === t.id"
                [attr.data-model]="t.id" (click)="setTheme(t.id)" [title]="t.label">
                <span class="mini" [style.--m-color]="t.color"><i></i><b>A &amp; B</b><em>✦</em></span>
                <span class="model-label">{{ t.label }}</span>
              </button>
            </div>
          </div>

          <div class="field"><label>Style du texte</label>
            <div class="pills">
              <button type="button" *ngFor="let f of fonts" class="pill" [class.active]="config.font === f.id"
                [attr.data-font]="f.id" (click)="config.font = f.id">{{ f.label }}</button>
            </div>
          </div>

          <div class="grid2">
            <div class="field"><label>Cadre</label>
              <div class="pills">
                <button type="button" *ngFor="let fr of frames" class="pill" [class.active]="config.frame === fr.id"
                  (click)="config.frame = fr.id">{{ fr.label }}</button>
              </div>
            </div>
            <div class="field"><label>Ornement</label>
              <div class="pills">
                <button type="button" *ngFor="let o of ornaments" class="pill" [class.active]="config.ornament === o.id"
                  (click)="config.ornament = o.id">{{ o.label }}</button>
              </div>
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
          <div class="invite" [class.guest]="guestView" [attr.data-model]="activeModel"
               [attr.data-font]="config.font || 'serif'" [attr.data-frame]="config.frame || 'double'"
               [attr.data-ornament]="config.ornament || 'flourish'">
            <div class="crest" *ngIf="activeModel === 'royal'" aria-hidden="true">♛</div>
            <div class="sunburst" *ngIf="activeModel === 'gold'" aria-hidden="true"></div>
            <div class="photo-hero" *ngIf="config.photo_data">
              <img [src]="config.photo_data" alt="Couverture" />
              <div class="photo-fade"></div>
            </div>
            <div class="monogram" *ngIf="!config.photo_data" aria-hidden="true">{{ monogram }}</div>
            <div class="ornament top" aria-hidden="true">{{ ornamentText }}</div>
            <p class="invite-eyebrow">Invitation</p>
            <h2 class="invite-title">{{ config.title || 'Notre mariage' }}</h2>
            <div class="couple">
              <span>{{ config.partner_one || 'Prénom 1' }}</span>
              <em>&amp;</em>
              <span>{{ config.partner_two || 'Prénom 2' }}</span>
            </div>
            <div class="ornament" aria-hidden="true">{{ ornamentText }}</div>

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
    .wrap[data-theme="botanical"], .wrap[data-theme="floral"] { --wash:#eef5ee; --paper:#fcfff9; --ink:#1b3326; --line:#d5e4d2; }
    .wrap[data-theme="gold"], .wrap[data-theme="royal"] { --wash:#fbf4df; --paper:#fffdf6; --ink:#2b2210; --line:#ead9ac; }
    .wrap[data-theme="blush"] { --wash:#fdf0f1; --paper:#fffafc; --ink:#3b2028; --line:#f0d7dd; }
    .wrap[data-theme="midnight"] { --wash:#1b2434; --paper:#1f293b; --ink:#f5efe2; --muted:#c3bda9; --line:#3b475c; }
    .wrap[data-theme="minimal"] { --wash:#f1f3f5; --paper:#ffffff; --ink:#111827; --muted:#6b7280; --line:#e5e7eb; }
    .wrap[data-theme="rustic"] { --wash:#f4eadb; --paper:#fcf6ec; --ink:#3d2c1e; --muted:#7a6350; --line:#dcc8ad; }
    .wrap[data-theme="modern"] { --wash:#eceff4; --paper:#ffffff; --ink:#101828; --muted:#667085; --line:#d0d5dd; }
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
    .models { display:grid; grid-template-columns:repeat(auto-fill,minmax(112px,1fr)); gap:.55rem; }
    .model-card { display:grid; gap:.35rem; padding:.4rem; border:1px solid var(--line); border-radius:12px; background:var(--paper); color:var(--ink); font:inherit; cursor:pointer; text-align:center; }
    .model-card.active { outline:2px solid var(--accent); }
    .mini { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:.2rem; height:70px; border:1px solid var(--m-color); border-radius:8px; background:linear-gradient(160deg, color-mix(in srgb, var(--m-color) 12%, #fff), #fff); color:var(--m-color); overflow:hidden; }
    .mini i { width:28px; height:1px; background:var(--m-color); opacity:.7; }
    .mini b { font-family:Georgia,serif; font-size:.85rem; font-weight:500; }
    .mini em { font-style:normal; font-size:.55rem; letter-spacing:.2em; }
    .model-card[data-model="midnight"] .mini { background:#1f293b; border-color:#c9a227; color:#e9d59b; }
    .model-card[data-model="royal"] .mini { background:#4a1220; border-color:#d4af37; color:#f3dfb0; }
    .model-card[data-model="rustic"] .mini { background:#f4e7d3; border-style:dashed; }
    .model-card[data-model="modern"] .mini { border-left:6px solid var(--m-color); align-items:flex-start; padding-left:.5rem; }
    .model-card[data-model="minimal"] .mini { border-width:0; border-left:1px solid var(--m-color); border-radius:0; }
    .model-card[data-model="gold"] .mini { background:radial-gradient(circle, #fbf0cc, #fff); }
    .model-card[data-model="blush"] .mini, .model-card[data-model="floral"] .mini { border-radius:30px 30px 8px 8px; }
    .model-label { font-size:.76rem; font-weight:700; }
    .pills { display:flex; gap:.4rem; flex-wrap:wrap; }
    .pill { padding:.42rem .72rem; border-radius:999px; border:1px solid var(--line); background:var(--paper); color:var(--ink); font:inherit; font-size:.8rem; font-weight:700; cursor:pointer; }
    .pill.active { background:var(--accent); color:#fff; border-color:var(--accent); }
    .pill[data-font="serif"] { font-family:Georgia,serif; }
    .pill[data-font="script"] { font-family:'Brush Script MT','Snell Roundhand',cursive; font-size:.95rem; }
    .pill[data-font="classic"] { font-family:'Palatino Linotype','Book Antiqua',serif; }
    .pill[data-font="sans"] { font-family:Inter,system-ui,sans-serif; letter-spacing:.03em; }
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

    .monogram { width:66px; height:66px; margin:0 auto .8rem; border-radius:50%; border:1px solid var(--accent); color:var(--accent); display:grid; place-items:center; font-family:Georgia,serif; font-size:1.45rem; letter-spacing:.04em; }
    .crest { font-size:2rem; color:var(--accent); line-height:1; margin-bottom:.5rem; }
    .sunburst { position:absolute; top:-120px; left:50%; transform:translateX(-50%); width:420px; height:420px; border-radius:50%; pointer-events:none; opacity:.12; background:repeating-conic-gradient(from 0deg, var(--accent) 0deg 4deg, transparent 4deg 12deg); }

    .invite[data-frame="double"]::before { content:''; position:absolute; inset:12px; border:1px solid var(--line); border-radius:14px; pointer-events:none; opacity:.9; }
    .invite[data-frame="double"]::after { content:''; position:absolute; inset:18px; border:1px solid var(--accent); border-radius:10px; pointer-events:none; opacity:.35; }
    .invite[data-frame="simple"]::before { content:''; position:absolute; inset:14px; border:1px solid var(--accent); border-radius:14px; pointer-events:none; opacity:.55; }
    .invite[data-frame="ornate"]::before, .invite[data-frame="ornate"]::after { content:'❧'; position:absolute; width:34px; height:34px; display:grid; place-items:center; color:var(--accent); font-size:1.3rem; pointer-events:none; }
    .invite[data-frame="ornate"]::before { top:12px; left:12px; }
    .invite[data-frame="ornate"]::after { bottom:12px; right:12px; transform:rotate(180deg); }
    .invite[data-frame="none"]::before, .invite[data-frame="none"]::after { display:none; }

    .invite[data-font="serif"] .invite-title, .invite[data-font="serif"] .couple, .invite[data-font="serif"] .venue { font-family:Georgia,'Times New Roman',serif; }
    .invite[data-font="script"] .invite-title, .invite[data-font="script"] .couple, .invite[data-font="script"] .venue { font-family:'Brush Script MT','Segoe Script','Snell Roundhand',cursive; font-weight:400; }
    .invite[data-font="script"] .couple { font-size:clamp(2rem,4vw,3rem); }
    .invite[data-font="sans"] .invite-title, .invite[data-font="sans"] .couple, .invite[data-font="sans"] .venue { font-family:Inter,system-ui,sans-serif; letter-spacing:.04em; font-weight:700; }
    .invite[data-font="classic"] .invite-title, .invite[data-font="classic"] .couple, .invite[data-font="classic"] .venue { font-family:'Palatino Linotype','Book Antiqua',Palatino,serif; }

    .invite[data-model="botanical"] { border-radius:120px 120px 22px 22px; background:linear-gradient(180deg,#f2f8ef 0,#fcfff9 42%); }
    .invite[data-model="botanical"] .ornament { color:#3f6f4f; }
    .invite[data-model="botanical"] .photo-hero { margin-top:-2.6rem; border-radius:100px 100px 0 0; }
    .invite[data-model="gold"] { background:radial-gradient(circle at 50% 0, #fdf3d4, #fffdf6 55%); }
    .invite[data-model="gold"] .invite-title, .invite[data-model="gold"] .invite-eyebrow { text-transform:uppercase; letter-spacing:.28em; }
    .invite[data-model="gold"] .couple { color:var(--accent); }
    .invite[data-model="blush"] { border-radius:26px; background:linear-gradient(160deg,#fff5f7,#fffafc); }
    .invite[data-model="blush"] .photo-hero { border-radius:18px 18px 0 0; }
    .invite[data-model="blush"] .when { background:linear-gradient(90deg,transparent,rgba(183,110,121,.12),transparent); padding:.8rem; }
    .invite[data-model="midnight"] { background:radial-gradient(circle at 20% 15%, rgba(201,162,39,.14), transparent 40%), radial-gradient(circle at 85% 80%, rgba(201,162,39,.1), transparent 40%), #1f293b; border-color:#3b475c; }
    .invite[data-model="midnight"] .ornament, .invite[data-model="midnight"] .invite-eyebrow, .invite[data-model="midnight"] .p-time, .invite[data-model="midnight"] .invite-foot strong { color:var(--accent); }
    .invite[data-model="midnight"] .photo-fade { background:linear-gradient(transparent,#1f293b); }
    .invite[data-model="midnight"] .rsvp-box { border-color:var(--accent); }
    .invite[data-model="minimal"] { text-align:left; border-radius:4px; border-left:5px solid var(--accent); }
    .invite[data-model="minimal"] .ornament, .invite[data-model="minimal"] .couple, .invite[data-model="minimal"] .when, .invite[data-model="minimal"] .program, .invite[data-model="minimal"] .invite-foot { align-items:flex-start; text-align:left; margin-left:0; }
    .invite[data-model="minimal"] .couple { flex-direction:row; gap:.6rem; flex-wrap:wrap; }
    .invite[data-model="minimal"] .program { max-width:none; }
    .invite[data-model="minimal"] .monogram { margin:0 0 1rem; border-radius:0; width:48px; height:48px; border-width:0; border-bottom:2px solid var(--accent); }
    .invite[data-model="rustic"] { background:repeating-linear-gradient(0deg,#fcf6ec,#fcf6ec 38px,#f7eee0 39px); border-style:dashed; border-radius:12px; }
    .invite[data-model="rustic"] .photo-hero { border-radius:120px 120px 0 0; }
    .invite[data-model="rustic"] .ornament { color:#a9743a; }
    .invite[data-model="royal"] { background:linear-gradient(180deg,#4a1220,#2c0a13); color:#f7ecd2; border-color:#d4af37; }
    .invite[data-model="royal"] .ornament, .invite[data-model="royal"] .invite-eyebrow, .invite[data-model="royal"] .p-time, .invite[data-model="royal"] .program h3, .invite[data-model="royal"] .rsvp-guest h3, .invite[data-model="royal"] .invite-foot strong { color:#e3c46f; }
    .invite[data-model="royal"] .muted, .invite[data-model="royal"] .address, .invite[data-model="royal"] .message, .invite[data-model="royal"] .dress, .invite[data-model="royal"] .invite-foot { color:#dfc9a6; }
    .invite[data-model="royal"] .photo-fade { background:linear-gradient(transparent,#2c0a13); }
    .invite[data-model="royal"] .rsvp-box, .invite[data-model="royal"] .choice button { border-color:#d4af37; }
    .invite[data-model="royal"] .choice button { color:#f7ecd2; }
    .invite[data-model="royal"] .rsvp-form input, .invite[data-model="royal"] .rsvp-form textarea { background:#3c1422; color:#f7ecd2; border-color:#8b6b3a; }
    .invite[data-model="modern"] { border-radius:14px; border-top:10px solid var(--accent); text-align:left; }
    .invite[data-model="modern"] .ornament, .invite[data-model="modern"] .couple, .invite[data-model="modern"] .when, .invite[data-model="modern"] .program, .invite[data-model="modern"] .invite-foot { align-items:flex-start; text-align:left; margin-left:0; }
    .invite[data-model="modern"] .couple { flex-direction:row; gap:.6rem; flex-wrap:wrap; font-weight:800; }
    .invite[data-model="modern"] .when { display:inline-flex; background:var(--accent); color:#fff; padding:.6rem 1rem; border-radius:8px; }
    .invite[data-model="modern"] .when span { color:#f3ead8; }
    .invite[data-model="modern"] .program { max-width:none; }
    .invite[data-model="modern"] .monogram { margin:0 0 1rem; border-radius:10px; width:54px; height:54px; }
    .invite[data-model="floral"] { background:radial-gradient(circle at 8% 8%, rgba(201,143,160,.18), transparent 32%), radial-gradient(circle at 92% 92%, rgba(63,111,79,.14), transparent 32%), #fffbf7; border-radius:26px; }
    .invite[data-model="floral"] .ornament { color:#b06b7d; font-size:1rem; }
    .invite[data-model="floral"] .monogram { border-radius:50% 50% 12px 12px; color:#b06b7d; border-color:#b06b7d; }

    .invite[data-ornament="stars"] .ornament { letter-spacing:.5em; }
    .invite[data-ornament="leaf"] .ornament { letter-spacing:.25em; }
    .invite[data-ornament="minimal"] .ornament { font-size:.6rem; opacity:.6; }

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
    { id: 'gold', label: 'Art Déco doré', color: '#b8860b' },
    { id: 'blush', label: 'Romantique', color: '#b76e79' },
    { id: 'midnight', label: 'Nuit étoilée', color: '#c9a227' },
    { id: 'minimal', label: 'Minimaliste', color: '#334155' },
    { id: 'rustic', label: 'Bohème rustique', color: '#a9743a' },
    { id: 'royal', label: 'Royal', color: '#8b1e3f' },
    { id: 'modern', label: 'Moderne', color: '#2563eb' },
    { id: 'floral', label: 'Floral luxe', color: '#b06b7d' },
  ];

  fonts = [
    { id: 'serif', label: 'Sérif' },
    { id: 'script', label: 'Manuscrite' },
    { id: 'classic', label: 'Classique' },
    { id: 'sans', label: 'Moderne' },
  ];

  frames = [
    { id: 'double', label: 'Double' },
    { id: 'simple', label: 'Simple' },
    { id: 'ornate', label: 'Orné' },
    { id: 'none', label: 'Sans cadre' },
  ];

  ornaments = [
    { id: 'flourish', label: 'Volutes' },
    { id: 'stars', label: 'Étoiles' },
    { id: 'leaf', label: 'Feuilles' },
    { id: 'minimal', label: 'Trait fin' },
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

  get activeModel(): string {
    return this.config.model || this.config.theme || 'classic';
  }

  get monogram(): string {
    const a = (this.config.partner_one || '').trim().charAt(0).toUpperCase();
    const b = (this.config.partner_two || '').trim().charAt(0).toUpperCase();
    return (a || 'A') + ' & ' + (b || 'B');
  }

  get ornamentText(): string {
    switch (this.config.ornament || 'flourish') {
      case 'stars': return '✦ ─── ✧ ─── ✦';
      case 'leaf': return '❧ ─── ❀ ─── ❧';
      case 'minimal': return '──────────';
      default: return '✦ ─── ❀ ─── ✦';
    }
  }

  setTheme(id: string): void {
    this.config.theme = id;
    this.config.model = id;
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
