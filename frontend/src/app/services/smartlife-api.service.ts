import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

export interface FinanceDashboard { monthly_income: number; monthly_expenses: number; monthly_balance: number; total_savings: number; total_debt: number; savings_rate: number; budget_utilization: number; }
export interface WeddingDashboard { total_budget: number; estimated_expenses: number; total_paid: number; remaining: number; budget_utilization: number; completed_purchases: number; pending_purchases: number; countdown_days: number; recent_activities: { label: string; value: string }[]; }
export interface FinanceBudget { id: string; category: string; budget_amount: number; month: string; }
export interface SavingsGoal { id: string; name: string; target_amount: number; current_savings: number; }
export interface FinanceExpense { id: string; description: string; category: string; amount: number; notes?: string | null; }
export interface FinanceIncome { id: string; description: string; source: string; received_amount: number; }
export interface Wedding { id: string; name: string; budget_total: number; currency: string; }
export interface WeddingBudget { id: string; category: string; planned_amount: number; actual_amount: number; }
export interface WeddingShoppingItem { id: string; name: string; category: string; quantity: string; estimated_unit_price: number; actual_unit_price: number; amount_paid: number; priority: string; status: string; room?: string | null; description?: string | null; confirmed_unit_price?: string; purchase_date?: string | null; supplier?: string | null; warranty_info?: string | null; notes?: string | null; }
export interface WeddingContributionRecord { id: string; source: string; amount: string; confirmed: boolean; expected_date: string | null; notes: string | null; }
export interface WeddingEvent { id: string; name: string; event_type: string; event_date: string | null; location: string | null; guest_count: number | null; estimated_budget: string; actual_budget: string; notes: string | null; position: number; }
export interface WeddingPreference { onboarding_completed: boolean; partner_one_name: string | null; partner_two_name: string | null; city: string | null; governorate: string | null; venue: string | null; expected_guest_count: number | null; wedding_styles: string[]; region: string | null; current_savings: string; partner_one_monthly_savings: string; partner_two_monthly_savings: string; family_contributions: string; other_expected_income: string; gifts_mode: string; include_home_preparation: boolean; home_categories: string[]; }
export interface WeddingBudgetLine { id: string; event_id: string | null; name: string; parent_category: string | null; enabled: boolean; planned_budget: string; estimated_cost: string; confirmed_price: string; actual_cost: string; reserved_amount: string; budget_variance: string; budget_consumption: string; notes: string | null; }
export interface WeddingPaymentRecord { id: string; event_id: string | null; budget_category_id: string | null; provider_id: string | null; shopping_item_id: string | null; description: string; amount_due: string; amount_paid: string; remaining_amount: string; transaction_type: 'payment' | 'refund'; due_date: string | null; payment_date: string | null; payment_method: string | null; status: string; notes: string | null; }
export interface WeddingTask { id: string; event_id: string | null; title: string; description: string | null; due_date: string | null; priority: 'low' | 'medium' | 'high'; status: 'pending' | 'in_progress' | 'completed' | 'cancelled'; suggested: boolean; }
export interface WeddingProvider { id: string; name: string; service_category: string; phone: string | null; email: string | null; governorate: string | null; agreed_price: string; amount_paid: string; remaining_balance: string; contract_status: string; quotes: { id: string; quoted_price: string; quote_date: string | null; notes: string | null }[]; }
export interface WeddingDashboardSummary { wedding: { id: string; name: string; wedding_date: string | null }; financial: { total_planned_budget: string; total_estimated_expenses: string; total_actual_expenses: string; total_amount_paid: string; total_remaining_payments: string; available_savings: string; confirmed_future_contributions: string; remaining_budget: string; budget_utilization_percent: string; }; progress: { completed_tasks: number; remaining_tasks: number; completed_purchases: number; pending_purchases: number; confirmed_providers: number; upcoming_payments: number; overdue_payments: number; }; important_dates: { countdown_days: number | null; next_event: { name: string; date: string | null } | null; next_payment: { description: string; date: string | null } | null; next_task: { title: string; date: string | null } | null; }; budget_distribution: { id: string; name: string; planned: string; estimated: string; actual: string }[]; payment_progress: { paid: string; remaining: string }; purchase_progress: { completed: number; total: number }; }
export interface WeddingGuest { id: string; table_id: string | null; table_name: string | null; name: string; relationship: string; partner_association: string | null; phone: string | null; accompanying_guests: number; invitation_status: string; attendance_status: string; notes: string | null; }
export interface WeddingGuestsResponse { summary: { guest_records: number; total_people: number; confirmed_people: number; pending_records: number; declined_people: number; }; guests: WeddingGuest[]; tables: { id: string; name: string; capacity: number | null; assigned_people: number; notes: string | null }[]; }
export interface SavingsForecast { months_remaining: number; current_savings: string; monthly_partner_savings: string; confirmed_contributions: string; unconfirmed_contributions: string; projected_wedding_cost: string; conservative: { projected_resources: string; financial_gap: string; required_additional_monthly_savings: string; assumptions: string; }; optimistic: { projected_resources: string; financial_gap: string; assumptions: string; }; }
export interface OfferImage { id: string; url: string; }
export interface SupplierOffer { id: string; supplier_id: string; title: string; description?: string | null; price_per_person: number; min_guests: number; max_guests?: number | null; is_active: boolean; availability_mode?: 'none'|'calendar'|'stock'; daily_capacity?: number | null; supplier_name?: string | null; supplier_category?: string | null; supplier_city?: string | null; supplier_phone?: string | null; supplier_whatsapp?: string | null; deposit_percent?: number | null; cancellation_policy?: string | null; min_notice_days?: number | null; images?: OfferImage[]; blocked_dates?: string[]; }
export interface SupplierPublic { id: string; user_id: string; company_name: string; category: string; phone?: string | null; city?: string | null; description?: string | null; is_active: boolean; whatsapp?: string | null; service_cities?: string | null; min_notice_days?: number | null; deposit_percent?: number | null; cancellation_policy?: string | null; offers: SupplierOffer[]; }
export interface SupplierAccount { user_id: string; email: string; full_name: string; role: string; supplier: { id: string; user_id: string; company_name: string; category: string; phone?: string | null; city?: string | null; description?: string | null; is_active: boolean; whatsapp?: string | null; service_cities?: string | null; min_notice_days?: number | null; deposit_percent?: number | null; cancellation_policy?: string | null; }; }
export interface SupplierRecommendation { supplier_id: string; company_name: string; category: string; city?: string | null; offer_id: string; offer_title: string; offer_description?: string | null; price_per_person: number; min_guests: number; max_guests?: number | null; guests: number; estimated_total: number; remaining_budget: number; }
export interface RecommendationPack { name: string; description: string; total: number; remaining_budget: number; categories_count: number; items: SupplierRecommendation[]; }
export interface RecommendationResponse { budget: number; guests: number; total_matches: number; by_category: Record<string, SupplierRecommendation[]>; matches: SupplierRecommendation[]; packs?: RecommendationPack[]; }
export interface OfferAvailabilityDay { date: string; booked_quantity: number; remaining_quantity?: number | null; is_available: boolean; requested_count?: number; }
export interface OfferBooking { id: string; offer_id: string; supplier_id: string; booking_date?: string | null; quantity: number; customer_name?: string | null; customer_phone?: string | null; note?: string | null; status?: string; tracking_code?: string; supplier_note?: string | null; offer_title?: string | null; supplier_name?: string | null; supplier_category?: string | null; supplier_phone?: string | null; supplier_whatsapp?: string | null; created_at?: string | null; updated_at?: string | null; }
export interface InvitationConfig { title: string; partner_one: string; partner_two: string; event_date: string; event_time: string; venue: string; address: string; dress_code: string; message: string; theme: string; format?: string; model?: string; font?: string; frame?: string; ornament?: string; accent: string; photo_data: string; background_image_data?: string; music_data?: string; playful?: boolean; welcome_message?: string; rsvp_contact: string; show_rsvp: boolean; show_countdown: boolean; program: { time: string; label: string }[]; }
export interface InvitationResponse { code: string; config: InvitationConfig; is_published: boolean; booking?: { tracking_code: string; offer_title?: string | null; supplier_name?: string | null; booking_date?: string | null; quantity: number; customer_name?: string | null; status?: string } | null; rsvps: { name: string; attending: boolean; guests: number; message: string; created_at?: string }[]; rsvp_summary: { yes: number; no: number; attending_people: number; total: number }; updated_at?: string | null; }

@Injectable({ providedIn: 'root' })
export class SmartLifeApiService {
  private readonly apiUrl = environment.apiUrl;
  constructor(private http: HttpClient, private auth: AuthService) {}
  private options(): { headers: HttpHeaders } { return { headers: new HttpHeaders({ Authorization: `Bearer ${this.auth.getToken() ?? ''}` }) }; }

  getFinanceDashboard(): Observable<FinanceDashboard> { return this.http.get<FinanceDashboard>(`${this.apiUrl}/finance/dashboard`, this.options()); }
  getWeddingDashboard(): Observable<WeddingDashboard> { return this.http.get<WeddingDashboard>(`${this.apiUrl}/wedding/dashboard`, this.options()); }
  getExpenses(): Observable<FinanceExpense[]> { return this.http.get<FinanceExpense[]>(`${this.apiUrl}/finance/expenses`, this.options()); }
  addExpense(payload: object): Observable<{ id: string }> { return this.http.post<{ id: string }>(`${this.apiUrl}/finance/expenses`, payload, this.options()); }
  deleteExpense(id: string): Observable<{ message: string }> { return this.http.delete<{ message: string }>(`${this.apiUrl}/finance/expenses/${id}`, this.options()); }
  getIncome(): Observable<FinanceIncome[]> { return this.http.get<FinanceIncome[]>(`${this.apiUrl}/finance/income`, this.options()); }
  addIncome(payload: object): Observable<{ id: string }> { return this.http.post<{ id: string }>(`${this.apiUrl}/finance/income`, payload, this.options()); }
  getFinanceBudgets(): Observable<FinanceBudget[]> { return this.http.get<FinanceBudget[]>(`${this.apiUrl}/finance/budgets`, this.options()); }
  addFinanceBudget(payload: object): Observable<{ id: string }> { return this.http.post<{ id: string }>(`${this.apiUrl}/finance/budgets`, payload, this.options()); }
  getSavingsGoals(): Observable<SavingsGoal[]> { return this.http.get<SavingsGoal[]>(`${this.apiUrl}/finance/savings-goals`, this.options()); }
  addSavingsGoal(payload: object): Observable<{ id: string }> { return this.http.post<{ id: string }>(`${this.apiUrl}/finance/savings-goals`, payload, this.options()); }
  createWedding(payload: object): Observable<{ id: string; name: string }> { return this.http.post<{ id: string; name: string }>(`${this.apiUrl}/wedding`, payload, this.options()); }
  getWeddings(): Observable<Wedding[]> { return this.http.get<Wedding[]>(`${this.apiUrl}/wedding`, this.options()); }
  getWeddingBudgets(): Observable<WeddingBudget[]> { return this.http.get<WeddingBudget[]>(`${this.apiUrl}/wedding/budgets`, this.options()); }
  addWeddingBudget(payload: object): Observable<{ id: string }> { return this.http.post<{ id: string }>(`${this.apiUrl}/wedding/budgets`, payload, this.options()); }
  getWeddingShoppingItems(): Observable<WeddingShoppingItem[]> { return this.http.get<WeddingShoppingItem[]>(`${this.apiUrl}/wedding/shopping-items`, this.options()); }
  addWeddingShoppingItem(payload: object): Observable<{ id: string }> { return this.http.post<{ id: string }>(`${this.apiUrl}/wedding/shopping-items`, payload, this.options()); }
  updateWeddingShoppingItem(itemId: string, payload: object): Observable<{ message: string }> { return this.http.put<{ message: string }>(`${this.apiUrl}/wedding/shopping-items/${itemId}`, payload, this.options()); }
  deleteWeddingShoppingItem(itemId: string): Observable<{ message: string }> { return this.http.delete<{ message: string }>(`${this.apiUrl}/wedding/shopping-items/${itemId}`, this.options()); }

  // Marketplace
  getSupplierCategories(): Observable<string[]> { return this.http.get<string[]>(`${this.apiUrl}/suppliers/categories`); }
  adminCreateCategory(name: string): Observable<{ id: string; name: string }> { return this.http.post<{ id: string; name: string }>(`${this.apiUrl}/admin/suppliers/categories`, { name }, this.options()); }
  getSuppliers(category?: string): Observable<SupplierPublic[]> { const q = category ? `?category=${encodeURIComponent(category)}` : ''; return this.http.get<SupplierPublic[]>(`${this.apiUrl}/suppliers${q}`); }
  recommendSuppliers(payload: { budget: number; guests: number }): Observable<RecommendationResponse> { return this.http.post<RecommendationResponse>(`${this.apiUrl}/suppliers/recommendations`, payload); }
  adminCreateSupplier(payload: object): Observable<SupplierAccount> { return this.http.post<SupplierAccount>(`${this.apiUrl}/admin/suppliers`, payload, this.options()); }
  adminListSuppliers(): Observable<SupplierAccount[]> { return this.http.get<SupplierAccount[]>(`${this.apiUrl}/admin/suppliers`, this.options()); }
  adminOrders(): Observable<OfferBooking[]> { return this.http.get<OfferBooking[]>(`${this.apiUrl}/admin/orders`, this.options()); }
  adminUpdateSupplier(id: string, payload: object): Observable<SupplierAccount> { return this.http.put<SupplierAccount>(`${this.apiUrl}/admin/suppliers/${id}`, payload, this.options()); }
  adminDeleteSupplier(id: string): Observable<{ message: string }> { return this.http.delete<{ message: string }>(`${this.apiUrl}/admin/suppliers/${id}`, this.options()); }
  adminUpdateOrderStatus(id: string, payload: object): Observable<OfferBooking> { return this.http.patch<OfferBooking>(`${this.apiUrl}/admin/orders/${id}/status`, payload, this.options()); }
  adminExportOrders(): Observable<Blob> { return this.http.get(`${this.apiUrl}/admin/orders/export`, { ...this.options(), responseType: 'blob' as 'blob' }); }
  trackOrder(code: string, phone: string): Observable<OfferBooking> { return this.http.get<OfferBooking>(`${this.apiUrl}/orders/track?code=${encodeURIComponent(code)}&phone=${encodeURIComponent(phone)}`); }
  getOrderInvitation(code: string, phone: string): Observable<InvitationResponse> { return this.http.get<InvitationResponse>(`${this.apiUrl}/orders/invitation?code=${encodeURIComponent(code)}&phone=${encodeURIComponent(phone)}`); }
  saveOrderInvitation(code: string, phone: string, config: InvitationConfig, isPublished = true): Observable<InvitationResponse> { return this.http.put<InvitationResponse>(`${this.apiUrl}/orders/invitation?code=${encodeURIComponent(code)}&phone=${encodeURIComponent(phone)}`, { config, is_published: isPublished }); }
  getPublicInvitation(code: string): Observable<InvitationResponse> { return this.http.get<InvitationResponse>(`${this.apiUrl}/invitations/${encodeURIComponent(code)}`); }
  submitRsvp(code: string, payload: { name: string; attending: boolean; guests: number; message: string }): Observable<InvitationResponse> { return this.http.post<InvitationResponse>(`${this.apiUrl}/invitations/${encodeURIComponent(code)}/rsvp`, payload); }
  exportInvitationResponses(code: string, phone: string): Observable<Blob> { return this.http.get(`${this.apiUrl}/orders/invitation/export?code=${encodeURIComponent(code)}&phone=${encodeURIComponent(phone)}`, { responseType: 'blob' as 'blob' }); }
  supplierMe(): Observable<SupplierPublic> { return this.http.get<SupplierPublic>(`${this.apiUrl}/supplier/me`, this.options()); }
  supplierUpdateMe(payload: object): Observable<any> { return this.http.put(`${this.apiUrl}/supplier/me`, payload, this.options()); }
  supplierOffers(): Observable<SupplierOffer[]> { return this.http.get<SupplierOffer[]>(`${this.apiUrl}/supplier/offers`, this.options()); }
  supplierCreateOffer(payload: object): Observable<SupplierOffer> { return this.http.post<SupplierOffer>(`${this.apiUrl}/supplier/offers`, payload, this.options()); }
  supplierUpdateOffer(id: string, payload: object): Observable<SupplierOffer> { return this.http.put<SupplierOffer>(`${this.apiUrl}/supplier/offers/${id}`, payload, this.options()); }
  supplierDeleteOffer(id: string): Observable<{ message: string }> { return this.http.delete<{ message: string }>(`${this.apiUrl}/supplier/offers/${id}`, this.options()); }
  getOffer(offerId: string): Observable<SupplierOffer> { return this.http.get<SupplierOffer>(`${this.apiUrl}/suppliers/offers/${offerId}`); }
  getOfferAvailability(offerId: string, start: string, end: string): Observable<OfferAvailabilityDay[]> { return this.http.get<OfferAvailabilityDay[]>(`${this.apiUrl}/suppliers/offers/${offerId}/availability?start=${start}&end=${end}`); }
  uploadOfferImages(offerId: string, files: File[]): Observable<OfferImage[]> { const fd = new FormData(); files.forEach(f => fd.append('files', f)); return this.http.post<OfferImage[]>(`${this.apiUrl}/supplier/offers/${offerId}/images`, fd, this.options()); }
  deleteOfferImage(offerId: string, imageId: string): Observable<{ message: string }> { return this.http.delete<{ message: string }>(`${this.apiUrl}/supplier/offers/${offerId}/images/${imageId}`, this.options()); }
  addBlockedDates(offerId: string, dates: string[]): Observable<string[]> { return this.http.post<string[]>(`${this.apiUrl}/supplier/offers/${offerId}/blocked-dates`, { dates }, this.options()); }
  removeBlockedDates(offerId: string, dates: string[]): Observable<string[]> { return this.http.request<string[]>('DELETE', `${this.apiUrl}/supplier/offers/${offerId}/blocked-dates`, { body: { dates }, ...this.options() }); }
  createOfferBooking(offerId: string, payload: object): Observable<OfferBooking> { return this.http.post<OfferBooking>(`${this.apiUrl}/suppliers/offers/${offerId}/bookings`, payload); }
  supplierOfferBookings(offerId: string): Observable<OfferBooking[]> { return this.http.get<OfferBooking[]>(`${this.apiUrl}/supplier/offers/${offerId}/bookings`, this.options()); }
  supplierAllBookings(): Observable<OfferBooking[]> { return this.http.get<OfferBooking[]>(`${this.apiUrl}/supplier/bookings`, this.options()); }
  supplierUpdateBookingStatus(id: string, payload: object): Observable<OfferBooking> { return this.http.patch<OfferBooking>(`${this.apiUrl}/supplier/bookings/${id}/status`, payload, this.options()); }
  supplierStats(): Observable<any> { return this.http.get<any>(`${this.apiUrl}/supplier/stats`, this.options()); }
  supplierDeleteBooking(id: string): Observable<{ message: string }> { return this.http.delete<{ message: string }>(`${this.apiUrl}/supplier/bookings/${id}`, this.options()); }

  // Legacy planner stubs (keep existing wedding page compiling)
  private empty<T>(v: T): Observable<T> { return of(v); }
  getWeddingPreferences(): Observable<any> { return this.empty({ onboarding_completed: true }); }
  getWeddingSummary(_f?: any): Observable<any> { return this.empty({ wedding: { id:'', name:'', wedding_date:null }, financial:{ total_planned_budget:'0.000', total_estimated_expenses:'0.000', total_actual_expenses:'0.000', total_amount_paid:'0.000', total_remaining_payments:'0.000', available_savings:'0.000', confirmed_future_contributions:'0.000', remaining_budget:'0.000', budget_utilization_percent:'0' }, progress:{ completed_tasks:0, remaining_tasks:0, completed_purchases:0, pending_purchases:0, confirmed_providers:0, upcoming_payments:0, overdue_payments:0 }, important_dates:{ countdown_days:null, next_event:null, next_payment:null, next_task:null }, budget_distribution:[], payment_progress:{ paid:'0.000', remaining:'0.000' }, purchase_progress:{ completed:0, total:0 } }); }
  getWeddingBudgetItems(): Observable<any[]> { return this.empty([]); }
  getWeddingEvents(): Observable<any[]> { return this.empty([]); }
  getAdvancedPurchases(_f?: any): Observable<any[]> { return this.empty([]); }
  getWeddingPayments(_m?: string): Observable<any[]> { return this.empty([]); }
  getWeddingProviders(): Observable<any[]> { return this.empty([]); }
  getWeddingTasks(): Observable<any[]> { return this.empty([]); }
  getWeddingGuests(): Observable<any> { return this.empty({ summary:{guest_records:0,total_people:0,confirmed_people:0,pending_records:0,declined_people:0}, guests:[], tables:[] }); }
  getWeddingSavingsPlan(): Observable<any> { return this.empty({ current_savings:'0.000', monthly_partner_one:'0.000', monthly_partner_two:'0.000', expected_family_contributions:'0.000', expected_other_income:'0.000', include_gifts:false }); }
  getWeddingContributions(): Observable<any[]> { return this.empty([]); }
  getSavingsForecast(): Observable<any> { return this.empty({ months_remaining:0, current_savings:'0.000', monthly_partner_savings:'0.000', confirmed_contributions:'0.000', unconfirmed_contributions:'0.000', projected_wedding_cost:'0.000', conservative:{ projected_resources:'0.000', financial_gap:'0.000', required_additional_monthly_savings:'0.000', assumptions:'' }, optimistic:{ projected_resources:'0.000', financial_gap:'0.000', assumptions:'' } }); }
  getWeddingCalendar(_s?: string, _e?: string): Observable<any[]> { return this.empty([]); }
  getWeddingActivity(): Observable<any[]> { return this.empty([]); }
  getWorkspaceMembers(): Observable<any[]> { return this.empty([]); }
  createWeddingOnboarding(_p: any): Observable<any> { return this.empty({}); }
  addWeddingEvent(_p: any): Observable<any> { return this.empty({}); }
  updateWeddingEvent(_id: string, _p: any): Observable<any> { return this.empty({}); }
  deleteWeddingEvent(_id: string): Observable<any> { return this.empty({}); }
  addWeddingBudgetItem(_p: any): Observable<any> { return this.empty({}); }
  updateWeddingBudgetItem(_id: string, _p: any): Observable<any> { return this.empty({}); }
  deleteWeddingBudgetItem(_id: string): Observable<any> { return this.empty({}); }
  addAdvancedPurchase(_p: any): Observable<any> { return this.empty({}); }
  deleteAdvancedPurchase(_id: string): Observable<any> { return this.empty({}); }
  bulkUpdatePurchases(_ids: string[], _s: string): Observable<any> { return this.empty({}); }
  exportPurchases(): Observable<Blob> { return this.empty(new Blob()); }
  addWeddingPayment(_p: any): Observable<any> { return this.empty({}); }
  updateWeddingPayment(_id: string, _p: any): Observable<any> { return this.empty({}); }
  cancelWeddingPayment(_id: string): Observable<any> { return this.empty({}); }
  addWeddingProvider(_p: any): Observable<any> { return this.empty({}); }
  addProviderQuote(_id: string, _p: any): Observable<any> { return this.empty({}); }
  addProviderContract(_id: string, _p: any): Observable<any> { return this.empty({}); }
  addWeddingTask(_p: any): Observable<any> { return this.empty({}); }
  updateWeddingTask(_id: string, _p: any): Observable<any> { return this.empty({}); }
  deleteWeddingTask(_id: string): Observable<any> { return this.empty({}); }
  addGuestTable(_p: any): Observable<any> { return this.empty({}); }
  addWeddingGuest(_p: any): Observable<any> { return this.empty({}); }
  updateWeddingGuest(_id: string, _p: any): Observable<any> { return this.empty({}); }
  deleteWeddingGuest(_id: string): Observable<any> { return this.empty({}); }
  updateWeddingSavingsPlan(_p: any): Observable<any> { return this.empty({}); }
  addWeddingContribution(_p: any): Observable<any> { return this.empty({}); }
  inviteWorkspaceMember(_p: any): Observable<any> { return this.empty({}); }
  removeWorkspaceMember(_id: string): Observable<any> { return this.empty({}); }
}



