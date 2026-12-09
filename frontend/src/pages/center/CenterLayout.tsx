import { NavLink, Outlet, useParams } from 'react-router'
import { useSession } from '../../auth/session'
import { can } from '../../auth/permissions'
import AppHeader from '../../components/AppHeader'
import RoleBadge from '../../components/RoleBadge'
import ForbiddenPage from '../errors/ForbiddenPage'
import CenterSwitcher from './CenterSwitcher'
import styles from './CenterLayout.module.css'

/**
 * Marco de todas las pantallas de un centro: cabecera con el centro y el rol, y el menú.
 * El menú solo muestra lo que el rol puede hacer. Si alguien escribe la URL a mano,
 * RequirePermission muestra "sin permiso" y, de todas formas, el backend responde 403.
 */
export default function CenterLayout() {
  const { centerId } = useParams()
  const { data: session } = useSession()
  const memberships = session?.memberships ?? []
  const membership = memberships.find((m) => String(m.center.id) === centerId)

  if (!membership) {
    return (
      <div className={styles.layout}>
        <AppHeader />
        <main className={styles.content}>
          <ForbiddenPage />
        </main>
      </div>
    )
  }

  const base = `/panel/${membership.center.id}`
  const canSeeAgenda = can(membership, 'view_own_agenda') || can(membership, 'view_center_agenda')

  return (
    <div className={styles.layout}>
      <AppHeader>
        <span className={styles.centerName}>{membership.center.name}</span>
        <RoleBadge role={membership.role} />
        {memberships.length > 1 && <CenterSwitcher current={membership} memberships={memberships} />}
      </AppHeader>
      <nav className={styles.nav} aria-label="Secciones del centro">
        <NavLink to={base} end className={navClass}>
          Inicio
        </NavLink>
        {canSeeAgenda && (
          <NavLink to={`${base}/agenda`} className={navClass}>
            Agenda
          </NavLink>
        )}
        {can(membership, 'edit_center') && (
          <NavLink to={`${base}/configuracion`} className={navClass}>
            Configuración
          </NavLink>
        )}
        {can(membership, 'view_own_agenda') && (
          <NavLink to={`${base}/perfil`} className={navClass}>
            Mi perfil
          </NavLink>
        )}
      </nav>
      <main className={styles.content}>
        <Outlet context={membership} />
      </main>
    </div>
  )
}

function navClass({ isActive }: { isActive: boolean }) {
  return isActive ? `${styles.link} ${styles.active}` : styles.link
}
