import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ProviderListingPublic, ProviderProfilePublic, SmartLifeApiService } from '../../services/smartlife-api.service';

@Component({
  selector: 'app-provider-space-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
  <div class="page">
    <header class="top"><div><p class="eyebrow">Espace prestataire</p><h1>Mon activité</h1><p class="sub">Créez votre profil et saisissez vos services, salles et locations.</p></div><div class="actions"><a class="btn soft" routerLink="/providers">Voir l'annuaire</a><button class="btn ghost" (click)="logout()">Déconnexion</button></div></header>
    <p class="notice error" *ngIf="error">{{error}}</p><p class="notice success" *ngIf="message">{{message}}</p>
    <section class="panel" *ngIf="!loading">
      <h2>{{profile ? 'Modifier mon profil' : 'Créer mon profil prestataire'}}</h2>
      <div class="form">
        <label>Nom de l'activité<input [(ngModel)]="profileForm.business_name" /></label>
        <label>Catégorie<select [(ngModel)]="profileForm.category"><option *ngFor="let c of categories" [value]="c">{{label(c)}}</option></select></label>
        <label>Ville<input [(ngModel)]="profileForm.city" placeholder="Tunis, Sousse..." /></label>
        <label>Téléphone<input [(ngModel)]="profileForm.phone" /></label>
        <label>Email public<input [(ngModel)]="profileForm.email" /></label>
        <label>Site web<input [(ngModel)]="profileForm.website" /></label>
        <label>Instagram<input [(ngModel)]="profileForm.instagram" /></label>
        <label>Prix à partir de (TND)<input [(ngModel)]="profileForm.price_from" type="number" /></label>
        <label class="full">Description<textarea [(ngModel)]="profileForm.description" rows="3"></textarea></label>
        <label class="full">Zone d'intervention<input [(ngModel)]="profileForm.service_area" /></label>
      </div>
      <button class="btn" [disabled]="saving" (click)="saveProfile()">{{saving ? 'Enregistrement...' : (profile ? 'Mettre à jour' : 'Créer mon profil')}}</button>
    </section>
    <section class="panel" *ngIf="profile">
      <div class="panel-head"><h2>Mes offres</h2><button class="btn" (click)="newListing()">+ Nouvelle offre</button></div>
      <div class="items">
        <article class="item" *ngFor="let item of listings">
          <div><h3>{{item.name}}</h3><p>{{item.description}}</p><small>{{item.price}} {{item.price_unit}} · {{item.is_available ? 'Disponible' : 'Indisponible'}}</small></div>
          <div class="item-actions"><button class="btn soft" (click)="editListing(item)">Modifier</button><button class="btn ghost" (click)="removeListing(item)">Supprimer</button></div>
        </article>
      </div>
      <p class="empty" *ngIf="!listings.length">Aucune offre ajoutée.</p>
    </section>
    <section class="panel" *ngIf="profile && editing">
      <h2>{{editing.id ? 'Modifier l\'offre' : 'Nouvelle offre'}}</h2>
      <div class="form">
        <label>Nom<input [(ngModel)]="listingForm.name" /></label>
        <label>Prix (TND)<input [(ngModel)]="listingForm.price" type="number" /></label>
        <label>Disponible<select [(ngModel)]="listingForm.is_available"><option [ngValue]="true">Oui</option><option [ngValue]="false">Non</option></select></label>
        <label class="full">Description<textarea [(ngModel)]="listingForm.description" rows="3"></textarea></label>
      </div>
      <div class="actions"><button class="btn" (click)="saveListing()">Enregistrer</button><button class="btn ghost" (click)="editing=null">Annuler</button></div>
    </section>
  </div>`,
  styles: [`
  :host{display:block}.page{min-height:100vh;background:#f5f7fb;padding:24px;max-width:1100px;margin:0 auto;font-family:Inter,system-ui,sans-serif}
  .top{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;align-items:flex-start;margin-bottom:18px}.eyebrow{color:#7c3aed;text-transform:uppercase;font-size:.72rem;font-weight:700}
  h1{margin:2px 0;font-size:2rem}.sub{margin:0;color:#6b7280}.actions{display:flex;gap:10px;align-items:center}.btn{background:#7c3aed;color:#fff;border:0;border-radius:10px;padding:10px 16px;font-weight:700;cursor:pointer;text-decoration:none;display:inline-block}
  .btn.soft{background:#ede9fe;color:#6d28d9}.btn.ghost{background:#f3f4f6;color:#374151}
  .panel{background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:20px;margin-bottom:16px;box-shadow:0 6px 18px rgba(17,24,39,.04)}
  h2{margin:0 0 14px;font-size:1.2rem}.panel-head{display:flex;justify-content:space-between;align-items:center;gap:12px}
  .form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-bottom:14px}.form label{display:grid;gap:5px;font-size:.85rem;color:#4b5563}.form label.full{grid-column:1/-1}
  input,select,textarea{padding:10px 12px;border:1px solid #d1d5db;border-radius:10px;font:inherit}
  .items{display:grid;gap:10px}.item{display:flex;justify-content:space-between;gap:14px;border:1px solid #f1f5f9;border-radius:12px;padding:12px;align-items:center}.item h3{margin:0;font-size:1rem}.item p{margin:4px 0;color:#4b5563}.item small{color:#6b7280}
  .item-actions{display:flex;gap:8px}.notice{padding:10px 0;color:#6b7280}.notice.error{color:#b91c1c}.notice.success{color:#15803d}.empty{color:#6b7280;text-align:center;padding:18px}
  @media(max-width:780px){.form{grid-template-columns:1fr}.item{flex-direction:column;align-items:flex-start}}
  `]
})
export class ProviderSpacePageComponent implements OnInit {
  categories: string[] = [];
  labels: Record<string,string> = {CATERING:'Traiteur',DECORATION:'Décoration',PHOTOGRAPHY:'Photographie',VIDEOGRAPHY:'Vidéographie',MUSIC:'Musique / DJ',VENUE:'Salle / Espace',HAUTE_COUTURE:'Haute couture',DRESS_RENTAL:'Location robes',WAITER:'Serveurs / personnel',BEAUTY:'Beauté / maquillage',RENTAL:'Location matériel',OTHER:'Autre'};
  profile: ProviderProfilePublic | null = null;
  listings: ProviderListingPublic[] = [];
  editing: ProviderListingPublic | null = null;
  profileForm: any = { business_name:'', category:'CATERING', city:'', phone:'', email:'', website:'', instagram:'', price_from:null, description:'', service_area:'' };
  listingForm: any = { name:'', description:'', price:null, is_available:true };
  loading = true; saving = false; error = ''; message = '';

  constructor(private api: SmartLifeApiService, private auth: AuthService, private router: Router) {}
  ngOnInit() {
    if (!this.auth.isAuthenticated()) { this.router.navigate(['/login']); return; }
    this.api.getMarketplaceCategories().subscribe({ next: c => this.categories = c });
    this.api.getMyProviderProfile().subscribe({
      next: p => { this.profile = p; this.profileForm = { ...p }; this.loadListings(); this.loading = false; },
      error: () => { this.loading = false; }
    });
  }
  loadListings() { this.api.getMyProviderListings().subscribe({ next: l => this.listings = l }); }
  saveProfile() {
    this.saving = true; this.error = ''; this.message = '';
    const request = this.profile ? this.api.updateProviderProfile(this.profileForm) : this.api.createProviderProfile(this.profileForm);
    request.subscribe({ next: p => { this.profile = p; this.message = 'Profil enregistré.'; this.saving = false; this.loadListings(); }, error: () => { this.error = 'Impossible d\'enregistrer le profil.'; this.saving = false; } });
  }
  newListing() { this.editing = { id:'', name:'', description:'', price:null, price_unit:'TND', image_url:null, is_available:true, details:null, profile_id:this.profile?.id || '' } as any; this.listingForm = { name:'', description:'', price:null, is_available:true }; }
  editListing(item: ProviderListingPublic) { this.editing = item; this.listingForm = { name:item.name, description:item.description, price:item.price, is_available:item.is_available }; }
  saveListing() {
    if (this.editing?.id) {
      this.api.updateProviderListing(this.editing.id, this.listingForm).subscribe({ next: () => { this.editing = null; this.loadListings(); }, error: () => this.error = 'Impossible de modifier l\'offre.' });
      return;
    }
    this.api.createProviderListing(this.listingForm).subscribe({ next: () => { this.editing = null; this.loadListings(); }, error: () => this.error = 'Impossible d\'enregistrer l\'offre.' });
  }
  removeListing(item: ProviderListingPublic) { this.api.deleteProviderListing(item.id).subscribe({ next: () => this.loadListings(), error: () => this.error = 'Impossible de supprimer l\'offre.' }); }
  logout() { this.auth.logout(); this.router.navigate(['/login']); }
  label(c: string) { return this.labels[c] || c; }
}
