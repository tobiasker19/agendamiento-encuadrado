/** Llamadas de autenticación: login, logout y sesión actual. */

import { ApiError, request } from './client'

export type Role = 'admin' | 'professional' | 'receptionist'

export type Membership = {
  center: { id: number; name: string; slug: string }
  role: Role
}

export type Session = {
  user: { id: number; name: string; email: string }
  memberships: Membership[]
}

export function login(email: string, password: string) {
  return request<Session>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })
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
