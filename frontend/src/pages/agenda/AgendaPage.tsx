import { useLocation, useSearchParams } from 'react-router'
import type { AgendaAppointment } from '../../api/agenda'
import { can, useMembership } from '../../auth/permissions'
import ButtonLink from '../../components/ButtonLink'
import { formatDay } from '../../utils/format'
import AgendaCalendar from './AgendaCalendar'
import AppointmentItem from './AppointmentItem'
import { useAgenda } from './useAgenda'
import styles from './AgendaPage.module.css'

/** Agenda desde hoy: el profesional ve la suya; administrador y recepcionista, la de todo el centro. */
export default function AgendaPage() {
  const membership = useMembership()
  const centerId = membership.center.id
  const wholeCenter = can(membership, 'view_center_agenda')
  const canBook = can(membership, 'manage_own_appointments')
  const { data, isPending, error } = useAgenda(centerId)
  // Aviso al volver de agendar una cita.
  const notice = (useLocation().state as { notice?: string } | null)?.notice
  // La vista queda en la URL para que se mantenga al recargar o volver a la agenda.
  const [params, setParams] = useSearchParams()
  const calendar = params.get('vista') === 'calendario'
  const showView = (view: 'lista' | 'calendario') => setParams(view === 'lista' ? {} : { vista: view }, { replace: true })

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1>Agenda</h1>
          <p className={styles.lead}>
            {wholeCenter ? 'Citas de todos los profesionales del centro, desde hoy.' : 'Tus citas en este centro, desde hoy.'}
          </p>
        </div>
        {canBook && (
          <div className={styles.headerActions}>
            <ButtonLink to={`/panel/${centerId}/agenda/cerrada`} variant="secondary">
              Agenda cerrada
            </ButtonLink>
            <ButtonLink to={`/panel/${centerId}/agenda/nueva`}>Agendar cita</ButtonLink>
          </div>
        )}
      </header>

      <div className={styles.views} role="group" aria-label="Vista de la agenda">
        <button type="button" aria-pressed={!calendar} onClick={() => showView('lista')}>
          Lista
        </button>
        <button type="button" aria-pressed={calendar} onClick={() => showView('calendario')}>
          Calendario
        </button>
      </div>

      {notice && (
        <p className={styles.notice} role="status">
          {notice}
        </p>
      )}
      {isPending && <p className={styles.muted}>Cargando agenda…</p>}
      {error && <p className={styles.muted}>No se pudo cargar la agenda. Recarga la página.</p>}
      {data && calendar && <AgendaCalendar centerId={centerId} appointments={data} showProfessional={wholeCenter} />}
      {!calendar && data?.length === 0 && (
        <p className={styles.empty}>{wholeCenter ? 'No hay citas agendadas desde hoy.' : 'No tienes citas agendadas desde hoy.'}</p>
      )}

      {data &&
        !calendar &&
        groupByDay(data).map(([day, appointments]) => (
          <section key={day} className={styles.day}>
            <h2 className={styles.dayTitle}>{formatDay(day)}</h2>
            <ul className={styles.list}>
              {appointments.map((appointment) => (
                <AppointmentItem key={appointment.id} centerId={centerId} appointment={appointment} showProfessional={wholeCenter} />
              ))}
            </ul>
          </section>
        ))}
    </div>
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
