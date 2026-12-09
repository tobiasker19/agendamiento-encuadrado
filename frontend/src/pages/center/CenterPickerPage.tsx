import { Link, Navigate } from 'react-router'
import { useSession } from '../../auth/session'
import AppHeader from '../../components/AppHeader'
import Avatar from '../../components/Avatar'
import RoleBadge from '../../components/RoleBadge'
import styles from './CenterPickerPage.module.css'

/**
 * Elegir centro. Con un solo centro entra directo; sin centros muestra un mensaje en vez de una pantalla vacía.
 * Los centros vienen de la sesión, ordenados por nombre desde el backend.
 */
export default function CenterPickerPage() {
  const { data: session } = useSession()
  const memberships = session?.memberships ?? []

  if (memberships.length === 1) {
    return <Navigate to={`/panel/${memberships[0].center.id}`} replace />
  }

  return (
    <div className={styles.layout}>
      <AppHeader />
      <main className={styles.content}>
        {memberships.length === 0 ? (
          <section className={styles.empty}>
            <h1>No perteneces a ningún centro todavía</h1>
            <p>Cuando un administrador te agregue a un centro, aparecerá aquí.</p>
          </section>
        ) : (
          <>
            <h1>Elige un centro</h1>
            <p className={styles.lead}>Tienes un rol distinto en cada uno.</p>
            <ul className={styles.list}>
              {memberships.map(({ center, role }) => (
                <li key={center.id}>
                  <Link to={`/panel/${center.id}`} className={styles.card}>
                    <Avatar name={center.name} src={center.image_url} size={64} shape="rounded" framing="full" />
                    <span className={styles.centerName}>{center.name}</span>
                    <RoleBadge role={role} />
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
    </div>
  )
}
