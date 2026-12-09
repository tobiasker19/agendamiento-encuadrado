import { createBrowserRouter, Navigate, Outlet } from 'react-router'
import RequireAuth from './auth/RequireAuth'
import RequirePermission from './auth/RequirePermission'
import AgendaPage from './pages/AgendaPage'
import BookingPage from './pages/booking/BookingPage'
import CenterHomePage from './pages/CenterHomePage'
import CenterLayout from './pages/CenterLayout'
import CenterPickerPage from './pages/CenterPickerPage'
import CenterSettingsPage from './pages/settings/CenterSettingsPage'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'
import PublicCenterPage from './pages/PublicCenterPage'

/**
 * Todas las rutas de la aplicación.
 * - Las que están bajo /panel exigen sesión (RequireAuth).
 * - Las de un centro exigen pertenecer a él (CenterLayout) y, algunas, un permiso (RequirePermission).
 */
export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/panel" replace /> },
  { path: '/login', element: <LoginPage /> },
  // Perfil público y agendar: sin sesión.
  { path: '/centro/:slug', element: <PublicCenterPage /> },
  { path: '/centro/:slug/agendar', element: <BookingPage /> },
  {
    path: '/panel',
    element: (
      <RequireAuth>
        <Outlet />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <CenterPickerPage /> },
      {
        path: ':centerId',
        element: <CenterLayout />,
        children: [
          { index: true, element: <CenterHomePage /> },
          { path: 'agenda', element: <AgendaPage /> },
          {
            path: 'configuracion',
            element: (
              <RequirePermission permission="edit_center">
                <CenterSettingsPage />
              </RequirePermission>
            ),
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])
