/** Agenda del centro en la plataforma. El backend decide qué citas y datos ve cada rol. */

import { request } from './client'

export type AgendaAppointment = {
  id: number
  starts_at: string
  ends_at: string
  service: string
  professional: { id: number; name: string }
  /** El comentario solo viene para el Administrador y el profesional de la cita. */
  patient: { name: string; phone: string; comment?: string }
}

/** Citas confirmadas desde hoy, ordenadas por hora. */
export async function getAgenda(centerId: number): Promise<AgendaAppointment[]> {
  const { appointments } = await request<{ appointments: AgendaAppointment[] }>(`/centers/${centerId}/appointments`)
  return appointments
}
