import type { ReactNode } from 'react'
import type { AgendaAppointment } from '../../api/agenda'
import { formatDay } from '../../utils/format'
import AppointmentItem from './AppointmentItem'
import styles from './AgendaDay.module.css'

type Props = {
  /** "2026-12-15": el día que se muestra como título. */
  day: string
  appointments: AgendaAppointment[]
  centerId: number
  showProfessional: boolean
  /** Acción junto al título (ej. "Cerrar" en el calendario). */
  action?: ReactNode
}

/** Tarjeta de un día con sus citas. La usan la vista de lista y el detalle del calendario. */
export default function AgendaDay({ day, appointments, centerId, showProfessional, action }: Props) {
  return (
    <section className={styles.day}>
      <header className={styles.header}>
        <h2 className={styles.title}>{formatDay(day)}</h2>
        {action}
      </header>
      <ul className={styles.list}>
        {appointments.map((appointment) => (
          <AppointmentItem key={appointment.id} centerId={centerId} appointment={appointment} showProfessional={showProfessional} />
        ))}
      </ul>
    </section>
  )
}
