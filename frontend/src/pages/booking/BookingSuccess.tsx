import type { Booking } from '../../api/public'
import ButtonLink from '../../components/ButtonLink'
import { formatDateTime, formatDuration, formatPrice } from '../../utils/format'
import styles from './BookingSuccess.module.css'

/** Confirmación final, con el rombo de la marca como sello. */
export default function BookingSuccess({ booking, slug }: { booking: Booking; slug: string }) {
  return (
    <section className={styles.success} aria-live="polite">
      <span className={styles.seal} aria-hidden="true" />
      <h1>Tu hora está agendada</h1>
      <p className={styles.lead}>Te esperamos en {booking.center}.</p>
      <dl className={styles.details}>
        <dt>Servicio</dt>
        <dd>{booking.service}</dd>
        <dt>Profesional</dt>
        <dd>{booking.professional}</dd>
        <dt>Fecha y hora</dt>
        <dd>{formatDateTime(booking.starts_at)}</dd>
        <dt>Duración</dt>
        <dd>{formatDuration(booking.duration_minutes)}</dd>
        <dt>Precio</dt>
        <dd>{formatPrice(booking.price_clp)}</dd>
      </dl>
      <ButtonLink to={`/centro/${slug}`} variant="secondary">
        Volver al centro
      </ButtonLink>
    </section>
  )
}
