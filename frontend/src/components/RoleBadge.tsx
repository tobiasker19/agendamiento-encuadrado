import type { Role } from '../api/auth'
import styles from './RoleBadge.module.css'

const LABELS: Record<Role, string> = {
  admin: 'Administrador',
  professional: 'Profesional',
  receptionist: 'Recepcionista',
}

/**
 * Etiqueta con el rol del usuario. El rombo de la marca indica cuánto puede hacer:
 * lleno (todo), a medias (lo suyo) o vacío (solo lectura). Ver docs/3-decisiones.md.
 */
export default function RoleBadge({ role }: { role: Role }) {
  return (
    <span className={`${styles.badge} ${styles[role]}`}>
      <span className={styles.mark} aria-hidden="true" />
      {LABELS[role]}
      {role === 'receptionist' && <span className={styles.note}>Solo lectura</span>}
    </span>
  )
}
