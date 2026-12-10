import { Link } from 'react-router'
import type { Service } from '../api/settings'
import { formatDuration, formatPrice } from '../utils/format'
import styles from './ServiceCard.module.css'

type Props = { service: Service; detail?: string; bookTo: string }

/** Tarjeta de un servicio en un perfil público: nombre, precio, duración y el botón para agendarlo. */
export default function ServiceCard({ service, detail, bookTo }: Props) {
  return (
    <li className={styles.card}>
      <div className={styles.top}>
        <span className={styles.name}>{service.name}</span>
        <span className={styles.price}>{formatPrice(service.price_clp)}</span>
      </div>
      <span className={styles.duration}>
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
        {formatDuration(service.duration_minutes)}
      </span>
      {detail && <span className={styles.detail}>{detail}</span>}
      <Link to={bookTo} className={styles.book}>
        Agendar <span aria-hidden="true">→</span>
      </Link>
    </li>
  )
}
