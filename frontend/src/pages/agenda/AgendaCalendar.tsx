import { useState, type CSSProperties } from 'react'
import type { AgendaAppointment } from '../../api/agenda'
import Button from '../../components/Button'
import { formatDay, formatDayShort, formatTime } from '../../utils/format'
import AppointmentItem from './AppointmentItem'
import { hourRange, minutesOf, placeInLanes, today, weekDays } from './week'
import styles from './AgendaCalendar.module.css'
import listStyles from './AgendaPage.module.css'

type Props = { centerId: number; appointments: AgendaAppointment[]; showProfessional: boolean }

/** Agenda en formato semanal. Al elegir una cita se muestra su detalle debajo, con Reagendar y Cancelar. */
export default function AgendaCalendar({ centerId, appointments, showProfessional }: Props) {
  // 0 es la semana actual. La agenda parte hoy, así que no se navega a semanas anteriores.
  const [week, setWeek] = useState(0)
  const [selectedId, setSelectedId] = useState<number | null>(null)

  const days = weekDays(week)
  const inWeek = appointments.filter((a) => days.includes(a.starts_at.slice(0, 10)))
  const [firstHour, lastHour] = hourRange(inWeek)
  const hours = Array.from({ length: lastHour - firstHour }, (_, i) => firstHour + i)
  // Si la cita se cancela, deja de venir en la agenda y el detalle se cierra solo.
  const selected = appointments.find((a) => a.id === selectedId)
  const current = today()

  // Posición vertical en "horas" desde la primera fila; el CSS la multiplica por el alto de una hora.
  const offset = (iso: string) => (minutesOf(iso) - firstHour * 60) / 60

  return (
    <div className={styles.calendar}>
      <div className={styles.toolbar}>
        <Button variant="secondary" disabled={week === 0} onClick={() => setWeek(week - 1)} aria-label="Semana anterior">
          ‹
        </Button>
        <strong className={styles.range}>
          {formatDayShort(days[0]).date} – {formatDayShort(days[6]).date}
        </strong>
        <Button variant="secondary" onClick={() => setWeek(week + 1)} aria-label="Semana siguiente">
          ›
        </Button>
        {week > 0 && (
          <Button variant="link" onClick={() => setWeek(0)}>
            Esta semana
          </Button>
        )}
        {inWeek.length === 0 && <span className={styles.muted}>No hay citas esta semana.</span>}
      </div>

      <div className={styles.scroll}>
        <div className={styles.grid} style={{ '--hours': hours.length } as CSSProperties}>
          <div className={styles.corner} />
          {days.map((day) => {
            const { weekday, date } = formatDayShort(day)
            return (
              <div key={day} className={`${styles.dayHeader} ${day === current ? styles.today : ''}`}>
                <span>{weekday}</span>
                <strong>{date}</strong>
              </div>
            )
          })}

          <div className={styles.hours}>
            {hours.map((hour) => (
              <span key={hour} className={styles.hour}>
                {String(hour).padStart(2, '0')}:00
              </span>
            ))}
          </div>
          {days.map((day) => (
            <div key={day} className={`${styles.column} ${day < current ? styles.past : ''}`}>
              {placeInLanes(inWeek.filter((a) => a.starts_at.startsWith(day))).map(({ appointment, lane, lanes }) => (
                <button
                  key={appointment.id}
                  type="button"
                  className={`${styles.event} ${appointment.id === selectedId ? styles.selected : ''}`}
                  style={{
                    top: `calc(${offset(appointment.starts_at)} * var(--hour-height))`,
                    height: `calc(${offset(appointment.ends_at) - offset(appointment.starts_at)} * var(--hour-height))`,
                    left: `${(lane / lanes) * 100}%`,
                    width: `${100 / lanes}%`,
                  }}
                  aria-pressed={appointment.id === selectedId}
                  title={`${formatTime(appointment.starts_at)} – ${formatTime(appointment.ends_at)} · ${appointment.patient.name} · ${appointment.service} · ${appointment.professional.name}`}
                  onClick={() => setSelectedId(appointment.id === selectedId ? null : appointment.id)}
                >
                  <span className={styles.eventTitle}>
                    <span className={styles.eventTime}>{formatTime(appointment.starts_at)}</span> {appointment.patient.name}
                  </span>
                  <span className={styles.eventDetail}>
                    {showProfessional ? appointment.professional.name : appointment.service}
                  </span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>

      {selected && (
        <section className={listStyles.day} aria-label="Cita seleccionada">
          <div className={styles.detailHeader}>
            <h2 className={styles.detailTitle}>{formatDay(selected.starts_at)}</h2>
            <Button variant="link" onClick={() => setSelectedId(null)}>
              Cerrar
            </Button>
          </div>
          <ul className={listStyles.list}>
            <AppointmentItem key={selected.id} centerId={centerId} appointment={selected} showProfessional={showProfessional} />
          </ul>
        </section>
      )}
    </div>
  )
}
