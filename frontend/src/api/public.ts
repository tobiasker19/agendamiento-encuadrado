/** Perfil público del centro: se puede pedir sin sesión. */

import { ApiError, request } from './client'
import type { TimeRange } from './settings'

export type PublicCenter = {
  center: { name: string; slug: string; description: string }
  hours: TimeRange[]
  professionals: { id: number; name: string; specialty: string; service_ids: number[] }[]
  services: {
    id: number
    category: string
    name: string
    price_clp: number
    duration_minutes: number
    professional_ids: number[]
  }[]
}

/** El perfil, o `null` si el centro no existe. */
export async function getPublicCenter(slug: string): Promise<PublicCenter | null> {
  try {
    return await request<PublicCenter>(`/public/centers/${encodeURIComponent(slug)}`)
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}
