/** Lógica de la portada: profesionales sin repetir y filtros por área, centro y nombre. Sin React, fácil de probar. */

import type { CenterSummary } from '../../../api/public'

export type Filters = { area: string; center: string; name: string }

export const NO_FILTERS: Filters = { area: '', center: '', name: '' }

export type Professional = {
  name: string
  slug: string
  avatar_url: string
  specialties: string[]
  centers: string[]
}

/** Una persona en un centro, con la especialidad que tiene ahí (Felipe es distinto en cada centro). */
type Entry = CenterSummary['professionals'][number] & { center: string }

const entries = (centers: CenterSummary[]): Entry[] =>
  centers.flatMap((center) => center.professionals.map((p) => ({ ...p, center: center.name })))

/** Sin tildes ni mayúsculas: "matias" encuentra a "Matías". */
const normalize = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export const hasFilters = (filters: Filters) => Boolean(filters.area || filters.center || filters.name.trim())

/** Las áreas (especialidades) disponibles, en orden alfabético. */
export function areas(centers: CenterSummary[]): string[] {
  const all = entries(centers).map((entry) => entry.specialty)
  return [...new Set(all)].filter(Boolean).sort((a, b) => a.localeCompare(b, 'es'))
}

function matching(centers: CenterSummary[], { area, center, name }: Filters): Entry[] {
  const search = normalize(name.trim())
  return entries(centers).filter(
    (entry) =>
      (!area || entry.specialty === area) &&
      (!center || entry.center === center) &&
      (!search || normalize(entry.name).includes(search)),
  )
}

/** Profesionales que cumplen los filtros, una vez cada uno, con las especialidades y centros que coinciden. */
export function filterProfessionals(centers: CenterSummary[], filters: Filters): Professional[] {
  const bySlug = new Map<string, Professional>()
  for (const { name, slug, avatar_url, specialty, center } of matching(centers, filters)) {
    const professional = bySlug.get(slug) ?? { name, slug, avatar_url, specialties: [], centers: [] }
    if (specialty && !professional.specialties.includes(specialty)) professional.specialties.push(specialty)
    professional.centers.push(center)
    bySlug.set(slug, professional)
  }
  return [...bySlug.values()].sort((a, b) => a.name.localeCompare(b.name, 'es'))
}

/** Centros donde hay alguien que cumple los filtros. Sin filtros, todos. */
export function filterCenters(centers: CenterSummary[], filters: Filters): CenterSummary[] {
  if (!hasFilters(filters)) return centers
  const names = new Set(matching(centers, filters).map((entry) => entry.center))
  return centers.filter((center) => names.has(center.name))
}
