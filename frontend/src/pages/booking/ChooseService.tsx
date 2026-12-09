import type { Service } from '../../api/settings'
import { formatDuration, formatPrice, groupByCategory } from '../../utils/format'
import Option from './Option'
import styles from './BookingPage.module.css'

/** Paso: elegir el servicio. Si ya se eligió profesional, solo aparecen los que ofrece. */
export default function ChooseService({ services, onChoose }: { services: Service[]; onChoose: (id: number) => void }) {
  if (services.length === 0) return <p className={styles.muted}>No hay servicios disponibles para agendar.</p>

  return groupByCategory(services).map(([category, items]) => (
    <div key={category} className={styles.group}>
      <h3 className={styles.category}>{category}</h3>
      <ul className={styles.options}>
        {items.map((service) => (
          <Option
            key={service.id}
            title={service.name}
            aside={formatPrice(service.price_clp)}
            detail={formatDuration(service.duration_minutes)}
            onClick={() => onChoose(service.id)}
          />
        ))}
      </ul>
    </div>
  ))
}
