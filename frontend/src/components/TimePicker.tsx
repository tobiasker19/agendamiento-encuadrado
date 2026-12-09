import { useState } from 'react'
import { formatDay, formatDayShort } from '../utils/format'
import styles from './TimePicker.module.css'

/** Un día con horas libres. `reserved`: las de agenda cerrada, que se marcan distinto. */
export type PickerDay = { date: string; times: string[]; reserved?: string[] }

type Props = {
  days: PickerDay[]
  onChoose: (startsAt: string) => void
  /** Texto si no hay horas. */
  emptyText: string
}

/** Elegir día y hora: primero el día, luego una de sus horas. Devuelve "2026-12-15T14:00". */
export default function TimePicker({ days, onChoose, emptyText }: Props) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  // Si el día elegido ya no tiene horas (por ejemplo, al actualizar), se muestra el primero disponible.
  const day = days.find((d) => d.date === selectedDate) ?? days[0]
  if (!day) return <p className={styles.muted}>{emptyText}</p>

  const reserved = new Set(day.reserved ?? [])
  const anyReserved = days.some((d) => d.reserved?.length)

  return (
    <div className={styles.picker}>
      <div className={styles.days} role="group" aria-label="Días con horas disponibles">
        {days.map((d) => {
          const { weekday, date } = formatDayShort(d.date)
          return (
            <button
              key={d.date}
              type="button"
              className={styles.day}
              aria-pressed={d.date === day.date}
              onClick={() => setSelectedDate(d.date)}
            >
              <span className={styles.weekday}>{weekday}</span>
              <span>{date}</span>
            </button>
          )
        })}
      </div>
      <h3 className={styles.dayTitle}>{formatDay(day.date)}</h3>
      <div className={styles.times} role="group" aria-label={`Horas del ${formatDay(day.date)}`}>
        {day.times.map((time) => (
          <button
            key={time}
            type="button"
            className={`${styles.chip} ${reserved.has(time) ? styles.reserved : ''}`}
            aria-label={reserved.has(time) ? `${time}, agenda cerrada` : undefined}
            onClick={() => onChoose(`${day.date}T${time}`)}
          >
            {time}
          </button>
        ))}
      </div>
      {anyReserved && (
        <p className={styles.legend}>
          <span className={`${styles.chip} ${styles.reserved} ${styles.sample}`} aria-hidden="true" />
          Agenda cerrada: horas que los pacientes no ven en el perfil público.
        </p>
      )}
    </div>
  )
}
