/** Llamadas de autenticación: login, logout y sesión actual. */

import { ApiError, json, request } from './client'

export type Role = 'admin' | 'professional' | 'receptionist'

/** Lo que un rol puede hacer en un centro. La lista la define el backend (app/centers/permissions.py). */
export type Permission =
  | 'view_center'
  | 'view_own_agenda'
  | 'view_center_agenda'
  | 'manage_own_appointments'
  | 'manage_all_appointments'
  | 'edit_center'
  | 'manage_services'

export type Membership = {
  /** Id de la membresía (persona + centro): identifica a la persona como profesional de este centro. */
  id: number
  center: { id: number; name: string; slug: string; image_url: string }
  role: Role
  permissions: Permission[]
}

export type Session = {
  user: { id: number; name: string; email: string; avatar_url: string }
  memberships: Membership[]
}

export function login(email: string, password: string) {
  return request<Session>('/auth/login', json('POST', { email, password }))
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
