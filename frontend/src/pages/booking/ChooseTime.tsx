import { useQuery } from '@tanstack/react-query'
import { getAvailability } from '../../api/public'
import TimePicker from '../../components/TimePicker'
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

  if (isPending) return <p className={styles.muted}>Buscando horas disponibles…</p>
  if (error) return <p className={styles.error}>No se pudieron cargar las horas. Intenta de nuevo.</p>

  return (
    <div className={styles.time}>
      {notice && (
        <p className={styles.notice} role="alert">
          {notice}
        </p>
      )}
      <TimePicker
        days={days}
        onChoose={onChoose}
        emptyText="No quedan horas en los próximos 30 días. Prueba con otro profesional o servicio."
      />
    </div>
  )
}
