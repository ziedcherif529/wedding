import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, finalize, map, of, shareReplay, tap, throwError } from 'rxjs';
import { environment } from '../../environments/environment';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: string;
  is_verified: boolean;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly tokenKey = 'e-wed_access_token';
  private readonly refreshKey = 'e-wed_refresh_token';
  private readonly userKey = 'e-wed_user';
  private readonly apiUrl = environment.apiUrl;
  private refreshInFlight: Observable<string> | null = null;
  private profileCheckedAt = 0;
  private sessionGen = 0;

  constructor(private http: HttpClient) {}

  login(payload: { email: string; password: string }): Observable<{ access_token: string; refresh_token: string; user?: UserProfile }> {
    return this.http.post<{ access_token: string; refresh_token: string; user?: UserProfile }>(`${this.apiUrl}/auth/login`, payload).pipe(
      tap((response) => {
        this.sessionGen++;
        localStorage.setItem(this.tokenKey, response.access_token);
        if (response.refresh_token) localStorage.setItem(this.refreshKey, response.refresh_token);
        if (response.user) {
          localStorage.setItem(this.userKey, JSON.stringify(response.user));
          this.profileCheckedAt = Date.now();
        }
      })
    );
  }

  getProfile(): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${this.apiUrl}/auth/me`).pipe(
      tap((u) => {
        localStorage.setItem(this.userKey, JSON.stringify(u));
        this.profileCheckedAt = Date.now();
      })
    );
  }

  refreshAccessToken(): Observable<string> {
    const raw = localStorage.getItem(this.refreshKey);
    if (!raw) return throwError(() => new Error('Session expirée'));
    if (!this.refreshInFlight) {
      const gen = this.sessionGen;
      this.refreshInFlight = this.http.post<{ access_token: string; refresh_token: string }>(`${this.apiUrl}/auth/refresh`, { refresh_token: raw }).pipe(
        map((res) => res.access_token),
        tap((token) => { if (gen === this.sessionGen) localStorage.setItem(this.tokenKey, token); }),
        shareReplay(1),
        finalize(() => { this.refreshInFlight = null; })
      );
    }
    return this.refreshInFlight;
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  getToken(): string | null {
    try {
      const token = localStorage.getItem(this.tokenKey);
      if (!token) return null;
      const payload = this.decodePayload(token);
      if (!payload || typeof payload.exp !== 'number' || payload.exp * 1000 <= Date.now()) {
        this.clearStorage();
        return null;
      }
      return token;
    } catch {
      this.clearStorage();
      return null;
    }
  }

  private decodePayload(token: string): Record<string, any> | null {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    try {
      const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
      const bytes = Uint8Array.from(atob(padded), (ch) => ch.charCodeAt(0));
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      return null;
    }
  }

  getUser(): UserProfile | null {
    try {
      const raw = localStorage.getItem(this.userKey);
      if (!raw) return null;
      return JSON.parse(raw) as UserProfile;
    } catch {
      return null;
    }
  }

  getRole(): string {
    return this.getUser()?.role || 'USER';
  }

  ensureRole(allowed: string[]): Observable<boolean> {
    if (!this.isAuthenticated()) return of(false);
    const current = this.getUser();
    if (current && Date.now() - this.profileCheckedAt < 60000) {
      return of(allowed.includes(current.role));
    }
    return this.getProfile().pipe(
      map((u) => allowed.includes(u.role)),
      catchError(() => of(false))
    );
  }

  logout(): void {
    this.sessionGen++;
    this.profileCheckedAt = 0;
    this.refreshInFlight = null;
    this.clearStorage();
  }

  private clearStorage(): void {
    try {
      localStorage.removeItem(this.tokenKey);
      localStorage.removeItem(this.refreshKey);
      localStorage.removeItem(this.userKey);
    } catch {}
  }
}
