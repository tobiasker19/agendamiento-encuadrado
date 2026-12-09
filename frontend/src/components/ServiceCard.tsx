import { Link } from 'react-router'
import type { Service } from '../api/settings'
import { formatPrice } from '../utils/format'
import styles from './ServiceCard.module.css'

type Props = { service: Service; detail: string; bookTo: string }

/** Tarjeta de un servicio en un perfil público, con su precio y el enlace para agendarlo. */
export default function ServiceCard({ service, detail, bookTo }: Props) {
  return (
    <li className={styles.card}>
      <div className={styles.title}>
        <span>{service.name}</span>
        <span className={styles.price}>{formatPrice(service.price_clp)}</span>
      </div>
      <div className={styles.detail}>{detail}</div>
      <Link to={bookTo} className={styles.book}>
        Agendar
      </Link>
    </li>
  )
}
