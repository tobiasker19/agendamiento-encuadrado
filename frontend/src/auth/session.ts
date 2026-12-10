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
 * Cierra la sesión y recarga la página en el login: así se borra de la memoria todo lo del usuario anterior
 * y, en un computador compartido, el siguiente no hereda nada.
 */
export function useLogout() {
  return async () => {
    await logout()
    window.location.replace('/login')
  }
}
