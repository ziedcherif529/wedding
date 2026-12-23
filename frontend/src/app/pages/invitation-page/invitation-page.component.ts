import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { PublicNavComponent } from '../../components/public-nav/public-nav.component';
import { InvitationConfig, InvitationResponse, SmartLifeApiService } from '../../services/smartlife-api.service';

interface ThemeToken {
  id: string;
  label: string;
  tagline: string;
  color: string;
  accent2: string;
  paper: string;
  ink: string;
  muted: string;
  line: string;
  wash: string;
  motif: string;
  eyebrow: string;
  dark?: boolean;
}

const THEME_LIST: ThemeToken[] = [
  { id: 'disney', label: 'Conte de fées', tagline: 'Magie & étoiles', color: '#1d3b8b', accent2: '#d4af37', paper: '#f7f9ff', ink: '#15224a', muted: '#5a6691', line: '#d7def5', wash: '#e8eeff', motif: '✦', eyebrow: 'Il était une fois…' },
  { id: 'romantic', label: 'Romantique', tagline: 'Roses & bougies', color: '#9b2c4e', accent2: '#d98aa0', paper: '#fff7f8', ink: '#3b1c27', muted: '#8b6070', line: '#f1d6de', wash: '#fde9ee', motif: '♥', eyebrow: 'Notre histoire d’amour' },
  { id: 'traditional', label: 'Traditionnel', tagline: 'Zellige & héritage', color: '#9c4a2f', accent2: '#c9a227', paper: '#fcf7ec', ink: '#3b2418', muted: '#7c604c', line: '#e4d3b5', wash: '#f4e7cf', motif: '❖', eyebrow: 'Mariage traditionnel' },
  { id: 'turkish', label: 'Ottoman / Turc', tagline: 'Iznik & tulipes', color: '#0f5c5c', accent2: '#c9a227', paper: '#f7fbfa', ink: '#123333', muted: '#5b7c78', line: '#c8ded9', wash: '#e4f1ee', motif: '❀', eyebrow: 'Nikah & célébration' },
  { id: 'arabic', label: 'Arabe / Orient', tagline: 'Arabesques & lanternes', color: '#0f5c43', accent2: '#c9a227', paper: '#fdfaf2', ink: '#1c3329', muted: '#5f7566', line: '#dce6d4', wash: '#eef4e7', motif: '☾', eyebrow: 'فرح · Frah' },
  { id: 'floral', label: 'Floral', tagline: 'Jardin & pétales', color: '#5c7f63', accent2: '#c47d8e', paper: '#fffaf7', ink: '#2f3d31', muted: '#7a8779', line: '#e1e8db', wash: '#f3f7ef', motif: '❀', eyebrow: 'Jardin des amoureux' },
  { id: 'classic', label: 'Classique', tagline: 'Élégance intemporelle', color: '#1f4d3a', accent2: '#b8860b', paper: '#fffdf8', ink: '#1c1917', muted: '#6b6258', line: '#e8dfd0', wash: '#f6f1e6', motif: '✦', eyebrow: 'Invitation' },
  { id: 'gold', label: 'Art Déco doré', tagline: 'Or & géométrie', color: '#b8860b', accent2: '#8a6508', paper: '#fffdf6', ink: '#2b2210', muted: '#7a6537', line: '#ead9ac', wash: '#fbf4df', motif: '✧', eyebrow: 'Invitation' },
  { id: 'midnight', label: 'Nuit étoilée', tagline: 'Bleu nuit & or', color: '#c9a227', accent2: '#7c9cd6', paper: '#1f293b', ink: '#f5efe2', muted: '#c3bda9', line: '#3b475c', wash: '#1b2434', motif: '✦', eyebrow: 'Sous les étoiles', dark: true },
  { id: 'royal', label: 'Royal', tagline: 'Bordeaux & couronne', color: '#d4af37', accent2: '#8b1e3f', paper: '#2b0c16', ink: '#f7ecd2', muted: '#dfc9a6', line: '#6b3a49', wash: '#3c1220', motif: '♛', eyebrow: 'Célébration royale', dark: true },
  { id: 'minimal', label: 'Minimaliste', tagline: 'Lignes pures', color: '#334155', accent2: '#94a3b8', paper: '#ffffff', ink: '#111827', muted: '#6b7280', line: '#e5e7eb', wash: '#f1f3f5', motif: '—', eyebrow: 'Invitation' },
  { id: 'rustic', label: 'Bohème rustique', tagline: 'Lin & nature', color: '#a9743a', accent2: '#6b8c6e', paper: '#fcf6ec', ink: '#3d2c1e', muted: '#7a6350', line: '#dcc8ad', wash: '#f4eadb', motif: '❧', eyebrow: 'Invitation' },
  { id: 'modern', label: 'Moderne', tagline: 'Grandes lignes', color: '#2563eb', accent2: '#0ea5e9', paper: '#ffffff', ink: '#101828', muted: '#667085', line: '#d0d5dd', wash: '#eceff4', motif: '◆', eyebrow: 'Invitation' },
  { id: 'botanical', label: 'Botanique', tagline: 'Feuilles & vert doux', color: '#3f6f4f', accent2: '#8ba888', paper: '#fcfff9', ink: '#1b3326', muted: '#607b65', line: '#d5e4d2', wash: '#eef5ee', motif: '❧', eyebrow: 'Invitation' },
  { id: 'blush', label: 'Rose poudré', tagline: 'Douceur romantique', color: '#b76e79', accent2: '#d9a3ad', paper: '#fffafc', ink: '#3b2028', muted: '#8b6770', line: '#f0d7dd', wash: '#fdf0f1', motif: '❀', eyebrow: 'Invitation' },
];

const FORMAT_LIST = [
  { id: 'card', label: 'Carte digitale', desc: 'Une carte élégante, prête à partager et imprimer' },
  { id: 'video', label: 'Vidéo animée', desc: 'Séquence cinématique animée avec vos photos et textes' },
  { id: 'website', label: 'Site web', desc: 'Mini-site complet avec programme,RSVP et feuille de réponses' },
];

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
  theme: 'disney',
  format: 'card',
  model: 'classic',
  font: 'serif',
  frame: 'double',
  ornament: 'flourish',
  accent: '',
  photo_data: '',
  background_image_data: '',
  music_data: '',
  playful: false,
  welcome_message: "T7adher... hedhi invitation mta3 3ersi! ??",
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
    <main class="wrap" [attr.data-theme]="activeTheme" [attr.data-format]="activeFormat"
      [style.--paper]="theme.paper" [style.--ink]="theme.ink" [style.--muted]="theme.muted"
      [style.--line]="theme.line" [style.--wash]="theme.wash" [style.--accent]="effectiveAccent"
      [style.--accent2]="theme.accent2"
      [style.background-image]="config.background_image_data ? 'linear-gradient(rgba(248,243,234,.72),rgba(248,243,234,.82)), url(' + config.background_image_data + ')' : null"
      [style.background-size]="config.background_image_data ? 'cover' : null"
      [style.background-position]="config.background_image_data ? 'center' : null">
      <div class="ambient" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <audio #bgAudio *ngIf="config.music_data" [src]="config.music_data" loop></audio>
      <button type="button" class="music-fab" *ngIf="config.music_data" (click)="toggleMusic(bgAudio)">
        {{ musicPlaying ? '? Musique' : '? Lancer la musique' }}
      </button>

      <div class="fun-overlay" *ngIf="showWelcomePopup && config.playful">
        <div class="fun-card">
          <div class="fun-motif">{{ theme.motif }}</div>
          <p class="fun-eyebrow">Alerte mhemma ??</p>
          <h2>{{ config.welcome_message || "T7adher... hedhi invitation mta3 3ersi!" }}</h2>
          <p class="muted">Bch t7dhar wala? Jawbek ybadel kol chay...</p>
          <div class="fun-actions">
            <button type="button" class="btn primary" (click)="acceptInvite(bgAudio)">Wala, nemchi ! ??</button>
            <button type="button" class="btn soft no-run" [ngStyle]="noStyle" (mouseenter)="dodgeNo()" (click)="declineInvite()">Le, manemchich</button>
          </div>
          <p class="fun-note" *ngIf="noDodges > 0">El bouton "Le" mahouch m9ana3... jarreb marra okhra ?? ({{ noDodges }})</p>
        </div>
      </div>

      <div class="fun-overlay" *ngIf="showTricked">
        <div class="fun-card tricked">
          <div class="fun-motif big">??</div>
          <p class="fun-eyebrow">Gotcha / Mtghachech</p>
          <h2>Hahaha! Ma tnajjemch t9oul "le" ??</h2>
          <p class="muted">Hedhi invitation mta3 3ersi... el far7a ma tkammelch ble bik!</p>
          <div class="fun-actions">
            <button type="button" class="btn primary" (click)="showTricked=false; showWelcomePopup=false; acceptInvite(bgAudio)">Ok ok, nemchi ??</button>
          </div>
        </div>
      </div>

      <div class="gift-banner" *ngIf="giftBanner && owner && !guestView">
        <div class="gift-emoji">✦</div>
        <div>
          <strong>Votre cadeau e-wed est prêt : une e-invitation personnalisée offerte avec votre commande !</strong>
          <p>Choisissez le format (carte, vidéo ou site web) et le thème, personnalisez, enregistrez, puis partagez le lien.</p>
        </div>
      </div>

      <div class="owner-bar" *ngIf="owner && !guestView">
        <div>
          <p class="eyebrow">Cadeau inclus avec votre commande · {{ code }}</p>
          <h1>Votre invitation digitale signée e-wed</h1>
          <p class="sub">3 formats · {{ themes.length }} thèmes cohérents · feuille de réponses automatique.</p>
        </div>
                <div class="bar-actions">
          <button type="button" class="btn soft" (click)="copyLink()">{{ copied ? 'Lien copi? !' : 'Copier le lien' }}</button>
          <a class="btn soft link-btn" [href]="publicLink()" target="_blank" rel="noopener">Ouvrir le site</a>
          <button type="button" class="btn soft" (click)="guestView = true">Aper?u invit?</button>
          <button type="button" class="btn soft" (click)="exportResponses()">Feuille de r?ponses (Excel)</button>
          <button type="button" class="btn soft" (click)="print()">Imprimer / PDF</button>
          <button type="button" class="btn primary" (click)="save()" [disabled]="saving">{{ saving ? 'Enregistrement...' : 'Enregistrer' }}</button>
        </div>
      </div>

      <p class="error" *ngIf="error">{{ error }}</p>
      <p class="saved" *ngIf="saved">{{ saved }}</p>
      <div class="link-box" *ngIf="owner && !guestView">
        <label>Lien de votre invitation (? partager)</label>
        <div class="link-row">
          <input [value]="publicLink()" readonly (click)="$any($event.target).select()" />
          <button type="button" class="btn soft" (click)="copyLink()">{{ copied ? 'Copi? !' : 'Copier' }}</button>
          <a class="btn primary link-btn" [href]="publicLink()" target="_blank" rel="noopener">Ouvrir</a>
        </div>
        <p class="muted">Ce lien ouvre votre invitation (format {{ activeFormat === 'video' ? 'vid?o anim?e' : activeFormat === 'website' ? 'site web' : 'carte' }}). Enregistrez avant de partager.</p>
      </div>

      <div class="layout" *ngIf="!loading">
        <section class="editor panel" *ngIf="owner && !guestView">
          <div class="editor-head">
            <h2>Création guidée</h2>
            <p class="muted">Tout se met à jour en direct dans l'aperçu.</p>
          </div>

          <div class="field"><label>1 · Format de l'invitation</label>
            <div class="formats">
              <button type="button" *ngFor="let f of formats" class="format-card" [class.active]="activeFormat === f.id"
                (click)="config.format = f.id">
                <span class="f-icon">{{ f.id === 'card' ? '✉' : f.id === 'video' ? '▶' : '◈' }}</span>
                <strong>{{ f.label }}</strong>
                <small>{{ f.desc }}</small>
              </button>
            </div>
          </div>

          <div class="field"><label>2 · Thème ({{ themes.length }} univers)</label>
            <div class="models">
              <button type="button" *ngFor="let t of themes" class="model-card" [class.active]="activeTheme === t.id"
                [attr.data-model]="t.id" (click)="setTheme(t.id)" [title]="t.tagline">
                <span class="mini" [style.--m-color]="t.color" [style.--m-bg]="t.paper">
                  <i></i><b>{{ t.motif }}</b><em>A &amp; B</em>
                </span>
                <span class="model-label">{{ t.label }}</span>
                <small>{{ t.tagline }}</small>
              </button>
            </div>
          </div>

          <div class="field"><label>3 · Style du texte</label>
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

          <div class="field"><label>Couleur d'accent personnalisée (facultatif)</label>
            <div class="color-row">
              <input type="color" [(ngModel)]="accentPicker" (ngModelChange)="config.accent = accentPicker" />
              <input type="text" [(ngModel)]="config.accent" placeholder="Ex: #b8860b" maxlength="30" />
              <button type="button" class="btn soft small" (click)="config.accent = ''; accentPicker = theme.color">Réinitialiser</button>
            </div>
          </div>

          <div class="grid2">
            <div class="field"><label>Photo de couverture</label>
              <div class="photo-row">
                <img *ngIf="config.photo_data" [src]="config.photo_data" alt="Aper?u" class="photo-thumb" />
                <input type="file" accept="image/*" (change)="onPhoto($event)" />
                <button type="button" *ngIf="config.photo_data" class="btn soft small" (click)="config.photo_data = ''">Retirer</button>
              </div>
            </div>
            <div class="field"><label>Image de fond (import)</label>
              <div class="photo-row">
                <img *ngIf="config.background_image_data" [src]="config.background_image_data" alt="Fond" class="photo-thumb" />
                <input type="file" accept="image/*" (change)="onBackground($event)" />
                <button type="button" *ngIf="config.background_image_data" class="btn soft small" (click)="config.background_image_data = ''">Retirer</button>
              </div>
            </div>
          </div>

          <div class="field"><label>Musique / son (import mp3, wav...)</label>
            <div class="photo-row">
              <audio *ngIf="config.music_data" [src]="config.music_data" controls class="audio-preview"></audio>
              <input type="file" accept="audio/*" (change)="onMusic($event)" />
              <button type="button" *ngIf="config.music_data" class="btn soft small" (click)="config.music_data = ''">Retirer</button>
            </div>
          </div>

          <div class="field playful-box">
            <label class="check"><input type="checkbox" [(ngModel)]="config.playful" /> Activer le mode fun (site web)</label>
            <p class="muted">Popup de bienvenue, bouton "Non" qui s'enfuit, et page "mtghachech" ??</p>
            <input *ngIf="config.playful" [(ngModel)]="config.welcome_message" maxlength="240" placeholder="Message du popup de bienvenue" />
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

          <div class="sheet" *ngIf="rsvps.length">
            <div class="sheet-head">
              <h3>Feuille de réponses ({{ summary.total }})</h3>
              <button type="button" class="btn soft small" (click)="exportResponses()">Télécharger Excel / CSV</button>
            </div>
            <p class="totals">{{ summary.yes }} oui · {{ summary.no }} non · {{ summary.attending_people }} personne(s) attendue(s)</p>
            <div class="sheet-row" *ngFor="let r of rsvps">
              <strong>{{ r.name }}</strong>
              <span>{{ r.attending ? 'Participe (' + r.guests + ')' : 'Ne participe pas' }}</span>
              <em *ngIf="r.message">{{ r.message }}</em>
            </div>
          </div>
        </section>

        <section class="preview-col">
          <div class="rendered" [attr.data-format]="activeFormat" [attr.data-theme]="activeTheme"
               [attr.data-font]="config.font || 'serif'" [attr.data-frame]="config.frame || 'double'"
               [attr.data-ornament]="config.ornament || 'flourish'" [class.guest]="guestView">

            <div class="card-view" *ngIf="activeFormat === 'card'">
              <div class="invite">
                <div class="motif-bg" aria-hidden="true"></div>
                <div class="crest" aria-hidden="true">{{ theme.motif }}</div>
                <div class="photo-hero" *ngIf="config.photo_data">
                  <img [src]="config.photo_data" alt="Couverture" />
                  <div class="photo-fade"></div>
                </div>
                <div class="monogram" *ngIf="!config.photo_data" aria-hidden="true">{{ monogram }}</div>
                <div class="ornament top" aria-hidden="true">{{ ornamentText }}</div>
                <p class="invite-eyebrow">{{ theme.eyebrow }}</p>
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
                <ng-container *ngTemplateOutlet="rsvpGuest"></ng-container>
                <div class="invite-foot"><span>Offert par</span><strong>e-wed</strong><span>✦</span></div>
              </div>
            </div>

            <div class="video-view" *ngIf="activeFormat === 'video'">
              <div class="stage">
                <div class="stage-photo" *ngIf="config.photo_data"><img [src]="config.photo_data" alt="Couverture" /></div>
                <div class="sparkles" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
                <div class="scene" [attr.data-scene]="videoScene">
                  <div *ngIf="videoScene === 0" class="scene-in">
                    <div class="scene-motif">{{ theme.motif }}</div>
                    <p class="scene-eyebrow">{{ theme.eyebrow }}</p>
                    <h2 class="scene-title">{{ config.title || 'Notre mariage' }}</h2>
                    <div class="scene-couple">{{ config.partner_one || 'Prénom 1' }} <em>&amp;</em> {{ config.partner_two || 'Prénom 2' }}</div>
                  </div>
                  <div *ngIf="videoScene === 1" class="scene-in">
                    <div class="scene-motif">{{ theme.motif }}</div>
                    <p class="scene-eyebrow">Le grand jour</p>
                    <h2 class="scene-big">{{ prettyDate(config.event_date) || 'Date à confirmer' }}</h2>
                    <p class="scene-sub">{{ config.event_time }} <span *ngIf="daysLeft != null">· J-{{ daysLeft }}</span></p>
                  </div>
                  <div *ngIf="videoScene === 2" class="scene-in">
                    <div class="scene-motif">{{ theme.motif }}</div>
                    <p class="scene-eyebrow">Nous nous retrouvons</p>
                    <h2 class="scene-big">{{ config.venue || 'Lieu à confirmer' }}</h2>
                    <p class="scene-sub">{{ config.address }}</p>
                  </div>
                  <div *ngIf="videoScene === 3" class="scene-in">
                    <p class="scene-eyebrow">Programme</p>
                    <div class="scene-list" *ngFor="let p of config.program">
                      <b>{{ p.time }}</b><span>{{ p.label }}</span>
                    </div>
                  </div>
                  <div *ngIf="videoScene === 4" class="scene-in">
                    <div class="scene-motif">{{ theme.motif }}</div>
                    <p class="scene-message">{{ config.message }}</p>
                    <p class="scene-sub" *ngIf="config.dress_code">Dress code : {{ config.dress_code }}</p>
                  </div>
                  <div *ngIf="videoScene === 5" class="scene-in">
                    <div class="scene-motif">{{ theme.motif }}</div>
                    <h2 class="scene-title">Nous serions honorés de vous compter parmi nous</h2>
                    <ng-container *ngTemplateOutlet="rsvpGuest"></ng-container>
                    <p class="scene-sub" *ngIf="config.rsvp_contact">Contact : {{ config.rsvp_contact }}</p>
                  </div>
                </div>
                <div class="stage-controls">
                  <button type="button" (click)="toggleVideo()" [title]="videoPlaying ? 'Pause' : 'Lecture'">{{ videoPlaying ? '❚❚' : '▶' }}</button>
                  <div class="stage-dots">
                    <button type="button" *ngFor="let s of videoScenes; let i = index" [class.active]="videoScene === i" (click)="goScene(i)"></button>
                  </div>
                  <button type="button" (click)="fullscreen($event)" title="Plein écran">⛶</button>
                </div>
                <div class="stage-progress"><i [style.width.%]="videoProgress"></i></div>
              </div>
              <p class="video-hint">Format vidéo animée · {{ videoScenes.length }} scènes · lecture automatique</p>
            </div>

            <div class="site-view" *ngIf="activeFormat === 'website'">
              <div class="site">
                <header class="site-nav">
                  <span class="site-brand">{{ theme.motif }} {{ config.partner_one || 'A' }} &amp; {{ config.partner_two || 'B' }}</span>
                  <div class="site-links"><a href="#site-programme">Programme</a><a href="#site-lieu">Lieu</a><a href="#site-rsvp">RSVP</a></div>
                </header>
                <section class="site-hero">
                  <div class="motif-bg" aria-hidden="true"></div>
                  <img *ngIf="config.photo_data" [src]="config.photo_data" alt="Couverture" class="site-photo" />
                  <p class="site-eyebrow">{{ theme.eyebrow }}</p>
                  <h2>{{ config.title || 'Notre mariage' }}</h2>
                  <div class="site-couple">{{ config.partner_one || 'Prénom 1' }} <em>&amp;</em> {{ config.partner_two || 'Prénom 2' }}</div>
                  <p class="site-date">{{ prettyDate(config.event_date) }} <span *ngIf="config.event_time">· {{ config.event_time }}</span></p>
                  <div class="countdown" *ngIf="config.show_countdown && daysLeft != null">J-{{ daysLeft }} avant le grand jour</div>
                </section>
                <section class="site-section">
                  <div class="ornament" aria-hidden="true">{{ ornamentText }}</div>
                  <p class="message">{{ config.message }}</p>
                </section>
                <section class="site-section" id="site-programme" *ngIf="config.program.length">
                  <h3>Programme</h3>
                  <div class="program">
                    <div class="program-row" *ngFor="let p of config.program">
                      <span class="p-time">{{ p.time }}</span><span class="p-line"></span><span class="p-label">{{ p.label }}</span>
                    </div>
                  </div>
                </section>
                <section class="site-section" id="site-lieu">
                  <h3>Lieu &amp; accès</h3>
                  <p class="site-venue">{{ config.venue }}</p>
                  <p class="address">{{ config.address }}</p>
                  <p class="dress" *ngIf="config.dress_code"><strong>Dress code :</strong> {{ config.dress_code }}</p>
                </section>
                <section class="site-section" id="site-rsvp" *ngIf="config.show_rsvp">
                  <h3>Confirmez votre présence</h3>
                  <p class="site-venue" *ngIf="config.rsvp_contact">Contact : {{ config.rsvp_contact }}</p>
                  <ng-container *ngTemplateOutlet="rsvpGuest"></ng-container>
                  <div class="site-summary" *ngIf="summary.total">
                    <strong>{{ summary.yes }} confirmation(s) · {{ summary.attending_people }} personne(s) attendue(s)</strong>
                    <div class="site-chips"><span *ngFor="let r of rsvps.slice(0, 12)">{{ r.name }} {{ r.attending ? '✓' : '—' }}</span></div>
                  </div>
                </section>
                <footer class="site-foot">Invitation offerte par <strong>e-wed</strong> {{ theme.motif }}</footer>
              </div>
            </div>
          </div>

                    <div class="guest-actions" *ngIf="guestView">
            <button type="button" class="btn soft" (click)="print()">Imprimer / Enregistrer en PDF</button>
            <button type="button" class="btn soft" *ngIf="owner" (click)="guestView = false">Retour ? la personnalisation</button>
            <button type="button" class="btn soft" (click)="copyLink()">{{ copied ? 'Lien copi? !' : 'Copier le lien du site' }}</button>
            <button type="button" class="btn soft" (click)="share()">Partager l'invitation</button>
          </div>
          <p class="gift-note" *ngIf="owner && !guestView">Cadeau e-wed : votre invitation est incluse et illimit?e pour chaque commande.</p>
        </section>
      </div>
    </main>

    <ng-template #rsvpGuest>
      <div class="rsvp-guest" *ngIf="guestView && config.show_rsvp">
        <h3>Confirmer votre pr?sence</h3>
        <p class="muted" *ngIf="summary.total">{{ summary.yes }} confirmation(s) ? {{ summary.attending_people }} personne(s) attendue(s)</p>
        <p class="success" *ngIf="rsvpDone">Merci ! Votre r?ponse a bien ?t? enregistr?e.</p>
        <div class="rsvp-form" *ngIf="!rsvpDone">
          <input [(ngModel)]="guest.name" placeholder="Votre nom" maxlength="120" />
          <div class="choice">
            <button type="button" [class.active]="guest.attending" (click)="guest.attending = true">Je participe</button>
            <button type="button" [class.active]="!guest.attending" (click)="guest.attending = false">D?sol?, absent(e)</button>
          </div>
          <input type="number" min="1" max="30" *ngIf="guest.attending" [(ngModel)]="guest.guests" />
          <textarea rows="2" [(ngModel)]="guest.message" placeholder="Un petit mot (facultatif)" maxlength="400"></textarea>
          <button type="button" class="btn primary" (click)="sendRsvp()" [disabled]="rsvpSending">{{ rsvpSending ? 'Envoi...' : 'Envoyer ma r?ponse' }}</button>
        </div>
      </div>
    </ng-template>
  `,
  styles: [`
    :host { display:block; }
    .wrap { --accent:#1d3b8b; --accent2:#d4af37; --paper:#f7f9ff; --ink:#15224a; --muted:#5a6691; --line:#d7def5; --wash:#e8eeff;
      min-height:calc(100vh - 62px); padding:2.5rem 5vw 4rem; color:var(--ink); font-family:Inter,system-ui,sans-serif;
      background:radial-gradient(circle at 10% 10%, var(--wash), transparent 45%), radial-gradient(circle at 90% 20%, color-mix(in srgb, var(--accent2) 12%, transparent), transparent 40%), #f8f3ea;
      position:relative; overflow:hidden; }
    .ambient i { position:absolute; width:260px; height:260px; border-radius:50%; border:1px solid var(--line); opacity:.45; pointer-events:none; }
    .ambient i:nth-child(1){ top:-90px; right:-60px; } .ambient i:nth-child(2){ bottom:-120px; left:-60px; width:340px; height:340px; }
    .ambient i:nth-child(3){ top:45%; left:3%; width:120px; height:120px; } .ambient i:nth-child(4){ top:20%; right:8%; width:90px; height:90px; }
    .gift-banner { position:relative; z-index:1; max-width:1400px; margin:0 auto 1.2rem; padding:1rem 1.3rem; border:1px solid #e6cf94; border-radius:18px; background:linear-gradient(120deg,#fdf4dc,#f6fbf4); display:flex; align-items:center; gap:1rem; box-shadow:0 12px 30px rgba(124,86,8,.08); }
    .gift-emoji { flex:none; width:44px; height:44px; border-radius:14px; background:#7c5608; color:#fff; display:grid; place-items:center; font-size:1.5rem; }
    .gift-banner strong { display:block; color:#3b2a06; font-size:1.02rem; }
    .gift-banner p { margin:.3rem 0 0; color:#57534e; font-size:.88rem; }
    .owner-bar { position:relative; z-index:1; max-width:1400px; margin:0 auto 1.5rem; display:flex; justify-content:space-between; align-items:end; gap:1.5rem; flex-wrap:wrap; }
    .eyebrow { color:var(--accent); text-transform:uppercase; font-size:.72rem; letter-spacing:.14em; font-weight:800; margin:0 0 .4rem; }
    h1 { margin:0 0 .4rem; font-family:Georgia,'Times New Roman',serif; font-size:clamp(1.6rem,3vw,2.4rem); color:#1c1917; }
    .sub, .muted { color:#6b6258; margin:0; font-size:.9rem; }
    .bar-actions { display:flex; gap:.5rem; flex-wrap:wrap; }
    .btn { border:1px solid #ded6c8; border-radius:10px; padding:.7rem 1rem; font:inherit; font-weight:700; cursor:pointer; background:#fff; color:#1c1917; }
    .btn.primary { background:#1f4d3a; color:#fff; border-color:#1f4d3a; }
    .btn.soft:hover { border-color:#1f4d3a; }
    .link-btn { text-decoration:none; display:inline-flex; align-items:center; }
    .link-box { position:relative; z-index:1; max-width:1400px; margin:0 auto 1rem; padding:1rem; border:1px solid #e8dfd0; border-radius:14px; background:#fff; }
    .link-box label { display:block; font-weight:800; font-size:.82rem; margin-bottom:.45rem; color:#1c1917; }
    .link-row { display:flex; gap:.5rem; flex-wrap:wrap; }
    .link-row input { flex:1; min-width:220px; padding:.7rem .8rem; border:1px solid #e2d9c9; border-radius:10px; font:inherit; font-size:.88rem; background:#fbfaf7; color:#1c1917; }
    .link-box .muted { margin:.5rem 0 0; }
    .btn.small { padding:.4rem .65rem; font-size:.82rem; }
    .btn:disabled { opacity:.6; cursor:wait; }
    .error { color:#b91c1c; margin:0 auto 1rem; max-width:1400px; }
    .saved { color:#166534; margin:0 auto 1rem; max-width:1400px; font-weight:700; }
    .layout { position:relative; z-index:1; max-width:1400px; margin:0 auto; display:grid; grid-template-columns:minmax(0,1fr) minmax(340px,1.05fr); gap:2rem; align-items:start; }
    .layout:has(.editor:not(*)) { grid-template-columns:minmax(0,720px); justify-content:center; }
    .panel { background:#fff; border:1px solid #e8dfd0; border-radius:20px; padding:1.5rem; box-shadow:0 14px 40px rgba(28,25,23,.06); }
    .editor-head h2 { margin:0 0 .25rem; font-family:Georgia,serif; font-size:1.3rem; }
    .field { margin-top:1rem; display:grid; gap:.4rem; }
    .field > label { font-weight:750; font-size:.82rem; color:#1c1917; }
    .grid2 { display:grid; grid-template-columns:1fr 1fr; gap:.6rem 1rem; }
    .span2 { grid-column:1 / -1; }
    .field input[type="text"], .field input:not([type]), .field input[type="date"], .field textarea,
    .rsvp-form input, .rsvp-form textarea { width:100%; box-sizing:border-box; padding:.65rem .75rem; border:1px solid #e2d9c9; border-radius:10px; font:inherit; font-size:.9rem; background:#fff; color:#1c1917; }
    .formats { display:grid; grid-template-columns:repeat(3,1fr); gap:.55rem; }
    .format-card { display:grid; gap:.2rem; padding:.75rem; border:1px solid #e5dccd; border-radius:12px; background:#fff; text-align:left; cursor:pointer; font:inherit; color:#1c1917; }
    .format-card.active { border-color:#1f4d3a; box-shadow:0 0 0 2px rgba(31,77,58,.18); background:#f7fbf8; }
    .f-icon { font-size:1.2rem; color:#1f4d3a; }
    .format-card strong { font-size:.85rem; }
    .format-card small { font-size:.72rem; color:#6b6258; line-height:1.35; }
    .models { display:grid; grid-template-columns:repeat(auto-fill,minmax(112px,1fr)); gap:.55rem; }
    .model-card { display:grid; gap:.25rem; padding:.4rem; border:1px solid #e5dccd; border-radius:12px; background:#fff; color:#1c1917; font:inherit; cursor:pointer; text-align:center; }
    .model-card.active { outline:2px solid #1f4d3a; }
    .mini { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:.15rem; height:66px; border:1px solid var(--m-color); border-radius:8px; background:linear-gradient(160deg, color-mix(in srgb, var(--m-color) 14%, var(--m-bg)), var(--m-bg)); color:var(--m-color); overflow:hidden; }
    .mini i { width:26px; height:1px; background:var(--m-color); opacity:.7; }
    .mini b { font-size:1rem; font-weight:400; }
    .mini em { font-style:normal; font-family:Georgia,serif; font-size:.68rem; }
    .model-label { font-size:.76rem; font-weight:700; }
    .model-card small { font-size:.65rem; color:#6b6258; }
    .pills { display:flex; gap:.4rem; flex-wrap:wrap; }
    .pill { padding:.42rem .72rem; border-radius:999px; border:1px solid #e5dccd; background:#fff; color:#1c1917; font:inherit; font-size:.8rem; font-weight:700; cursor:pointer; }
    .pill.active { background:#1f4d3a; color:#fff; border-color:#1f4d3a; }
    .pill[data-font="serif"] { font-family:Georgia,serif; }
    .pill[data-font="script"] { font-family:'Brush Script MT','Snell Roundhand',cursive; font-size:.95rem; }
    .pill[data-font="classic"] { font-family:'Palatino Linotype','Book Antiqua',serif; }
    .pill[data-font="sans"] { font-family:Inter,system-ui,sans-serif; }
    .color-row, .photo-row { display:flex; align-items:center; gap:.6rem; flex-wrap:wrap; }
    .color-row input[type="color"] { width:42px; height:36px; border:1px solid #e2d9c9; border-radius:8px; padding:2px; background:#fff; }
    .color-row input[type="text"] { flex:1; min-width:120px; padding:.6rem .75rem; border:1px solid #e2d9c9; border-radius:10px; font:inherit; background:#fff; color:#1c1917; }
    .photo-thumb { width:56px; height:56px; object-fit:cover; border-radius:10px; border:1px solid #e2d9c9; }
    .photo-row input[type="file"] { font-size:.8rem; }
    .program-edit { display:grid; grid-template-columns:90px 1fr auto; gap:.45rem; margin-bottom:.45rem; }
    .toggles { gap:.45rem; align-content:center; }
    .check { display:flex; align-items:center; gap:.5rem; font-weight:600; font-size:.85rem; cursor:pointer; }
    .sheet { margin-top:1.5rem; border-top:1px solid #e8dfd0; padding-top:1rem; }
    .sheet-head { display:flex; justify-content:space-between; align-items:center; gap:.5rem; flex-wrap:wrap; }
    .sheet h3 { font-size:.95rem; margin:0 0 .5rem; }
    .totals { font-size:.82rem; font-weight:700; color:#1f4d3a; margin:0 0 .6rem; }
    .sheet-row { display:flex; gap:.6rem; flex-wrap:wrap; align-items:center; padding:.4rem 0; border-bottom:1px solid #eee7da; font-size:.85rem; }
    .sheet-row em { color:#6b6258; }
    .preview-col { position:sticky; top:1rem; display:grid; gap:1rem; justify-items:center; }
    .rendered { width:100%; max-width:640px; color:var(--ink); }
    .rendered.guest { max-width:760px; }
    .card-view { background:var(--paper); border:1px solid var(--line); border-radius:22px; box-shadow:0 24px 60px rgba(28,25,23,.14); overflow:hidden; }
    .invite { background:var(--paper); color:var(--ink); padding:2.6rem 2.2rem; text-align:center; position:relative; overflow:hidden; }
    .invite::before { content:''; position:absolute; inset:12px; border:1px solid var(--line); border-radius:14px; pointer-events:none; opacity:.9; }
    .invite::after { content:''; position:absolute; inset:18px; border:1px solid var(--accent); border-radius:10px; pointer-events:none; opacity:.3; }
    .rendered[data-frame="simple"] .invite::after { display:none; }
    .rendered[data-frame="ornate"] .invite::before { border-style:double; border-width:3px; }
    .rendered[data-frame="ornate"] .invite::after { content:'❧'; inset:auto; top:14px; left:16px; width:30px; height:30px; border:0; opacity:.8; font-size:1.3rem; color:var(--accent); }
    .rendered[data-frame="none"] .invite::before, .rendered[data-frame="none"] .invite::after { display:none; }
    .motif-bg { position:absolute; inset:0; pointer-events:none; opacity:.14; background-size:34px 34px; }
    .rendered[data-theme="traditional"] .motif-bg { background-image:repeating-conic-gradient(var(--accent) 0% 25%, transparent 0% 50%); }
    .rendered[data-theme="turkish"] .motif-bg { background-image:radial-gradient(circle at 50% 50%, var(--accent) 1.5px, transparent 2px), repeating-linear-gradient(45deg, transparent 0 16px, var(--accent2) 16px 17px); }
    .rendered[data-theme="arabic"] .motif-bg { background-image:radial-gradient(circle at 0 0, transparent 28px, var(--accent) 29px, transparent 30px), radial-gradient(circle at 100% 100%, transparent 28px, var(--accent2) 29px, transparent 30px); }
    .rendered[data-theme="disney"] .motif-bg { background-image:radial-gradient(circle, var(--accent2) 1px, transparent 1.5px); background-size:42px 42px; }
    .rendered[data-theme="floral"] .motif-bg, .rendered[data-theme="romantic"] .motif-bg, .rendered[data-theme="blush"] .motif-bg { background-image:radial-gradient(circle at 25% 25%, var(--accent2) 2px, transparent 3px); }
    .crest { position:relative; font-size:1.8rem; color:var(--accent); line-height:1; margin-bottom:.5rem; }
    .photo-hero { position:relative; margin:-2.6rem -2.2rem 1.8rem; height:220px; overflow:hidden; }
    .photo-hero img { width:100%; height:100%; object-fit:cover; display:block; }
    .photo-fade { position:absolute; inset:auto 0 0; height:70px; background:linear-gradient(transparent, var(--paper)); }
    .monogram { position:relative; width:66px; height:66px; margin:0 auto .8rem; border-radius:50%; border:1px solid var(--accent); color:var(--accent); display:grid; place-items:center; font-family:Georgia,serif; font-size:1.3rem; }
    .ornament { position:relative; color:var(--accent); letter-spacing:.35em; font-size:.75rem; margin:1.1rem 0; opacity:.85; }
    .ornament.top { margin-top:0; }
    .invite-eyebrow, .site-eyebrow, .scene-eyebrow { position:relative; color:var(--accent); text-transform:uppercase; letter-spacing:.28em; font-size:.72rem; font-weight:800; margin:0; }
    .invite-title { position:relative; font-size:clamp(1.6rem,3vw,2.3rem); font-weight:500; margin:.5rem 0 1rem; letter-spacing:.02em; font-family:Georgia,'Times New Roman',serif; }
    .couple, .site-couple, .scene-couple { position:relative; display:flex; flex-direction:column; align-items:center; gap:.2rem; font-size:clamp(1.5rem,3.4vw,2.4rem); font-family:Georgia,'Times New Roman',serif; }
    .couple em, .site-couple em, .scene-couple em { font-style:italic; color:var(--accent); font-size:1.3rem; }
    .rendered[data-font="script"] .invite-title, .rendered[data-font="script"] .couple, .rendered[data-font="script"] .site-couple, .rendered[data-font="script"] .scene-couple, .rendered[data-font="script"] .venue { font-family:'Brush Script MT','Segoe Script','Snell Roundhand',cursive; font-weight:400; }
    .rendered[data-font="sans"] .invite-title, .rendered[data-font="sans"] .couple, .rendered[data-font="sans"] .site-couple, .rendered[data-font="sans"] .venue { font-family:Inter,system-ui,sans-serif; font-weight:700; }
    .rendered[data-font="classic"] .invite-title, .rendered[data-font="classic"] .couple, .rendered[data-font="classic"] .site-couple, .rendered[data-font="classic"] .venue { font-family:'Palatino Linotype','Book Antiqua',Palatino,serif; }
    .rendered[data-ornament="stars"] .ornament { letter-spacing:.5em; }
    .rendered[data-ornament="minimal"] .ornament { font-size:.6rem; opacity:.6; }
    .when { position:relative; display:grid; gap:.2rem; margin-top:1.2rem; }
    .when strong { font-size:1.1rem; text-transform:capitalize; }
    .when span { color:var(--muted); }
    .venue { position:relative; font-size:1.15rem; margin:.9rem 0 .15rem; font-family:Georgia,serif; }
    .address { color:var(--muted); font-size:.88rem; margin:0; }
    .countdown { position:relative; display:inline-block; margin:1.2rem 0 .4rem; padding:.4rem .9rem; border-radius:999px; background:var(--accent); color:#fff; font-size:.78rem; font-weight:700; letter-spacing:.05em; }
    .message { position:relative; max-width:460px; margin:1.4rem auto; line-height:1.8; font-family:Georgia,serif; font-style:italic; font-size:.98rem; color:var(--muted); white-space:pre-line; }
    .program { position:relative; margin:1.4rem auto; max-width:380px; text-align:left; }
    .program h3, .rsvp-guest h3, .site-section h3 { font-family:Georgia,serif; text-align:center; color:var(--accent); font-size:1.05rem; margin:0 0 .8rem; }
    .program-row { display:flex; align-items:center; gap:.7rem; margin:.45rem 0; font-size:.9rem; }
    .p-time { font-weight:800; color:var(--accent); min-width:52px; }
    .p-line { flex:1; height:1px; background:var(--line); }
    .p-label { flex:1.4; }
    .dress { font-size:.86rem; color:var(--muted); margin:1.2rem 0; }
    .rsvp-box { position:relative; margin-top:1.4rem; padding:1rem; border:1px dashed var(--accent); border-radius:12px; }
    .rsvp-box strong { color:var(--accent); }
    .rsvp-box p { margin:.35rem 0 0; color:var(--muted); font-size:.85rem; }
    .rsvp-guest { position:relative; margin-top:1.6rem; padding-top:1.2rem; border-top:1px solid var(--line); text-align:left; }
    .rsvp-form { display:grid; gap:.6rem; }
    .choice { display:flex; gap:.5rem; }
    .choice button { flex:1; padding:.6rem; border-radius:10px; border:1px solid var(--line); background:transparent; color:var(--ink); font:inherit; font-weight:700; cursor:pointer; }
    .choice button.active { background:var(--accent); color:#fff; border-color:var(--accent); }
    .success { color:#166534; font-weight:700; text-align:center; }
    .rendered[data-theme="midnight"] .success, .rendered[data-theme="royal"] .success { color:#86efac; }
    .invite-foot, .site-foot { position:relative; margin-top:1.8rem; display:flex; justify-content:center; gap:.4rem; align-items:center; font-size:.75rem; color:var(--muted); }
    .invite-foot strong, .site-foot strong { color:var(--accent); }
    .guest-actions { display:flex; gap:.5rem; flex-wrap:wrap; justify-content:center; }
    .gift-note { color:#6b6258; font-size:.8rem; text-align:center; }
    .playful-box { background:#fff8ed; border:1px dashed #f0c36a; border-radius:12px; padding:.8rem; }
    .audio-preview { max-width:220px; height:34px; }
    .music-fab { position:fixed; right:1rem; bottom:1rem; z-index:60; border:0; border-radius:999px; padding:.75rem 1rem; background:#1f4d3a; color:#fff; font:inherit; font-weight:800; box-shadow:0 10px 24px rgba(0,0,0,.2); cursor:pointer; }
    .fun-overlay { position:fixed; inset:0; z-index:80; background:rgba(28,25,23,.52); display:grid; place-items:center; padding:1rem; backdrop-filter:blur(4px); }
    .fun-card { width:min(560px,100%); background:#fffaf2; color:#1c1917; border:1px solid #ecdcb8; border-radius:24px; padding:2rem 1.5rem; text-align:center; box-shadow:0 24px 70px rgba(0,0,0,.28); }
    .fun-card.tricked { background:#fff5f5; border-color:#f3caca; }
    .fun-motif { font-size:2rem; color:#b8860b; margin-bottom:.4rem; }
    .fun-motif.big { font-size:3.2rem; }
    .fun-eyebrow { color:#7c5608; font-size:.75rem; font-weight:800; text-transform:uppercase; letter-spacing:.14em; margin:0 0 .5rem; }
    .fun-card h2 { margin:0 0 .7rem; font-family:Georgia,serif; font-size:clamp(1.5rem,3.4vw,2.2rem); line-height:1.2; }
    .fun-actions { display:flex; gap:.7rem; justify-content:center; align-items:center; flex-wrap:wrap; margin-top:1.2rem; min-height:56px; }
    .no-run { transition:transform .18s ease; }
    .fun-note { margin:1rem 0 0; color:#9a5b00; font-size:.84rem; font-weight:700; }

    .video-view { display:grid; gap:.6rem; }
    .stage { position:relative; aspect-ratio:16/10; border-radius:20px; overflow:hidden; background:var(--paper); color:var(--ink); border:1px solid var(--line); box-shadow:0 24px 60px rgba(28,25,23,.18); }
    .stage-photo { position:absolute; inset:0; opacity:.35; }
    .stage-photo img { width:100%; height:100%; object-fit:cover; animation:kenburns 22s ease-in-out infinite alternate; }
    @keyframes kenburns { from { transform:scale(1); } to { transform:scale(1.14); } }
    .sparkles i { position:absolute; width:6px; height:6px; border-radius:50%; background:var(--accent2); box-shadow:0 0 12px var(--accent2); opacity:.7; animation:twinkle 3s ease-in-out infinite; }
    .sparkles i:nth-child(1){ top:14%; left:18%; } .sparkles i:nth-child(2){ top:26%; right:22%; animation-delay:.5s; }
    .sparkles i:nth-child(3){ bottom:24%; left:28%; animation-delay:1s; } .sparkles i:nth-child(4){ bottom:18%; right:16%; animation-delay:1.5s; }
    .sparkles i:nth-child(5){ top:60%; left:8%; animation-delay:.8s; } .sparkles i:nth-child(6){ top:12%; right:40%; animation-delay:1.3s; }
    @keyframes twinkle { 0%,100% { opacity:.2; transform:scale(.7); } 50% { opacity:1; transform:scale(1.3); } }
    .scene { position:absolute; inset:0 0 48px; display:grid; place-items:center; padding:1.5rem; text-align:center; }
    .scene-in { animation:sceneIn .9s ease both; max-width:90%; }
    @keyframes sceneIn { from { opacity:0; transform:translateY(18px) scale(.97); } to { opacity:1; transform:none; } }
    .scene-motif { color:var(--accent); font-size:1.5rem; margin-bottom:.4rem; }
    .scene-title { font-family:Georgia,serif; font-size:clamp(1.3rem,3vw,2rem); font-weight:500; margin:.4rem 0; }
    .scene-big { font-family:Georgia,serif; font-size:clamp(1.5rem,3.4vw,2.3rem); font-weight:500; margin:.5rem 0; text-transform:capitalize; }
    .scene-sub { color:var(--muted); font-size:.9rem; margin:.5rem 0; }
    .scene-message { font-family:Georgia,serif; font-style:italic; font-size:1rem; line-height:1.7; max-width:440px; margin:0 auto .8rem; }
    .scene-list { display:flex; gap:.8rem; justify-content:center; font-size:.9rem; padding:.25rem 0; }
    .scene-list b { color:var(--accent); min-width:52px; text-align:right; }
    .scene .rsvp-guest { margin-top:.6rem; padding-top:.6rem; max-width:340px; margin-inline:auto; }
    .stage-controls { position:absolute; left:0; right:0; bottom:0; height:48px; display:flex; align-items:center; justify-content:space-between; padding:0 1rem; background:color-mix(in srgb, var(--paper) 85%, transparent); backdrop-filter:blur(6px); }
    .stage-controls > button { border:0; background:var(--accent); color:#fff; width:32px; height:32px; border-radius:50%; cursor:pointer; font-size:.8rem; }
    .stage-dots { display:flex; gap:.4rem; }
    .stage-dots button { width:8px; height:8px; border-radius:50%; border:0; background:var(--line); cursor:pointer; padding:0; }
    .stage-dots button.active { background:var(--accent); width:22px; border-radius:999px; }
    .stage-progress { position:absolute; left:0; right:0; bottom:0; height:3px; background:var(--line); }
    .stage-progress i { display:block; height:100%; background:var(--accent2); transition:width .2s linear; }
    .video-hint { text-align:center; font-size:.78rem; color:#6b6258; margin:0; }

    .site { background:var(--paper); color:var(--ink); border:1px solid var(--line); border-radius:20px; overflow:hidden; box-shadow:0 24px 60px rgba(28,25,23,.14); max-height:820px; overflow-y:auto; scroll-behavior:smooth; }
    .site-nav { position:sticky; top:0; z-index:2; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:.5rem; padding:.7rem 1.2rem; background:color-mix(in srgb, var(--paper) 92%, transparent); backdrop-filter:blur(8px); border-bottom:1px solid var(--line); font-size:.8rem; }
    .site-brand { font-family:Georgia,serif; font-weight:700; color:var(--accent); }
    .site-links { display:flex; gap:.8rem; }
    .site-links a { color:var(--muted); text-decoration:none; font-weight:700; }
    .site-hero { position:relative; padding:3rem 1.6rem 2.6rem; text-align:center; overflow:hidden; background:linear-gradient(180deg, color-mix(in srgb, var(--accent) 9%, var(--paper)), var(--paper)); }
    .site-photo { width:100%; max-height:220px; object-fit:cover; display:block; margin:-3rem -1.6rem 1.6rem; }
    .site-hero h2 { font-family:Georgia,serif; font-weight:500; font-size:clamp(1.6rem,3.4vw,2.4rem); margin:.5rem 0; }
    .site-couple { font-size:clamp(1.7rem,3.6vw,2.5rem); }
    .site-date { font-size:1rem; text-transform:capitalize; margin:1rem 0 .4rem; font-weight:700; }
    .site-section { padding:1.6rem 1.8rem; border-top:1px solid var(--line); }
    .site-venue { font-family:Georgia,serif; font-size:1.1rem; text-align:center; margin:0 0 .3rem; }
    .site-section .program { max-width:none; }
    .site-summary { margin-top:1.2rem; padding:.9rem; border-radius:12px; background:color-mix(in srgb, var(--accent) 8%, var(--paper)); text-align:center; font-size:.85rem; }
    .site-chips { display:flex; flex-wrap:wrap; gap:.35rem; justify-content:center; margin-top:.6rem; }
    .site-chips span { padding:.25rem .6rem; border-radius:999px; border:1px solid var(--line); font-size:.75rem; }

    @media (max-width: 980px) { .layout { grid-template-columns:1fr; } .preview-col { position:static; } }
    @media (max-width: 600px) { .grid2, .formats { grid-template-columns:1fr; } .grid2 { grid-template-columns:1fr; } .invite { padding:2rem 1.3rem; } .photo-hero { margin:-2rem -1.3rem 1.5rem; } .stage { aspect-ratio:4/5; } }
    @media print {
      app-public-nav, .owner-bar, .editor, .guest-actions, .gift-note, .ambient, .error, .saved, .stage-controls, .stage-progress, .site-nav { display:none !important; }
      .wrap { padding:0; background:var(--paper) !important; min-height:auto; }
      .layout { display:block; max-width:none; }
      .preview-col, .rendered, .card-view, .site, .stage { display:block; position:static; width:auto; max-width:none; box-shadow:none; border:0; border-radius:0; max-height:none; overflow:visible; aspect-ratio:auto; }
      .invite { padding:1.5rem; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
      .scene { display:none; }
      .rsvp-guest { display:none; }
    }
  `]
})
export class InvitationPageComponent implements OnInit, OnDestroy {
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
  accentPicker = '#1d3b8b';
  config: InvitationConfig = { ...DEFAULT_CONFIG, program: DEFAULT_CONFIG.program.map(p => ({ ...p })) };
  rsvps: InvitationResponse['rsvps'] = [];
  summary = { yes: 0, no: 0, attending_people: 0, total: 0 };
  rsvpDone = false;
  rsvpSending = false;
  guest = { name: '', attending: true, guests: 1, message: '' };
  showWelcomePopup = false;
  showTricked = false;
  noDodges = 0;
  noStyle: any = {};
  musicPlaying = false;

  themes = THEME_LIST;
  formats = FORMAT_LIST;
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

  videoScenes = [0, 1, 2, 3, 4, 5];
  videoScene = 0;
  videoPlaying = true;
  videoProgress = 0;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(private api: SmartLifeApiService, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.code = (this.route.snapshot.paramMap.get('code') || '').toUpperCase();
    this.phone = this.route.snapshot.queryParamMap.get('phone') || this.findPhoneInHistory(this.code);
    this.giftBanner = this.route.snapshot.queryParamMap.get('gift') === '1';
    this.owner = !!this.phone;
    this.accentPicker = this.theme.color;
    if (!this.code) { this.error = 'Invitation introuvable.'; this.loading = false; return; }
    if (this.owner) this.loadOwner(); else this.loadPublic();
    this.timer = setInterval(() => this.tick(), 200);
  }

  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private tick(): void {
    if (!this.videoPlaying || this.activeFormat !== 'video' || this.guestView && !this.videoPlaying) return;
    this.videoProgress = Math.min(100, this.videoProgress + 200 / 4500 * 100);
    if (this.videoProgress >= 100) {
      this.videoProgress = 0;
      this.videoScene = (this.videoScene + 1) % this.videoScenes.length;
    }
  }

  toggleVideo(): void { this.videoPlaying = !this.videoPlaying; }
  goScene(i: number): void { this.videoScene = i; this.videoProgress = 0; }
  fullscreen(event: Event): void {
    const el = (event.currentTarget as HTMLElement).closest('.stage');
    if (el && (el as any).requestFullscreen) (el as any).requestFullscreen().catch(() => {});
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
    this.accentPicker = this.config.accent || this.theme.color;
    this.rsvps = r.rsvps || [];
    this.summary = r.rsvp_summary || this.summary;
    if (r.booking?.customer_name && !this.config.partner_one) this.config.partner_one = r.booking.customer_name;
    if (r.booking?.booking_date && !this.config.event_date) this.config.event_date = r.booking.booking_date;
    if (owner) this.guestView = false;
    if (!owner && this.config.playful) this.showWelcomePopup = true;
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

  get activeTheme(): string {
    return this.themes.some(t => t.id === this.config.theme) ? this.config.theme! : 'disney';
  }

  get theme(): ThemeToken {
    return this.themes.find(t => t.id === this.activeTheme) || this.themes[0];
  }

  get activeFormat(): string {
    return ['card', 'video', 'website'].includes(this.config.format || '') ? this.config.format! : 'card';
  }

  get effectiveAccent(): string {
    return this.config.accent || this.theme.color;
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
      default: return `${this.theme.motif} ─── ${this.theme.motif} ─── ${this.theme.motif}`;
    }
  }

  setTheme(id: string): void {
    this.config.theme = id;
    this.config.model = id;
    if (!this.config.accent) this.accentPicker = this.theme.color;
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

  onBackground(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (file.size > 2.5 * 1024 * 1024) { this.error = 'Image de fond trop volumineuse (max 2,5 Mo).'; return; }
    this.error = '';
    const reader = new FileReader();
    reader.onload = () => { this.config.background_image_data = String(reader.result || ''); };
    reader.readAsDataURL(file);
  }

  onMusic(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { this.error = 'Son trop volumineux (max 5 Mo).'; return; }
    this.error = '';
    const reader = new FileReader();
    reader.onload = () => { this.config.music_data = String(reader.result || ''); };
    reader.readAsDataURL(file);
  }

  toggleMusic(audio?: HTMLAudioElement | null): void {
    if (!audio) return;
    if (this.musicPlaying) { audio.pause(); this.musicPlaying = false; }
    else { audio.play().then(() => this.musicPlaying = true).catch(() => { this.error = 'Cliquez encore pour lancer la musique.'; }); }
  }

  acceptInvite(audio?: HTMLAudioElement | null): void {
    this.showWelcomePopup = false;
    this.showTricked = false;
    this.noDodges = 0;
    this.noStyle = {};
    if (audio && this.config.music_data) {
      audio.play().then(() => this.musicPlaying = true).catch(() => {});
    }
  }

  dodgeNo(): void {
    this.noDodges++;
    const x = Math.round((Math.random() - 0.5) * 220);
    const y = Math.round((Math.random() - 0.5) * 120);
    const rot = Math.round((Math.random() - 0.5) * 30);
    this.noStyle = { transform: `translate(${x}px, ${y}px) rotate(${rot}deg)`, position: 'relative' };
  }

  declineInvite(): void {
    if (this.noDodges < 2) { this.dodgeNo(); return; }
    this.showWelcomePopup = false;
    this.showTricked = true;
  }

  save(): void {
    this.saving = true; this.saved = ''; this.error = '';
    this.api.saveOrderInvitation(this.code, this.phone, this.config, this.published).subscribe({
      next: (r) => { this.apply(r, true); this.saving = false; this.saved = 'Invitation enregistrée ! Partagez maintenant votre lien.'; },
      error: (e) => { this.saving = false; this.error = e?.error?.detail || 'Enregistrement impossible.'; },
    });
  }

  exportResponses(): void {
    this.api.exportInvitationResponses(this.code, this.phone).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `reponses-${this.code}.csv`;
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => { this.error = 'Export impossible.'; },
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
