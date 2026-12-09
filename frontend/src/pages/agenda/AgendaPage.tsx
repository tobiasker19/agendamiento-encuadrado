import { useSearchParams } from 'react-router'
import type { AgendaAppointment } from '../../api/agenda'
import { can, useMembership } from '../../auth/permissions'
import ButtonLink from '../../components/ButtonLink'
import SelectField from '../../components/SelectField'
import AgendaCalendar from './AgendaCalendar'
import AgendaDay from './AgendaDay'
import { useAgenda } from './useAgenda'
import styles from './AgendaPage.module.css'

/** Agenda desde hoy: el profesional ve la suya; administrador y recepcionista, la de todo el centro. */
export default function AgendaPage() {
  const membership = useMembership()
  const centerId = membership.center.id
  const wholeCenter = can(membership, 'view_center_agenda')
  const canBook = can(membership, 'manage_own_appointments')
  // Administrador y Profesional atienden: pueden filtrar solo sus citas. La Recepcionista no atiende.
  const attends = can(membership, 'view_own_agenda')
  const { data, isPending, error } = useAgenda(centerId)
  // La vista y el filtro quedan en la URL para que se mantengan al recargar o volver a la agenda.
  const [params, setParams] = useSearchParams()
  const calendar = params.get('vista') === 'calendario'
  const professionalId = Number(params.get('profesional')) || null
  function setParam(key: string, value: string | null) {
    setParams(
      (current) => {
        if (value) current.set(key, value)
        else current.delete(key)
        return current
      },
      { replace: true },
    )
  }

  const appointments = professionalId ? data?.filter((a) => a.professional.id === professionalId) : data
  // Con un profesional elegido ya se sabe con quién es cada cita.
  const showProfessional = wholeCenter && !professionalId
  const ownFilter = professionalId === membership.id

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1>Agenda</h1>
          <p className={styles.lead}>
            {wholeCenter && !professionalId
              ? 'Citas de todos los profesionales del centro, desde hoy.'
              : ownFilter || !wholeCenter
                ? 'Tus citas en este centro, desde hoy.'
                : 'Citas del profesional elegido, desde hoy.'}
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

      <div className={styles.toolbar}>
        <div className={styles.views} role="group" aria-label="Vista de la agenda">
          <button type="button" aria-pressed={!calendar} onClick={() => setParam('vista', null)}>
            Lista
          </button>
          <button type="button" aria-pressed={calendar} onClick={() => setParam('vista', 'calendario')}>
            Calendario
          </button>
        </div>
        {wholeCenter && data && (
          <div className={styles.filter}>
            <SelectField
              label="Mostrar"
              value={professionalId ?? ''}
              onChange={(e) => setParam('profesional', e.target.value || null)}
            >
              <option value="">Todo el centro</option>
              {attends && <option value={membership.id}>Solo mis citas</option>}
              <optgroup label="Profesionales">
                {professionalsIn(data)
                  .filter((p) => p.id !== membership.id)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </optgroup>
            </SelectField>
          </div>
        )}
      </div>

      {isPending && <p className={styles.muted}>Cargando agenda…</p>}
      {error && <p className={styles.muted}>No se pudo cargar la agenda. Recarga la página.</p>}
      {appointments && calendar && (
        <AgendaCalendar centerId={centerId} appointments={appointments} showProfessional={showProfessional} />
      )}
      {!calendar && appointments?.length === 0 && (
        <p className={styles.empty}>
          {wholeCenter && !ownFilter ? 'No hay citas agendadas desde hoy.' : 'No tienes citas agendadas desde hoy.'}
        </p>
      )}

      {appointments &&
        !calendar &&
        groupByDay(appointments).map(([day, dayAppointments]) => (
          <AgendaDay
            key={day}
            day={day}
            appointments={dayAppointments}
            centerId={centerId}
            showProfessional={showProfessional}
          />
        ))}
    </div>
  )
}

/** Quienes tienen citas en la agenda, sin repetir y por nombre: las opciones del filtro. */
function professionalsIn(appointments: AgendaAppointment[]): AgendaAppointment['professional'][] {
  const byId = new Map(appointments.map((a) => [a.professional.id, a.professional]))
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name, 'es'))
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
