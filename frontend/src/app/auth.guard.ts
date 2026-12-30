import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from './services/auth.service';

function homeFor(role: string): string {
  if (role === 'ADMIN') return '/admin/suppliers';
  if (role === 'SUPPLIER') return '/supplier';
  return '/';
}

function redirectFor(auth: AuthService, router: Router, url: string) {
  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/login'], { queryParams: url && url !== '/' ? { returnUrl: url } : {} });
  }
  return router.createUrlTree([homeFor(auth.getRole())]);
}

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isAuthenticated()) return redirectFor(auth, router, state.url);
  return auth.ensureRole(['ADMIN', 'SUPPLIER']).pipe(
    map((ok) => (ok ? true : redirectFor(auth, router, state.url)))
  );
};

export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isAuthenticated()) return redirectFor(auth, router, state.url);
  return auth.ensureRole(['ADMIN']).pipe(
    map((ok) => (ok ? true : router.createUrlTree([homeFor(auth.getRole())])))
  );
};

export const supplierGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isAuthenticated()) return redirectFor(auth, router, state.url);
  return auth.ensureRole(['SUPPLIER']).pipe(
    map((ok) => (ok ? true : router.createUrlTree([homeFor(auth.getRole())])))
  );
};
