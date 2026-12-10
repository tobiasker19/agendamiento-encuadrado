/** Llamadas de autenticación: login, logout y sesión actual. */

import { ApiError, json, request } from './client'

export type Role = 'admin' | 'professional' | 'receptionist'

/** Lo que un rol puede hacer en un centro. La lista la define el backend (app/centers/permissions.py). */
export type Permission =
  | 'view_center'
  /** Tener agenda propia, es decir, atender pacientes. Por eso también define quién tiene "Mi perfil". */
  | 'view_own_agenda'
  | 'view_center_agenda'
  | 'view_patient_comments'
  | 'manage_own_appointments'
  | 'manage_all_appointments'
  | 'edit_center'
  | 'manage_services'

export type Membership = {
  /** Id de la membresía (persona + centro): identifica a la persona como profesional de este centro. */
  id: number
  center: { id: number; name: string; slug: string; image_url: string }
  role: Role
  /** Especialidad en este centro (la define el Administrador). Vacía para quien no atiende. */
  specialty: string
  permissions: Permission[]
}

export type Session = {
  user: { id: number; name: string; email: string; avatar_url: string; slug: string; bio: string }
  memberships: Membership[]
}

/** `remember`: la sesión dura 30 días en vez de terminar al cerrar el navegador. */
export function login(email: string, password: string, remember: boolean) {
  return request<Session>('/auth/login', json('POST', { email, password, remember }))
}

/** Cuenta de ejemplo del login: `label` es el caso que permite probar (un rol, o varios centros). */
export type DemoAccount = { label: string; description: string; name: string; email: string; avatar_url: string }

export type DemoAccounts = { password: string; accounts: DemoAccount[] }

export function getDemoAccounts() {
  return request<DemoAccounts>('/auth/demo-accounts')
}

/** Edita el perfil propio (hoy, el "Sobre mí"). Devuelve la sesión actualizada. */
export function updateProfile(bio: string) {
  return request<Session>('/auth/me', json('PATCH', { bio }))
}

export function logout() {
  return request<void>('/auth/logout', { method: 'POST' })
}

/** La sesión actual, o `null` si no hay sesión iniciada. */
export async function getSession(): Promise<Session | null> {
  try {
    return await request<Session>('/auth/me')
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null
    throw error
  }
}
