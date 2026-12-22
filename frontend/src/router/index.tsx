import { lazy } from 'react'
import { createBrowserRouter, Navigate } from 'react-router'
import AppLayout from '../components/layout/AppLayout'
import AuthLayout from '../components/layout/AuthLayout'
import AdminRoute from './AdminRoute'
import HomeRedirect from './HomeRedirect'
import PrivateRoute from './PrivateRoute'

const LoginPage = lazy(() => import('../pages/auth/LoginPage'))
const RegisterPage = lazy(() => import('../pages/auth/RegisterPage'))
const ForgotPasswordPage = lazy(() => import('../pages/auth/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('../pages/auth/ResetPasswordPage'))
const DashboardPage = lazy(() => import('../pages/dashboard/DashboardPage'))
const TransactionsPage = lazy(() => import('../pages/transactions/TransactionsPage'))
const CategoriesPage = lazy(() => import('../pages/categories/CategoriesPage'))
const BudgetsPage = lazy(() => import('../pages/budgets/BudgetsPage'))
const GoalsPage = lazy(() => import('../pages/goals/GoalsPage'))
const ReportsPage = lazy(() => import('../pages/reports/ReportsPage'))
const NotificationsPage = lazy(() => import('../pages/notifications/NotificationsPage'))
const ProfilePage = lazy(() => import('../pages/profile/ProfilePage'))
const AdminOverviewPage = lazy(() => import('../pages/admin/AdminOverviewPage'))
const AdminUsersPage = lazy(() => import('../pages/admin/AdminUsersPage'))
const AdminCategoriesPage = lazy(() => import('../pages/admin/AdminCategoriesPage'))
const AdminReportsPage = lazy(() => import('../pages/admin/AdminReportsPage'))

export const router = createBrowserRouter([
  { path: '/', element: <HomeRedirect /> },
  {
    element: <AuthLayout />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
      { path: '/reset-password', element: <ResetPasswordPage /> },
    ],
  },
  {
    element: <PrivateRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/dashboard', element: <DashboardPage /> },
          { path: '/transactions', element: <TransactionsPage /> },
          { path: '/categories', element: <CategoriesPage /> },
          { path: '/budgets', element: <BudgetsPage /> },
          { path: '/goals', element: <GoalsPage /> },
          { path: '/reports', element: <ReportsPage /> },
          { path: '/notifications', element: <NotificationsPage /> },
          { path: '/profile', element: <ProfilePage /> },
          {
            element: <AdminRoute />,
            children: [
              { path: '/admin', element: <AdminOverviewPage /> },
              { path: '/admin/users', element: <AdminUsersPage /> },
              { path: '/admin/categories', element: <AdminCategoriesPage /> },
              { path: '/admin/reports', element: <AdminReportsPage /> },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
