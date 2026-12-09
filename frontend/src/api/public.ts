/** Perfil público del centro: se puede pedir sin sesión. */

import { ApiError, json, request } from './client'
import type { CenterTerms, Service, TimeRange } from './settings'

/** Lo que ve el paciente. Los servicios tienen la misma forma que en la configuración. */
export type PublicCenter = {
  center: { name: string; slug: string; description: string; image_url: string }
  hours: TimeRange[]
  professionals: { id: number; name: string; avatar_url: string; specialty: string; service_ids: number[] }[]
  services: Service[]
  /** Términos y condiciones que hay que aceptar para agendar. `null` si el centro no tiene. */
  terms: CenterTerms | null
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

/** Horas libres de un día: fecha "2026-12-15" y horas "09:00", "09:30", … */
export type AvailableDay = { date: string; times: string[] }

/** Horas libres de un profesional para un servicio, en los próximos 30 días. Solo días con horas. */
export async function getAvailability(slug: string, serviceId: number, professionalId: number): Promise<AvailableDay[]> {
  const params = new URLSearchParams({ service_id: String(serviceId), professional_id: String(professionalId) })
  const { days } = await request<{ days: AvailableDay[] }>(`/public/centers/${encodeURIComponent(slug)}/availability?${params}`)
  return days.filter((day) => day.times.length > 0)
}

export type Patient = { name: string; email: string; phone: string; comment: string }

export type BookingInput = {
  service_id: number
  professional_id: number
  starts_at: string
  patient: Patient
  /** Versión de los TyC que el paciente leyó y aceptó. */
  terms_id?: number
}

/** Lo que se muestra en la pantalla de éxito. */
export type Booking = {
  id: number
  center: string
  service: string
  professional: string
  starts_at: string
  duration_minutes: number
  price_clp: number
}

export const bookAppointment = (slug: string, input: BookingInput) =>
  request<Booking>(`/public/centers/${encodeURIComponent(slug)}/appointments`, json('POST', input))
