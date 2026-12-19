import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './services/auth.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const role = auth.getRole();
  if (auth.isAuthenticated() && (role === 'ADMIN' || role === 'SUPPLIER')) return true;
  auth.logout();
  router.navigate(['/login']);
  return false;
};

export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isAuthenticated() && auth.getRole() === 'ADMIN') return true;
  router.navigate(['/dashboard']);
  return false;
};

export const supplierGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isAuthenticated() && auth.getRole() === 'SUPPLIER') return true;
  router.navigate(['/dashboard']);
  return false;
};
