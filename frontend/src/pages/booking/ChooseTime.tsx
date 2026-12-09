import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { getAvailability } from '../../api/public'
import { formatDay, formatDayShort } from '../../utils/format'
import styles from './ChooseTime.module.css'

type Props = {
  slug: string
  serviceId: number
  professionalId: number
  /** Aviso cuando la hora elegida se tomó mientras el paciente llenaba sus datos. */
  notice: string
  onChoose: (startsAt: string) => void
}

/** Paso: elegir día y hora entre las libres. Las calcula el backend. */
export default function ChooseTime({ slug, serviceId, professionalId, notice, onChoose }: Props) {
  const { data: days, isPending, error } = useQuery({
    queryKey: ['availability', slug, serviceId, professionalId],
    queryFn: () => getAvailability(slug, serviceId, professionalId),
  })
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  if (isPending) return <p className={styles.muted}>Buscando horas disponibles…</p>
  if (error) return <p className={styles.error}>No se pudieron cargar las horas. Intenta de nuevo.</p>

  // Si el día elegido ya no tiene horas (por ejemplo, al actualizar), se muestra el primero disponible.
  const day = days.find((d) => d.date === selectedDate) ?? days[0]

  return (
    <div className={styles.time}>
      {notice && (
        <p className={styles.notice} role="alert">
          {notice}
        </p>
      )}
      {!day ? (
        <p className={styles.muted}>No quedan horas en los próximos 30 días. Prueba con otro profesional o servicio.</p>
      ) : (
        <>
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
              <button key={time} type="button" className={styles.chip} onClick={() => onChoose(`${day.date}T${time}`)}>
                {time}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
