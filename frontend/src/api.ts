/** Llamadas al backend. Todas pasan por `request`, que maneja JSON y errores en un solo lugar. */

export type Role = 'admin' | 'professional' | 'receptionist'

export type Membership = {
  center: { id: number; name: string; slug: string }
  role: Role
}

export type Session = {
  user: { id: number; name: string; email: string }
  memberships: Membership[]
}

/** Error de la API con el formato del backend: { error: { code, message, fields? } }. */
export class ApiError extends Error {
  status: number
  code: string
  fields: Record<string, string>

  constructor(status: number, code: string, message: string, fields: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  })

  if (response.status === 204) return undefined as T

  const body = await response.json().catch(() => null)
  if (!response.ok) {
    const error = body?.error
    throw new ApiError(
      response.status,
      error?.code ?? 'unknown_error',
      error?.message ?? 'Algo salió mal. Intenta de nuevo.',
      error?.fields,
    )
  }
  return body as T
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
