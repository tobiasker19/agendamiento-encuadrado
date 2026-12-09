import { useQuery } from '@tanstack/react-query'
import { getPlatformAvailability } from '../../api/agenda'
import TimePicker from '../../components/TimePicker'
import styles from './PlatformTimePicker.module.css'

type Props = {
  centerId: number
  serviceId: number
  professionalId: number
  /** Al reagendar: la hora actual de la cita cuenta como libre. */
  appointmentId?: number
  onChoose: (startsAt: string) => void
}

/** Horas libres desde la plataforma, incluidas las de agenda cerrada (marcadas). */
export default function PlatformTimePicker({ centerId, serviceId, professionalId, appointmentId, onChoose }: Props) {
  const { data, isPending, error } = useQuery({
    queryKey: ['platform-availability', centerId, serviceId, professionalId, appointmentId],
    queryFn: () => getPlatformAvailability(centerId, serviceId, professionalId, appointmentId),
  })

  if (isPending) return <p className={styles.muted}>Buscando horas disponibles…</p>
  if (error) return <p className={styles.error}>{error.message}</p>
  return <TimePicker days={data} onChoose={onChoose} emptyText="No quedan horas libres en los próximos 30 días." />
}
