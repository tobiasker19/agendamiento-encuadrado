import { createBrowserRouter, Navigate, Outlet } from 'react-router'
import RequireAuth from './auth/RequireAuth'
import CenterHomePage from './pages/CenterHomePage'
import CenterPickerPage from './pages/CenterPickerPage'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'

/** Todas las rutas de la aplicación. Las que están bajo /panel exigen sesión. */
export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/panel" replace /> },
  { path: '/login', element: <LoginPage /> },
  {
    path: '/panel',
    element: (
      <RequireAuth>
        <Outlet />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <CenterPickerPage /> },
      { path: ':centerId', element: <CenterHomePage /> },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])
