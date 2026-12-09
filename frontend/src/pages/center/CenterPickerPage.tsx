import { Link, Navigate } from 'react-router'
import type { Role } from '../../api/auth'
import { useSession } from '../../auth/session'
import AppHeader from '../../components/AppHeader'
import Avatar from '../../components/Avatar'
import RoleBadge from '../../components/RoleBadge'
import styles from './CenterPickerPage.module.css'

/** Qué puede hacer la persona en ese centro, en una línea, para elegir sabiendo con qué rol entra. */
const ROLE_SUMMARY: Record<Role, string> = {
  admin: 'Configuras el centro y ves toda su agenda.',
  professional: 'Ves y gestionas tus propias citas.',
  receptionist: 'Ves la agenda del centro, sin editar.',
}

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
      <section className={styles.band}>
        <h1 className={styles.title}>Hola, {session?.user.name.split(' ')[0]}</h1>
        <p className={styles.lead}>
          {memberships.length === 0
            ? 'Todavía no perteneces a ningún centro.'
            : `Trabajas en ${memberships.length} centros. Elige con cuál quieres partir.`}
        </p>
      </section>

      <main className={styles.content}>
        {memberships.length === 0 ? (
          <p className={styles.empty}>Cuando un administrador te agregue a un centro, aparecerá aquí.</p>
        ) : (
          <ul className={styles.list}>
            {memberships.map(({ center, role }) => (
              <li key={center.id}>
                <Link to={`/panel/${center.id}`} className={styles.card}>
                  <Avatar name={center.name} src={center.image_url} size={120} shape="rounded" framing="full" />
                  <span className={styles.name}>{center.name}</span>
                  <RoleBadge role={role} />
                  <span className={styles.summary}>{ROLE_SUMMARY[role]}</span>
                  <span className={styles.enter}>
                    Entrar <span aria-hidden="true">→</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  )
}
