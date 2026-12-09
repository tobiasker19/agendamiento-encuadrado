/** Formato de datos para mostrarlos en pantalla. */

import type { TimeRange } from '../api/settings'

export const WEEKDAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']

const clp = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' })

/** 25000 → "$25.000". 0 → "Gratis". */
export function formatPrice(price: number): string {
  return price === 0 ? 'Gratis' : clp.format(price)
}

/** 50 → "50 min". 90 → "1 h 30 min". */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest} min`
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
}

/** Tramos de un día como texto: "09:00 a 13:00 y 14:00 a 19:00". */
function dayText(ranges: TimeRange[]): string {
  return ranges.map((r) => `${r.starts_at} a ${r.ends_at}`).join(' y ')
}

/**
 * Resume el horario semanal juntando días seguidos con los mismos tramos:
 * ["Lunes a viernes: 09:00 a 13:00 y 14:00 a 19:00", "Sábado: 09:00 a 13:00"]. Los días sin tramos no aparecen.
 */
export function summarizeWeek(ranges: TimeRange[]): string[] {
  const byDay = WEEKDAYS.map((_, day) => dayText(ranges.filter((r) => r.weekday === day)))
  const lines: string[] = []
  let start = 0
  for (let day = 1; day <= WEEKDAYS.length; day++) {
    if (day < WEEKDAYS.length && byDay[day] === byDay[start]) continue
    if (byDay[start]) {
      const days = day - 1 === start ? WEEKDAYS[start] : `${WEEKDAYS[start]} a ${WEEKDAYS[day - 1].toLowerCase()}`
      lines.push(`${days}: ${byDay[start]}`)
    }
    start = day
  }
  return lines
}

/** Agrupa por categoría, manteniendo el orden. Los que no tienen categoría quedan en "Otros servicios". */
export function groupByCategory<T extends { category: string }>(items: T[]): [string, T[]][] {
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const key = item.category || 'Otros servicios'
    groups.set(key, [...(groups.get(key) ?? []), item])
  }
  return [...groups.entries()]
}

const longDay = new Intl.DateTimeFormat('es-CL', { weekday: 'long', day: 'numeric', month: 'long' })
const shortWeekday = new Intl.DateTimeFormat('es-CL', { weekday: 'short' })
const shortDate = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short' })

/** "2026-12-15" o "2026-12-15T14:00" → fecha local, sin que la zona horaria cambie el día. */
function localDate(iso: string): Date {
  return new Date(`${iso.slice(0, 10)}T00:00`)
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** "2026-12-15" → "Martes 15 de diciembre". */
export function formatDay(iso: string): string {
  return capitalize(longDay.format(localDate(iso)))
}

/** "2026-12-15" → { weekday: "Mar", date: "15 dic" }, para los botones de días. */
export function formatDayShort(iso: string): { weekday: string; date: string } {
  const date = localDate(iso)
  return { weekday: capitalize(shortWeekday.format(date).replace('.', '')), date: shortDate.format(date).replace('.', '') }
}

/** "2026-12-15T14:00" → "14:00". */
export function formatTime(iso: string): string {
  return iso.slice(11, 16)
}

/** "2026-12-15T14:00" → "Martes 15 de diciembre, 14:00". */
export function formatDateTime(iso: string): string {
  return `${formatDay(iso)}, ${formatTime(iso)}`
}

const instant = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

/** Fecha con zona horaria ("2026-12-09T01:49:00+00:00") en la hora local de quien mira: "8 de diciembre de 2026, 22:49". */
export function formatInstant(iso: string): string {
  return instant.format(new Date(iso))
}
