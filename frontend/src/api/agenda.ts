/** Agenda del centro en la plataforma. El backend decide qué citas y datos ve cada rol, y quién puede cambiarlas. */

import { request } from './client'
import type { Patient } from './public'
import type { TimeRange } from './settings'

export type AgendaAppointment = {
  id: number
  starts_at: string
  ends_at: string
  service: string
  service_id: number
  professional: { id: number; name: string }
  /** El comentario solo viene para el Administrador y el profesional de la cita. */
  patient: { name: string; phone: string; comment?: string }
  /** Si quien mira puede reagendarla o cancelarla. */
  can_manage: boolean
  /** Versión de los TyC que aceptó el paciente. `null` si el centro no tenía o se agendó desde la plataforma. */
  terms_version: number | null
}

/** Un día con horas libres. `reserved` son las de agenda cerrada: solo se agendan desde la plataforma. */
export type PlatformDay = { date: string; times: string[]; reserved: string[] }

export type NewAppointment = { service_id: number; professional_id: number; starts_at: string; patient: Patient }

const json = (method: string, body: unknown) => ({ method, body: JSON.stringify(body) })

/** Citas confirmadas desde hoy, ordenadas por hora. */
export async function getAgenda(centerId: number): Promise<AgendaAppointment[]> {
  const { appointments } = await request<{ appointments: AgendaAppointment[] }>(`/centers/${centerId}/appointments`)
  return appointments
}

/** Horas libres desde la plataforma. Con `appointmentId`, la hora de esa cita cuenta como libre (para reagendarla). */
export async function getPlatformAvailability(
  centerId: number,
  serviceId: number,
  professionalId: number,
  appointmentId?: number,
): Promise<PlatformDay[]> {
  const params = new URLSearchParams({ service_id: String(serviceId), professional_id: String(professionalId) })
  if (appointmentId) params.set('appointment_id', String(appointmentId))
  const { days } = await request<{ days: PlatformDay[] }>(`/centers/${centerId}/availability?${params}`)
  return days.filter((day) => day.times.length > 0)
}

export const createAppointment = (centerId: number, input: NewAppointment) =>
  request<AgendaAppointment>(`/centers/${centerId}/appointments`, json('POST', input))

export const rescheduleAppointment = (centerId: number, appointmentId: number, startsAt: string) =>
  request<AgendaAppointment>(`/centers/${centerId}/appointments/${appointmentId}`, json('PATCH', { starts_at: startsAt }))

export const cancelAppointment = (centerId: number, appointmentId: number) =>
  request<void>(`/centers/${centerId}/appointments/${appointmentId}/cancel`, { method: 'POST' })

/** Disponibilidad (lo que asignó el Administrador) y horas de agenda cerrada de un profesional. */
export type ReservedHours = { availability: TimeRange[]; reserved: TimeRange[] }

export const getReservedHours = (centerId: number, memberId: number) =>
  request<ReservedHours>(`/centers/${centerId}/team/${memberId}/reserved`)

export const saveReservedHours = (centerId: number, memberId: number, reserved: TimeRange[]) =>
  request<ReservedHours>(`/centers/${centerId}/team/${memberId}/reserved`, json('PUT', { reserved }))
