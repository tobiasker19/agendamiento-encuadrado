/** Fechas y horas para el calendario semanal. Las fechas son "AAAA-MM-DD" en hora local. */

import type { AgendaAppointment } from '../../api/agenda'

function isoDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Hoy, como "AAAA-MM-DD". */
export function today(): string {
  return isoDate(new Date())
}

/** Los días, de lunes a domingo, de la semana que está `offset` semanas después de la actual. */
export function weekDays(offset: number): string[] {
  const now = new Date()
  const monday = now.getDate() - ((now.getDay() + 6) % 7) + offset * 7
  return Array.from({ length: 7 }, (_, i) => isoDate(new Date(now.getFullYear(), now.getMonth(), monday + i)))
}

/** "2026-12-15T14:30" → 870 (minutos desde la medianoche). */
export function minutesOf(iso: string): number {
  return Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16))
}

/** Horas que muestra el calendario: de 08:00 a 20:00, ampliadas si alguna cita de la semana queda fuera. */
export function hourRange(appointments: AgendaAppointment[]): [number, number] {
  let first = 8
  let last = 20
  for (const appointment of appointments) {
    first = Math.min(first, Math.floor(minutesOf(appointment.starts_at) / 60))
    last = Math.max(last, Math.ceil(minutesOf(appointment.ends_at) / 60))
  }
  return [first, last]
}

export type PlacedAppointment = { appointment: AgendaAppointment; lane: number; lanes: number }

/**
 * Ubica las citas de un día en carriles, para que las que coinciden en hora (de distintos profesionales)
 * queden lado a lado en vez de encima. Solo se dividen las citas que se cruzan entre sí (un grupo);
 * las demás usan todo el ancho. Dentro del grupo, cada cita usa el primer carril libre a su hora.
 */
export function placeInLanes(appointments: AgendaAppointment[]): PlacedAppointment[] {
  const sorted = [...appointments].sort((a, b) => a.starts_at.localeCompare(b.starts_at))
  const result: PlacedAppointment[] = []
  let group: PlacedAppointment[] = []
  let laneEnds: string[] = []

  const closeGroup = () => {
    for (const item of group) result.push({ ...item, lanes: laneEnds.length })
    group = []
    laneEnds = []
  }

  for (const appointment of sorted) {
    // Si empieza cuando ya terminaron todas las del grupo, el grupo se cierra.
    if (laneEnds.length > 0 && laneEnds.every((end) => end <= appointment.starts_at)) closeGroup()
    let lane = laneEnds.findIndex((end) => end <= appointment.starts_at)
    if (lane === -1) lane = laneEnds.length
    laneEnds[lane] = appointment.ends_at
    group.push({ appointment, lane, lanes: 0 })
  }
  closeGroup()
  return result
}
