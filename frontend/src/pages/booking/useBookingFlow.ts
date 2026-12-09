import { useState } from 'react'
import type { PublicCenter } from '../../api/public'

export type Step = 'service' | 'professional' | 'time' | 'patient'
export type StartWith = 'service' | 'professional'

export const STEP_LABELS: Record<Step, string> = {
  service: 'Servicio',
  professional: 'Profesional',
  time: 'Hora',
  patient: 'Tus datos',
}

/** Lo que escribe el paciente. Vive en la página para no perderlo si hay que elegir otra hora. */
export type PatientDraft = { name: string; email: string; country: string; phone: string; comment: string }

export const EMPTY_PATIENT: PatientDraft = { name: '', email: '', country: '+56', phone: '', comment: '' }

type Selection = { serviceId: number | null; professionalId: number | null; startsAt: string | null }

const EMPTY: Selection = { serviceId: null, professionalId: null, startsAt: null }

/** Orden de los pasos: el paciente empieza por el servicio o por el profesional, y después elige el otro. */
export function stepOrder(start: StartWith): Step[] {
  return start === 'service' ? ['service', 'professional', 'time', 'patient'] : ['professional', 'service', 'time', 'patient']
}

function isDone(step: Step, selection: Selection): boolean {
  if (step === 'service') return selection.serviceId !== null
  if (step === 'professional') return selection.professionalId !== null
  if (step === 'time') return selection.startsAt !== null
  return false
}

/** Lo que llega en la URL (?servicio=3 o ?profesional=2), solo si existe en el centro y es compatible. */
function initialSelection(center: PublicCenter, serviceId: number | null, professionalId: number | null): Selection {
  const service = center.services.find((s) => s.id === serviceId)
  const professional = center.professionals.find((p) => p.id === professionalId)
  const compatible = !service || !professional || professional.service_ids.includes(service.id)
  return {
    serviceId: service?.id ?? null,
    professionalId: professional && compatible ? professional.id : null,
    startsAt: null,
  }
}

/**
 * Estado del flujo de agendar. El paso actual no se guarda: es el primero que falta por elegir.
 * Así, al cambiar algo ya elegido, se borra eso y lo que venía después, y el flujo vuelve solo a ese paso.
 */
export function useBookingFlow(center: PublicCenter, serviceId: number | null, professionalId: number | null) {
  const [start, setStart] = useState<StartWith>(professionalId !== null && serviceId === null ? 'professional' : 'service')
  const [selection, setSelection] = useState(() => initialSelection(center, serviceId, professionalId))

  const order = stepOrder(start)
  const step = order.find((s) => !isDone(s, selection)) ?? 'patient'

  const service = center.services.find((s) => s.id === selection.serviceId) ?? null
  const professional = center.professionals.find((p) => p.id === selection.professionalId) ?? null

  // Cada lista muestra solo lo compatible con lo ya elegido.
  const services = professional ? center.services.filter((s) => professional.service_ids.includes(s.id)) : center.services
  const professionals = service
    ? center.professionals.filter((p) => p.service_ids.includes(service.id))
    : center.professionals.filter((p) => p.service_ids.length > 0)

  /** Borra lo elegido en ese paso y en los siguientes. */
  function change(target: Step) {
    const cleared = order.slice(order.indexOf(target))
    setSelection((current) => ({
      serviceId: cleared.includes('service') ? null : current.serviceId,
      professionalId: cleared.includes('professional') ? null : current.professionalId,
      startsAt: null,
    }))
  }

  return {
    start,
    step,
    order,
    service,
    professional,
    services,
    professionals,
    startsAt: selection.startsAt,
    /** Solo antes de elegir algo: cambia por dónde empezar. */
    startWith(next: StartWith) {
      setStart(next)
      setSelection(EMPTY)
    },
    chooseService: (id: number) => setSelection((s) => ({ ...s, serviceId: id, startsAt: null })),
    chooseProfessional: (id: number) => setSelection((s) => ({ ...s, professionalId: id, startsAt: null })),
    chooseTime: (startsAt: string) => setSelection((s) => ({ ...s, startsAt })),
    change,
  }
}
