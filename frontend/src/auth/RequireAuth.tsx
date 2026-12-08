import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { useSession } from './session'

/** Muestra el contenido solo con sesión. Si no hay, manda al login. */
export default function RequireAuth({ children }: { children: ReactNode }) {
  const { data: session, isPending } = useSession()

  if (isPending) return null

  if (!session) return <Navigate to="/login" replace />

  return children
}
