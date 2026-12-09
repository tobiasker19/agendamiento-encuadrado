import type { ReactNode } from 'react'
import { Link } from 'react-router'
import styles from './BackLink.module.css'

type Props = { to: string; children: ReactNode; tone?: 'dark' | 'light' }

/**
 * "Volver" de las pantallas que viven dentro de otra y no tienen entrada propia en el menú
 * (agendar cita, agenda cerrada, el flujo de agendar del paciente) y del login, que no tiene encabezado.
 * `light` es para fondos azules.
 */
export default function BackLink({ to, children, tone = 'dark' }: Props) {
  return (
    <Link to={to} className={`${styles.back} ${styles[tone]}`}>
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
        <path d="M15 18l-6-6 6-6" />
      </svg>
      <span className={styles.text}>{children}</span>
    </Link>
  )
}
