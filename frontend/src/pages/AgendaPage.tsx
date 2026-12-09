import { useQuery } from '@tanstack/react-query'
import { getAgenda, type AgendaAppointment } from '../api/agenda'
import { can, useMembership } from '../auth/permissions'
import { formatDay, formatTime } from '../utils/format'
import styles from './AgendaPage.module.css'

/** Agenda desde hoy: el profesional ve la suya; administrador y recepcionista, la de todo el centro. */
export default function AgendaPage() {
  const membership = useMembership()
  const wholeCenter = can(membership, 'view_center_agenda')
  const { data, isPending, error } = useQuery({
    queryKey: ['agenda', membership.center.id],
    queryFn: () => getAgenda(membership.center.id),
  })

  return (
    <div className={styles.page}>
      <header>
        <h1>Agenda</h1>
        <p className={styles.lead}>
          {wholeCenter ? 'Citas de todos los profesionales del centro, desde hoy.' : 'Tus citas en este centro, desde hoy.'}
        </p>
      </header>

      {isPending && <p className={styles.muted}>Cargando agenda…</p>}
      {error && <p className={styles.muted}>No se pudo cargar la agenda. Recarga la página.</p>}
      {data?.length === 0 && (
        <p className={styles.empty}>{wholeCenter ? 'No hay citas agendadas desde hoy.' : 'No tienes citas agendadas desde hoy.'}</p>
      )}

      {data &&
        groupByDay(data).map(([day, appointments]) => (
          <section key={day} className={styles.day}>
            <h2 className={styles.dayTitle}>{formatDay(day)}</h2>
            <ul className={styles.list}>
              {appointments.map((appointment) => (
                <AppointmentRow key={appointment.id} appointment={appointment} showProfessional={wholeCenter} />
              ))}
            </ul>
          </section>
        ))}
    </div>
  )
}

function AppointmentRow({ appointment, showProfessional }: { appointment: AgendaAppointment; showProfessional: boolean }) {
  const { patient } = appointment
  return (
    <li className={styles.row}>
      <span className={styles.time}>
        {formatTime(appointment.starts_at)} – {formatTime(appointment.ends_at)}
      </span>
      <div className={styles.detail}>
        <span className={styles.patient}>{patient.name}</span>
        <span className={styles.muted}>
          {appointment.service}
          {showProfessional && ` · ${appointment.professional.name}`}
        </span>
        {patient.comment && <span className={styles.comment}>“{patient.comment}”</span>}
      </div>
      <a href={`tel:${patient.phone}`} className={styles.phone}>
        {patient.phone}
      </a>
    </li>
  )
}

/** Agrupa las citas por día, manteniendo el orden por hora que entrega el backend. */
function groupByDay(appointments: AgendaAppointment[]): [string, AgendaAppointment[]][] {
  const days = new Map<string, AgendaAppointment[]>()
  for (const appointment of appointments) {
    const day = appointment.starts_at.slice(0, 10)
    days.set(day, [...(days.get(day) ?? []), appointment])
  }
  return [...days.entries()]
}
