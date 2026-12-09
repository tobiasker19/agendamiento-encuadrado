import { STEP_LABELS, type Step } from './useBookingFlow'
import styles from './Steps.module.css'

/** Indicador de pasos con el rombo de la marca: lleno si está listo, con borde si es el actual. */
export default function Steps({ order, current }: { order: Step[]; current: Step }) {
  const currentIndex = order.indexOf(current)

  return (
    <ol className={styles.steps}>
      {order.map((step, index) => {
        const state = index < currentIndex ? 'done' : index === currentIndex ? 'current' : 'pending'
        return (
          <li key={step} className={`${styles.step} ${styles[state]}`} aria-current={state === 'current' ? 'step' : undefined}>
            <span className={styles.mark} aria-hidden="true" />
            {STEP_LABELS[step]}
          </li>
        )
      })}
    </ol>
  )
}
