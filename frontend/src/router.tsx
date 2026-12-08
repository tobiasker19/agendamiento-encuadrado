import { createBrowserRouter, Navigate } from 'react-router'
import RequireAuth from './auth/RequireAuth'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'
import PanelPage from './pages/PanelPage'

/** Todas las rutas de la aplicación. */
export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/panel" replace /> },
  { path: '/login', element: <LoginPage /> },
  {
    path: '/panel',
    element: (
      <RequireAuth>
        <PanelPage />
      </RequireAuth>
    ),
  },
  { path: '*', element: <NotFoundPage /> },
])
