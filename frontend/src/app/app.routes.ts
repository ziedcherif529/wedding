import { Routes } from '@angular/router';
import { adminGuard, authGuard, supplierGuard } from './auth.guard';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./pages/landing-page/landing-page.component').then(m => m.LandingPageComponent) },
  { path: 'login', loadComponent: () => import('./pages/login-page/login-page.component').then(m => m.LoginPageComponent) },
  { path: 'register', redirectTo: '' },
  { path: 'suppliers', loadComponent: () => import('./pages/suppliers-page/suppliers-page.component').then(m => m.SuppliersPageComponent) },
  { path: 'offers/:id', loadComponent: () => import('./pages/offer-detail-page/offer-detail-page.component').then(m => m.OfferDetailPageComponent) },
  { path: 'commande', loadComponent: () => import('./pages/order-page/order-page.component').then(m => m.OrderPageComponent) },
  { path: 'suivi-commande', loadComponent: () => import('./pages/order-tracking-page/order-tracking-page.component').then(m => m.OrderTrackingPageComponent) },
  { path: 'invitation/:code', loadComponent: () => import('./pages/invitation-page/invitation-page.component').then(m => m.InvitationPageComponent) },
  { path: 'supplier', canActivate: [supplierGuard], loadComponent: () => import('./pages/supplier-dashboard-page/supplier-dashboard-page.component').then(m => m.SupplierDashboardPageComponent) },
  { path: 'admin/suppliers', canActivate: [adminGuard], loadComponent: () => import('./pages/admin-suppliers-page/admin-suppliers-page.component').then(m => m.AdminSuppliersPageComponent) },
  { path: 'admin/orders', canActivate: [adminGuard], loadComponent: () => import('./pages/admin-orders-page/admin-orders-page.component').then(m => m.AdminOrdersPageComponent) },
  { path: 'dashboard', canActivate: [authGuard], loadComponent: () => import('./pages/dashboard-page/dashboard-page.component').then(m => m.DashboardPageComponent) },
  { path: 'wedding', canActivate: [authGuard], loadComponent: () => import('./pages/wedding-page/wedding-page.component').then(m => m.WeddingPageComponent) },
  { path: 'finance', canActivate: [authGuard], loadComponent: () => import('./pages/finance-page/finance-page.component').then(m => m.FinancePageComponent) },
  { path: 'settings', canActivate: [authGuard], loadComponent: () => import('./pages/settings-page/settings-page.component').then(m => m.SettingsPageComponent) },
  { path: '**', redirectTo: '' }
];
