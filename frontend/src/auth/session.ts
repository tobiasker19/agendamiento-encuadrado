import { useQuery, useQueryClient } from '@tanstack/react-query'
import { getSession, logout, type Session } from '../api/auth'

const SESSION_KEY = ['session']

/** La sesión actual. Se pide al backend una vez y queda guardada para todas las pantallas. */
export function useSession() {
  return useQuery({ queryKey: SESSION_KEY, queryFn: getSession, retry: false })
}

/** Guarda la sesión que devuelve el login, sin volver a pedirla al backend. */
export function useSetSession() {
  const queryClient = useQueryClient()
  return (session: Session | null) => queryClient.setQueryData(SESSION_KEY, session)
}

/**
 * Cierra la sesión y vuelve al login recargando la página completa.
 * La recarga borra de la memoria del navegador todo lo del usuario anterior (sesión y datos en caché),
 * así el siguiente que use el computador no hereda nada, ni siquiera la página donde estaba el anterior.
 */
export function useLogout() {
  return async () => {
    await logout()
    window.location.replace('/login')
  }
}

/**
 * Solo acepta rutas internas como destino después del login.
 * Evita que un enlace como /login?next=https://sitio-falso.com redirija fuera de la aplicación.
 */
export function safeNextPath(next: string | null): string {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/panel'
}
