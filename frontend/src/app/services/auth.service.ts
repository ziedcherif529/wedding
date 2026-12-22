import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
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
  private readonly userKey = 'e-wed_user';
  private readonly apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  login(payload: { email: string; password: string }): Observable<{ access_token: string; refresh_token: string; user?: UserProfile }> {
    return this.http.post<{ access_token: string; refresh_token: string; user?: UserProfile }>(`${this.apiUrl}/auth/login`, payload).pipe(
      tap((response) => {
        localStorage.setItem(this.tokenKey, response.access_token);
        if (response.user) localStorage.setItem(this.userKey, JSON.stringify(response.user));
      })
    );
  }

  register(payload: { full_name: string; email: string; password: string }): Observable<UserProfile> {
    return this.http.post<UserProfile>(`${this.apiUrl}/auth/register`, payload);
  }

  getProfile(): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${this.apiUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${this.getToken()}` }
    }).pipe(tap((u) => localStorage.setItem(this.userKey, JSON.stringify(u))));
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  getUser(): UserProfile | null {
    const raw = localStorage.getItem(this.userKey);
    if (!raw) return null;
    try { return JSON.parse(raw) as UserProfile; } catch { return null; }
  }

  getRole(): string {
    return this.getUser()?.role || 'USER';
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
  }
}

