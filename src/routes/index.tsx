import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { LoginPage } from '../pages/auth/LoginPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { ProtectedRoute } from './ProtectedRoute';

// Admin Pages
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { AdminTicketsPage } from '../pages/admin/AdminTicketsPage';
import { AdminCustomersPage } from '../pages/admin/AdminCustomersPage';
import { AdminTechniciansPage } from '../pages/admin/AdminTechniciansPage';
import { AdminLeadsPage } from '../pages/admin/AdminLeadsPage';
import { AdminReportsPage } from '../pages/admin/AdminReportsPage';
import { AdminTeamPage } from '../pages/admin/AdminTeamPage';
import { AdminNotificationsPage } from '../pages/admin/AdminNotificationsPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/admin/dashboard" replace />,
  },
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        path: 'admin',
        children: [
          { index: true, element: <Navigate to="/admin/dashboard" replace /> },
          { path: 'dashboard', element: <AdminDashboardPage /> },
          { path: 'tickets', element: <AdminTicketsPage /> },
          { path: 'customers', element: <AdminCustomersPage /> },
          { path: 'technicians', element: <AdminTechniciansPage /> },
          { path: 'leads', element: <AdminLeadsPage /> },
          { path: 'reports', element: <AdminReportsPage /> },
          { path: 'team', element: <AdminTeamPage /> },
          { path: 'notifications', element: <AdminNotificationsPage /> },
          { path: 'messages', element: <Navigate to="/admin/dashboard" replace /> },
        ],
      },
      // Safely redirect legacy non-admin portal URLs to the Admin dashboard
      { path: 'technician/*', element: <Navigate to="/admin/dashboard" replace /> },
      { path: 'technician', element: <Navigate to="/admin/dashboard" replace /> },
      { path: 'salesperson/*', element: <Navigate to="/admin/dashboard" replace /> },
      { path: 'salesperson', element: <Navigate to="/admin/dashboard" replace /> },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
]);
