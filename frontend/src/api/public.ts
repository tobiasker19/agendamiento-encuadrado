/** Perfil público del centro: se puede pedir sin sesión. */

import { ApiError, json, request } from './client'
import type { CenterTerms, Service, TimeRange } from './settings'

/** Lo que ve el paciente. Los servicios tienen la misma forma que en la configuración. */
export type PublicCenter = {
  center: { name: string; slug: string; description: string; image_url: string }
  hours: TimeRange[]
  professionals: { id: number; name: string; slug: string; avatar_url: string; specialty: string; service_ids: number[] }[]
  services: Service[]
  /** Términos y condiciones que hay que aceptar para agendar. `null` si el centro no tiene. */
  terms: CenterTerms | null
}

/** Un centro en la portada, con quienes atienden en él. */
export type CenterSummary = PublicCenter['center'] & {
  professionals: { name: string; slug: string; avatar_url: string; specialty: string }[]
}

export const getPublicCenters = () => request<{ centers: CenterSummary[] }>('/public/centers')

/** Lo pedido, o `null` si no existe (404): la página muestra "no encontramos…" en vez de un error. */
async function nullIfNotFound<T>(promise: Promise<T>): Promise<T | null> {
  try {
    return await promise
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}

/** El perfil del centro, o `null` si no existe. */
export const getPublicCenter = (slug: string) =>
  nullIfNotFound(request<PublicCenter>(`/public/centers/${encodeURIComponent(slug)}`))

/** Un profesional en uno de los centros donde atiende, con los servicios que ofrece ahí. */
export type ProfessionalCenter = {
  name: string
  slug: string
  image_url: string
  /** Su id en ese centro: con él se agenda directo con este profesional. */
  professional_id: number
  specialty: string
  services: Service[]
}

/** Perfil público de un profesional (/p/<nombre>). */
export type PublicProfessional = {
  professional: { name: string; slug: string; avatar_url: string; bio: string }
  centers: ProfessionalCenter[]
}

/** El perfil del profesional, o `null` si no existe o no atiende pacientes. */
export const getPublicProfessional = (slug: string) =>
  nullIfNotFound(request<PublicProfessional>(`/public/professionals/${encodeURIComponent(slug)}`))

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
