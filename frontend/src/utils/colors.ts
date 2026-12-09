/** Colores para distinguir personas: los de la marca y cuatro complementarios. Ver docs/3-decisiones.md. */
export const PALETTE = ['#1915d1', '#f15f51', '#2a9d8f', '#7b61ff', '#d97706', '#5b8def']

/** El color de un profesional en la agenda, según su id: siempre el mismo en la lista, el calendario y la leyenda. */
export function professionalColor(id: number): string {
  return PALETTE[id % PALETTE.length]
}
