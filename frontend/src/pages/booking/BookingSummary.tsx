import type { PublicCenter } from '../../api/public'
import type { Service } from '../../api/settings'
import Button from '../../components/Button'
import { formatDateTime, formatDuration, formatPrice } from '../../utils/format'
import { STEP_LABELS, type Step } from './useBookingFlow'
import styles from './BookingSummary.module.css'

type Props = {
  service: Service | null
  professional: PublicCenter['professionals'][number] | null
  startsAt: string | null
  onChange: (step: Step) => void
}

/** Resumen de lo elegido, con la opción de cambiar cada parte. La hora queda "encuadrada". */
export default function BookingSummary({ service, professional, startsAt, onChange }: Props) {
  const rows: { step: Step; value: string; detail?: string }[] = []
  if (service) {
    rows.push({ step: 'service', value: service.name, detail: `${formatDuration(service.duration_minutes)} · ${formatPrice(service.price_clp)}` })
  }
  if (professional) rows.push({ step: 'professional', value: professional.name, detail: professional.specialty })
  if (startsAt) rows.push({ step: 'time', value: formatDateTime(startsAt) })

  if (rows.length === 0) return null

  return (
    <aside className={`${styles.summary} ${startsAt ? styles.framed : ''}`} aria-label="Tu reserva">
      <h2 className={styles.title}>Tu reserva</h2>
      <dl className={styles.rows}>
        {rows.map(({ step, value, detail }) => (
          <div key={step} className={styles.row}>
            <dt>{STEP_LABELS[step]}</dt>
            <dd>
              <span className={styles.value}>{value}</span>
              {detail && <span className={styles.detail}>{detail}</span>}
            </dd>
            <Button variant="link" className={styles.change} onClick={() => onChange(step)} aria-label={`Cambiar ${STEP_LABELS[step].toLowerCase()}`}>
              Cambiar
            </Button>
          </div>
        ))}
      </dl>
    </aside>
  )
}
