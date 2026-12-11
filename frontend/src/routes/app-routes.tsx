import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom'
import { AuthProvider } from '../contexts/auth-context'
import { ProtectedRoute } from '../components/auth/protected-route'
import { AdminLayout } from '../layouts/admin-layout'
import { PublicLayout } from '../layouts/public-layout'
import { LoginPage } from '../pages/auth/login-page'
import { DashboardPage } from '../pages/dashboard/dashboard-page'
import { IncidentsPage } from '../pages/incidents/incidents-page'
import { IncidentDetailPage } from '../pages/incidents/incident-detail-page'
import { ReportsPage } from '../pages/reports/reports-page'
import { MapPage } from '../pages/map/map-page'
import { CategoriesPage } from '../pages/categories/categories-page'
import { DepartmentsPage } from '../pages/departments/departments-page'
import { UsersPage } from '../pages/users/users-page'
import { SettingsPage } from '../pages/settings/settings-page'
import { ReportIncidentPage } from '../pages/citizen/report-incident-page'
import { TrackReportPage } from '../pages/citizen/track-report-page'
import { NotFoundPage } from '../pages/not-found-page'

function RootProviders() {
  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  )
}

export const router = createBrowserRouter([
  {
    element: <RootProviders />,
    children: [
      { path: '/', element: <Navigate to="/admin" replace /> },
      { path: '/login', element: <LoginPage /> },
      {
        element: <ProtectedRoute />,
        children: [
          {
            path: '/admin',
            element: <AdminLayout />,
            children: [
              { index: true, element: <DashboardPage /> },
              { path: 'incidencias', element: <IncidentsPage /> },
              { path: 'incidencias/:id', element: <IncidentDetailPage /> },
              { path: 'reportes', element: <ReportsPage /> },
              { path: 'mapa', element: <MapPage /> },
              { path: 'categorias', element: <CategoriesPage /> },
              { path: 'dependencias', element: <DepartmentsPage /> },
              { path: 'usuarios', element: <UsersPage /> },
              { path: 'configuracion', element: <SettingsPage /> },
            ],
          },
        ],
      },
      {
        element: <PublicLayout />,
        children: [
          { path: '/reportar-incidencia', element: <ReportIncidentPage /> },
          { path: '/consultar-reporte', element: <TrackReportPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
