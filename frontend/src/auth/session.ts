import { useQuery, useQueryClient } from '@tanstack/react-query'
import { getSession, type Session } from '../api/auth'

const SESSION_KEY = ['session']

/** La sesión actual. Se pide al backend una vez y queda guardada para todas las pantallas. */
export function useSession() {
  return useQuery({ queryKey: SESSION_KEY, queryFn: getSession, retry: false })
}

/** Para actualizar la sesión guardada después de iniciar o cerrar sesión, sin volver a pedirla. */
export function useSetSession() {
  const queryClient = useQueryClient()
  return (session: Session | null) => queryClient.setQueryData(SESSION_KEY, session)
}

/**
 * Solo acepta rutas internas como destino después del login.
 * Evita que un enlace como /login?next=https://sitio-falso.com redirija fuera de la aplicación.
 */
export function safeNextPath(next: string | null): string {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/panel'
}
