/** Perfil público del centro: se puede pedir sin sesión. */

import { ApiError, request } from './client'
import type { Service, TimeRange } from './settings'

/** Lo que ve el paciente. Los servicios tienen la misma forma que en la configuración. */
export type PublicCenter = {
  center: { name: string; slug: string; description: string }
  hours: TimeRange[]
  professionals: { id: number; name: string; specialty: string; service_ids: number[] }[]
  services: Service[]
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
