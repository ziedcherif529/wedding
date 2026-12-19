import { Routes } from '@angular/router';
import { adminGuard, authGuard, supplierGuard } from './auth.guard';
import { AdminSuppliersPageComponent } from './pages/admin-suppliers-page/admin-suppliers-page.component';
import { DashboardPageComponent } from './pages/dashboard-page/dashboard-page.component';
import { FinancePageComponent } from './pages/finance-page/finance-page.component';
import { LandingPageComponent } from './pages/landing-page/landing-page.component';
import { LoginPageComponent } from './pages/login-page/login-page.component';
import { OrderPageComponent } from './pages/order-page/order-page.component';
import { SettingsPageComponent } from './pages/settings-page/settings-page.component';
import { SupplierDashboardPageComponent } from './pages/supplier-dashboard-page/supplier-dashboard-page.component';
import { SuppliersPageComponent } from './pages/suppliers-page/suppliers-page.component';
import { WeddingPageComponent } from './pages/wedding-page/wedding-page.component';

export const routes: Routes = [
  { path: '', component: LandingPageComponent },
  { path: 'login', component: LoginPageComponent },
  { path: 'register', redirectTo: '' },
  { path: 'suppliers', component: SuppliersPageComponent },
  { path: 'commande', component: OrderPageComponent },
  { path: 'supplier', component: SupplierDashboardPageComponent, canActivate: [supplierGuard] },
  { path: 'admin/suppliers', component: AdminSuppliersPageComponent, canActivate: [adminGuard] },
  { path: 'dashboard', component: DashboardPageComponent, canActivate: [authGuard] },
  { path: 'wedding', component: WeddingPageComponent, canActivate: [authGuard] },
  { path: 'finance', component: FinancePageComponent, canActivate: [authGuard] },
  { path: 'settings', component: SettingsPageComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: '' }
];
