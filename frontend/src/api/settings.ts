/** Configuración del centro (solo Administrador): datos, horario, días cerrados, equipo y servicios. */

import { request } from './client'

/** Un tramo de horario. weekday: 0 = lunes … 6 = domingo. Horas en formato "HH:MM". */
export type TimeRange = { weekday: number; starts_at: string; ends_at: string }

export type Closure = { date: string; reason: string }

export type TeamMember = {
  membership_id: number
  name: string
  role: 'admin' | 'professional'
  specialty: string
  availability: TimeRange[]
}

export type Service = {
  id: number
  category: string
  name: string
  price_clp: number
  duration_minutes: number
  professional_ids: number[]
}

export type ServiceInput = Omit<Service, 'id'>

/** Versión vigente de los términos y condiciones. `updated_at` es cuándo se creó esta versión. */
export type CenterTerms = { id: number; version: number; content: string; updated_at: string }

export type CenterSettings = {
  center: { id: number; name: string; slug: string; description: string }
  hours: TimeRange[]
  closures: Closure[]
  team: TeamMember[]
  services: Service[]
  terms: CenterTerms | null
}

const json = (method: string, body: unknown) => ({ method, body: JSON.stringify(body) })

export const getSettings = (centerId: number) => request<CenterSettings>(`/centers/${centerId}/settings`)

export const updateCenter = (centerId: number, data: { name: string; description: string }) =>
  request(`/centers/${centerId}`, json('PATCH', data))

export const updateHours = (centerId: number, hours: TimeRange[]) =>
  request(`/centers/${centerId}/hours`, json('PUT', { hours }))

export const updateClosures = (centerId: number, closures: Closure[]) =>
  request(`/centers/${centerId}/closures`, json('PUT', { closures }))

export const updateTeamMember = (
  centerId: number,
  membershipId: number,
  data: { specialty: string; availability: TimeRange[] },
) => request(`/centers/${centerId}/team/${membershipId}`, json('PUT', data))

export const updateTerms = (centerId: number, content: string) =>
  request<{ terms: CenterTerms | null }>(`/centers/${centerId}/terms`, json('PUT', { content }))

export const createService = (centerId: number, data: ServiceInput) =>
  request<Service>(`/centers/${centerId}/services`, json('POST', data))

export const updateService = (centerId: number, serviceId: number, data: ServiceInput) =>
  request<Service>(`/centers/${centerId}/services/${serviceId}`, json('PUT', data))

export const deleteService = (centerId: number, serviceId: number) =>
  request<void>(`/centers/${centerId}/services/${serviceId}`, { method: 'DELETE' })
