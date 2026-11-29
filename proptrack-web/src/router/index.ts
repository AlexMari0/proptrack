import { createRouter, createWebHistory, type RouterHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { authService } from '@/services/authService'
import { rememberPreviousRoute } from '@/ui/record/useListReturn'

/**
 * The app's routes and auth guard on the given history. The app uses web
 * history; tests mount views on memory history.
 */
export function createAppRouter(history: RouterHistory) {
  const router = createRouter({
    history,
    routes: [
      {
        path: '/',
        redirect: '/dashboard',
      },
      {
        path: '/login',
        name: 'login',
        component: () => import('@/pages/auth/LoginPage.vue'),
        meta: { guestOnly: true },
      },
      {
        path: '/register',
        redirect: '/login',
      },
      {
        path: '/dashboard',
        name: 'dashboard',
        component: () => import('@/pages/DashboardPage.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: '/profile',
        name: 'profile',
        component: () => import('@/pages/auth/ProfilePage.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: '/users/new',
        name: 'user-new',
        component: () => import('@/pages/auth/RegisterPage.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: '/audit-logs',
        name: 'audit-logs',
        component: () => import('@/pages/auth/AuditLogListPage.vue'),
        meta: { requiresAuth: true },
      },
      // ─── Properties ───────────────────────────────────────────────────────────
      {
        path: '/properties',
        name: 'properties',
        component: () => import('@/pages/properties/PropertyListPage.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: '/properties/new',
        name: 'property-new',
        component: () => import('@/pages/properties/PropertyFormPage.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: '/properties/:id',
        name: 'property-detail',
        component: () => import('@/pages/properties/PropertyDetailPage.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: '/properties/:id/edit',
        name: 'property-edit',
        component: () => import('@/pages/properties/PropertyFormPage.vue'),
        meta: { requiresAuth: true },
      },
      // ─── Tenants ──────────────────────────────────────────────────────────────
      {
        path: '/tenants',
        name: 'tenants',
        component: () => import('@/features/tenants/TenantListView.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: '/tenants/new',
        name: 'tenant-new',
        component: () => import('@/features/tenants/TenantCreateView.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: '/tenants/:id',
        name: 'tenant-detail',
        component: () => import('@/features/tenants/TenantRecordView.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: '/tenants/:id/edit',
        name: 'tenant-edit',
        component: () => import('@/features/tenants/TenantRecordView.vue'),
        meta: { requiresAuth: true },
      },
      // ─── Contracts ────────────────────────────────────────────────────────────
      {
        path: '/contracts',
        name: 'contracts',
        component: () => import('@/pages/contracts/ContractListPage.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: '/contracts/new',
        name: 'contract-new',
        component: () => import('@/pages/contracts/ContractFormPage.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: '/contracts/:id',
        name: 'contract-detail',
        component: () => import('@/pages/contracts/ContractDetailPage.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: '/contracts/:id/edit',
        name: 'contract-edit',
        component: () => import('@/pages/contracts/ContractFormPage.vue'),
        meta: { requiresAuth: true },
      },
      // ─── Invoices ─────────────────────────────────────────────────────────────
      {
        path: '/invoices',
        name: 'invoices',
        component: () => import('@/pages/invoices/InvoiceListPage.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: '/invoices/:id',
        name: 'invoice-detail',
        component: () => import('@/pages/invoices/InvoiceDetailPage.vue'),
        meta: { requiresAuth: true },
      },
      // ─── Payments ─────────────────────────────────────────────────────────────
      {
        path: '/payments/:id',
        name: 'payment',
        component: () => import('@/pages/payments/PaymentPage.vue'),
        meta: { requiresAuth: true },
      },
      // ─── Reports ──────────────────────────────────────────────────────────────
      {
        path: '/reports/financial',
        name: 'financial-report',
        component: () => import('@/pages/reports/FinancialReportPage.vue'),
        meta: { requiresAuth: true },
      },
      // ─── Complaint Tickets ───────────────────────────────────────────────────
      {
        path: '/tickets',
        name: 'tickets',
        component: () => import('@/pages/tickets/TicketListPage.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: '/tickets/create',
        name: 'ticket-create',
        component: () => import('@/pages/tickets/TicketFormPage.vue'),
        meta: { requiresAuth: true },
      },
      {
        path: '/tickets/:id',
        name: 'ticket-detail',
        component: () => import('@/pages/tickets/TicketDetailPage.vue'),
        meta: { requiresAuth: true },
      },
      // 404 — branded not found page
      {
        path: '/:pathMatch(.*)*',
        name: 'not-found',
        component: () => import('@/pages/NotFoundPage.vue'),
      },
    ],
  })

  // Navigation Guard
  router.beforeEach(async (to, _from, next) => {
    const authStore = useAuthStore()

    // 1. If we have a token but no user object (e.g., page refresh), fetch the profile
    if (authStore.token && !authStore.user) {
      try {
        const response = await authService.me()
        authStore.setUser(response.data)
      } catch (error) {
        console.error('Failed to restore user session on route navigation:', error)
        authStore.logoutState()
      }
    }

    const isAuthenticated = authStore.isAuthenticated

    // 2. Route Guard checks
    if (to.meta.requiresAuth && !isAuthenticated) {
      next({ name: 'login' })
    } else if (to.meta.guestOnly && isAuthenticated) {
      next({ name: 'dashboard' })
    } else {
      next()
    }
  })

  rememberPreviousRoute(router)

  return router
}

export default createAppRouter(createWebHistory(import.meta.env.BASE_URL))
