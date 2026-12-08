import type { Role } from '../api/auth'
import styles from './RoleBadge.module.css'

const LABELS: Record<Role, string> = {
  admin: 'Administrador',
  professional: 'Profesional',
  receptionist: 'Recepcionista · Solo lectura',
}

/** Etiqueta con el rol del usuario. El color indica el nivel de permisos (ver docs/3-decisiones.md). */
export default function RoleBadge({ role }: { role: Role }) {
  return <span className={`${styles.badge} ${styles[role]}`}>{LABELS[role]}</span>
}
