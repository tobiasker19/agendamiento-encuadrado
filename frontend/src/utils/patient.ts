/** Datos del paciente mientras se escriben, y cómo se envían al backend. */

import type { Patient } from '../api/public'

/** El teléfono va separado en país y número, como se ve en el formulario. */
export type PatientDraft = { name: string; email: string; country: string; phone: string; comment: string }

export const EMPTY_PATIENT: PatientDraft = { name: '', email: '', country: '+56', phone: '', comment: '' }

/** Junta el código de país y el número. Si el número ya trae su código (+…), se respeta. */
export function joinPhone(country: string, number: string): string {
  const trimmed = number.trim()
  return trimmed.startsWith('+') ? trimmed : `${country} ${trimmed}`
}

export function toPatient({ name, email, country, phone, comment }: PatientDraft): Patient {
  return { name, email, phone: joinPhone(country, phone), comment }
}
