import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-shell">
      <div class="auth-card">
        <div class="brand"><span class="mark">eW</span><span>e-wed</span></div>
        <h1>Connexion</h1>
        <p class="hint">Espace réservé aux administrateurs et prestataires.</p>
        <form [formGroup]="form" (ngSubmit)="submit()">
          <label>Email</label>
          <input formControlName="email" type="email" placeholder="vous@exemple.com" />
          <label>Mot de passe</label>
          <input formControlName="password" type="password" placeholder="••••••" />
          <button type="submit" [disabled]="form.invalid || loading">{{ loading ? 'Connexion...' : 'Se connecter' }}</button>
        </form>
        <p class="err" *ngIf="error">{{ error }}</p>
        <p class="muted"><a routerLink="/">Retour à l'accueil</a></p>
      </div>
    </div>
  `,
  styles: [`
      :host { display: block; }
      .auth-shell { min-height: 100vh; display: grid; place-items: center; background: #f6f3ee; padding:1rem; }
      .auth-card { width: min(460px, calc(100vw - 2rem)); background: white; border-radius: 24px; padding: 2rem; box-shadow: 0 18px 50px rgba(28,25,23,.08); border:1px solid #e7e0d6; }
      .brand { display:flex; align-items:center; gap:.65rem; font-weight:800; color:#1c1917; margin-bottom:1.25rem; font-family: Inter, system-ui, sans-serif; }
      .mark { width:38px; height:38px; border-radius:12px; background:#1f4d3a; color:#f6f1e8; display:grid; place-items:center; font-size:.84rem; }
      h1 { margin: 0 0 .35rem; font-family: Georgia, 'Times New Roman', serif; font-size:2rem; color:#1c1917; }
      .hint { color:#64748b; font-size:.82rem; margin:0 0 1rem; font-family: Inter, system-ui, sans-serif; }
      code { background:#f3f4f6; padding:.1rem .35rem; border-radius:6px; }
      form { display: grid; gap: 0.8rem; }
      label { font-weight: 600; font-family: Inter, system-ui, sans-serif; font-size:.9rem; color:#374151; }
      input { padding: 0.9rem 1rem; border-radius: 12px; border: 1px solid #d6d3d1; font:inherit; }
      button { margin-top: 0.5rem; padding: 0.95rem; border: none; background: #1f4d3a; color: white; border-radius: 12px; font-weight: 700; cursor: pointer; font-family: Inter, system-ui, sans-serif; box-shadow: 0 8px 20px rgba(31,77,58,.18); }
      button:hover:not([disabled]) { background:#163829; }
      button[disabled] { opacity: 0.7; cursor: wait; }
      a { color: #1f4d3a; text-decoration: none; font-weight:600; }
      .muted { color: #6b7280; font-family: Inter, system-ui, sans-serif; }
      .err { color:#b91c1c; margin:.75rem 0 0; font-size:.9rem; font-family: Inter, system-ui, sans-serif; }
  `]
})
export class LoginPageComponent {
  loading = false;
  error = '';
  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router) {}

  submit(): void {
    if (this.form.invalid) return;
    this.loading = true;
    this.error = '';
    this.auth.login(this.form.getRawValue()).subscribe({
      next: (res) => {
        const user = (res as any).user || this.auth.getUser();
        if (user) {
          this.loading = false;
          if (user.role !== 'ADMIN' && user.role !== 'SUPPLIER') {
            this.auth.logout();
            this.error = 'Espace réservé aux administrateurs et prestataires.';
            return;
          }
          this.router.navigate([user.role === 'ADMIN' ? '/admin/suppliers' : '/supplier']);
          return;
        }
        this.auth.getProfile().subscribe({
          next: (profile) => {
            this.loading = false;
            if (profile.role === 'ADMIN') this.router.navigate(['/admin/suppliers']);
            else if (profile.role === 'SUPPLIER') this.router.navigate(['/supplier']);
            else { this.auth.logout(); this.error = 'Espace réservé aux administrateurs et prestataires.'; }
          },
          error: () => { this.loading = false; this.error = 'Connexion réussie, mais le profil n’a pas pu être chargé.'; }
        });
      },
      error: (err) => {
        this.loading = false;
        const detail = err?.error?.detail;
        if (typeof detail === 'string' && detail) {
          this.error = detail;
          return;
        }
        if (err?.status === 0) {
          this.error = 'Serveur indisponible. Réessayez dans quelques instants.';
          return;
        }
        this.error = 'Connexion impossible. Vérifiez vos identifiants.';
      }
    });
  }}
