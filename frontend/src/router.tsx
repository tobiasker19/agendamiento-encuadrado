import { createBrowserRouter, Outlet } from 'react-router'
import RequireAuth from './auth/RequireAuth'
import RequirePermission from './auth/RequirePermission'
import AgendaPage from './pages/agenda/AgendaPage'
import NewAppointmentPage from './pages/agenda/NewAppointmentPage'
import ReservedHoursPage from './pages/agenda/ReservedHoursPage'
import BookingPage from './pages/booking/BookingPage'
import CenterHomePage from './pages/center/CenterHomePage'
import CenterLayout from './pages/center/CenterLayout'
import CenterPickerPage from './pages/center/CenterPickerPage'
import MyProfilePage from './pages/center/MyProfilePage'
import CenterSettingsPage from './pages/settings/CenterSettingsPage'
import HomePage from './pages/public/home/HomePage'
import LoginPage from './pages/login/LoginPage'
import NotFoundPage from './pages/errors/NotFoundPage'
import ProfessionalProfilePage from './pages/public/ProfessionalProfilePage'
import PublicCenterPage from './pages/public/PublicCenterPage'

/**
 * Todas las rutas de la aplicación.
 * - Las que están bajo /panel exigen sesión (RequireAuth).
 * - Las de un centro exigen pertenecer a él (CenterLayout) y, algunas, un permiso (RequirePermission).
 */
export const router = createBrowserRouter([
  // Portada pública: elegir un centro para agendar, o ingresar a la plataforma.
  { path: '/', element: <HomePage /> },
  { path: '/login', element: <LoginPage /> },
  // Perfil público y agendar: sin sesión.
  { path: '/centro/:slug', element: <PublicCenterPage /> },
  { path: '/centro/:slug/agendar', element: <BookingPage /> },
  { path: '/p/:slug', element: <ProfessionalProfilePage /> },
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
          // Rutas al mismo nivel (no anidadas) para que todas reciban el centro desde CenterLayout.
          {
            path: 'agenda/nueva',
            element: (
              <RequirePermission permission="manage_own_appointments">
                <NewAppointmentPage />
              </RequirePermission>
            ),
          },
          {
            path: 'agenda/cerrada',
            element: (
              <RequirePermission permission="manage_own_appointments">
                <ReservedHoursPage />
              </RequirePermission>
            ),
          },
          {
            path: 'configuracion',
            element: (
              <RequirePermission permission="edit_center">
                <CenterSettingsPage />
              </RequirePermission>
            ),
          },
          {
            // Solo quien atiende tiene perfil público.
            path: 'perfil',
            element: (
              <RequirePermission permission="view_own_agenda">
                <MyProfilePage />
              </RequirePermission>
            ),
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])
