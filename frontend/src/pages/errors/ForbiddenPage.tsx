import { Link } from 'react-router'
import type { Membership } from '../../api/auth'
import RoleBadge from '../../components/RoleBadge'
import styles from './ForbiddenPage.module.css'

/**
 * "Sin permiso". Se muestra en la misma URL en vez de redirigir, para que la persona entienda qué pasó.
 * - Con `membership`: pertenece al centro, pero su rol no permite esta sección.
 * - Sin `membership`: no pertenece al centro. No se dice si el centro existe, igual que el backend.
 */
export default function ForbiddenPage({ membership }: { membership?: Membership }) {
  if (membership) {
    return (
      <section className={styles.box}>
        <h1>No tienes permiso para ver esta sección</h1>
        <p className={styles.role}>
          Tu rol en {membership.center.name} es <RoleBadge role={membership.role} />
        </p>
        <p>Si crees que deberías tener acceso, pídeselo a un administrador del centro.</p>
        <Link to={`/panel/${membership.center.id}`}>Volver al inicio del centro</Link>
      </section>
    )
  }

  return (
    <section className={styles.box}>
      <h1>No tienes acceso a este centro</h1>
      <p>Puede que no pertenezcas a él o que la dirección no sea correcta.</p>
      <Link to="/panel">Ir a mis centros</Link>
    </section>
  )
}
