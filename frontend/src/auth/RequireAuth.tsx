import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import Loading from '../components/Loading'
import PublicMessage from '../components/PublicMessage'
import { useSession } from './session'

/** Muestra el contenido solo con sesión. Si no hay, manda al login. Mientras se revisa, avisa que está cargando. */
export default function RequireAuth({ children }: { children: ReactNode }) {
  const { data: session, isPending } = useSession()

  if (isPending) {
    return (
      <PublicMessage>
        <Loading />
      </PublicMessage>
    )
  }

  if (!session) return <Navigate to="/login" replace />

  return children
}
