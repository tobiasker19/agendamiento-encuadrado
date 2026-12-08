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
