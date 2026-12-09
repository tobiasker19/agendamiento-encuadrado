import { useMutation } from '@tanstack/react-query'
import { useState, type CSSProperties } from 'react'
import { cancelAppointment, rescheduleAppointment, type AgendaAppointment } from '../../api/agenda'
import { isSlotLost } from '../../api/client'
import Avatar from '../../components/Avatar'
import Button from '../../components/Button'
import { professionalColor } from '../../utils/colors'
import { formatDateTime, formatTime } from '../../utils/format'
import { notify } from '../../utils/toast'
import PlatformTimePicker from './PlatformTimePicker'
import { useRefreshAgenda } from './useAgenda'
import styles from './AppointmentItem.module.css'

type Props = { centerId: number; appointment: AgendaAppointment; showProfessional: boolean }

/** Una cita de la agenda. Quien puede gestionarla ve "Reagendar" y "Cancelar". */
export default function AppointmentItem({ centerId, appointment, showProfessional }: Props) {
  const [mode, setMode] = useState<'view' | 'reschedule' | 'cancel'>('view')
  const refresh = useRefreshAgenda(centerId)
  const close = () => setMode('view')

  const reschedule = useMutation({
    mutationFn: (startsAt: string) => rescheduleAppointment(centerId, appointment.id, startsAt),
    onSuccess: (moved) => {
      refresh()
      close()
      notify({ kind: 'success', title: 'Cita reagendada', text: `${moved.patient.name} · ${formatDateTime(moved.starts_at)}` })
    },
    // Si la hora se tomó mientras se elegía, se actualizan las horas para elegir otra.
    onError: (error) => isSlotLost(error) && refresh(),
  })
  const cancel = useMutation({
    mutationFn: () => cancelAppointment(centerId, appointment.id),
    onSuccess: () => {
      refresh()
      notify({
        kind: 'cancel',
        title: 'Cita cancelada',
        text: `La hora del ${formatDateTime(appointment.starts_at).toLowerCase()} quedó libre.`,
        date: appointment.starts_at.slice(0, 10),
      })
    },
  })

  const { patient } = appointment

  return (
    // Con varias personas, una barra con el color de cada una, igual que en el calendario.
    <li
      className={`${styles.item} ${showProfessional ? styles.colored : ''}`}
      style={{ '--event-color': professionalColor(appointment.professional.id) } as CSSProperties}
    >
      <div className={styles.row}>
        <span className={styles.time}>
          {formatTime(appointment.starts_at)} – {formatTime(appointment.ends_at)}
        </span>
        <div className={styles.detail}>
          <span className={styles.patient}>{patient.name}</span>
          <span className={`${styles.muted} ${styles.service}`}>
            {showProfessional && (
              <Avatar name={appointment.professional.name} src={appointment.professional.avatar_url} size={22} />
            )}
            {appointment.service}
            {showProfessional && ` · ${appointment.professional.name}`}
          </span>
          {patient.comment && <span className={styles.comment}>“{patient.comment}”</span>}
          {appointment.terms_version && (
            <span className={styles.muted}>Aceptó los términos y condiciones (versión {appointment.terms_version}).</span>
          )}
        </div>
        <div className={styles.side}>
          <a href={`tel:${patient.phone}`} className={styles.phone}>
            {patient.phone}
          </a>
          {appointment.can_manage && mode === 'view' && (
            <div className={styles.actions}>
              <Button variant="link" onClick={() => setMode('reschedule')}>
                Reagendar
              </Button>
              <Button variant="danger" onClick={() => setMode('cancel')}>
                Cancelar
              </Button>
            </div>
          )}
        </div>
      </div>

      {mode === 'reschedule' && (
        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <strong>Elige la nueva hora</strong>
            <Button variant="link" onClick={close}>
              Volver
            </Button>
          </div>
          {reschedule.error && (
            <p className={styles.error} role="alert">
              {reschedule.error.message}
            </p>
          )}
          {reschedule.isPending ? (
            <p className={styles.muted}>Reagendando…</p>
          ) : (
            <PlatformTimePicker
              centerId={centerId}
              serviceId={appointment.service_id}
              professionalId={appointment.professional.id}
              appointmentId={appointment.id}
              onChoose={(startsAt) => reschedule.mutate(startsAt)}
            />
          )}
        </div>
      )}

      {mode === 'cancel' && (
        <div className={styles.panel} role="alertdialog" aria-label="Cancelar cita">
          <p className={styles.confirm}>
            ¿Cancelar la cita de {patient.name} del {formatDateTime(appointment.starts_at).toLowerCase()}? La hora
            quedará libre para otros pacientes.
          </p>
          {cancel.error && (
            <p className={styles.error} role="alert">
              {cancel.error.message}
            </p>
          )}
          <div className={styles.actions}>
            <Button variant="danger" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
              {cancel.isPending ? 'Cancelando…' : 'Sí, cancelar'}
            </Button>
            <Button variant="link" onClick={close}>
              No, mantener
            </Button>
          </div>
        </div>
      )}
    </li>
  )
}
