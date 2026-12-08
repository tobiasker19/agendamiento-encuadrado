import { Link, Navigate, useParams } from 'react-router'
import type { Permission } from '../api/auth'
import { useSession } from '../auth/session'
import AppHeader from '../components/AppHeader'
import RoleBadge from '../components/RoleBadge'
import styles from './CenterHomePage.module.css'

const PERMISSION_LABELS: Record<Permission, string> = {
  view_center: 'Ver la información del centro',
  view_own_agenda: 'Ver tu agenda',
  view_center_agenda: 'Ver la agenda de todo el centro',
  manage_own_appointments: 'Agendar, reagendar y cancelar tus citas',
  manage_all_appointments: 'Agendar, reagendar y cancelar citas de cualquier profesional',
  edit_center: 'Editar los datos y el horario del centro',
  manage_services: 'Crear, editar y archivar servicios',
}

/** Inicio de un centro: muestra el rol de la persona ahí y lo que puede hacer. */
export default function CenterHomePage() {
  const { centerId } = useParams()
  const { data: session } = useSession()
  const memberships = session?.memberships ?? []
  const membership = memberships.find((m) => String(m.center.id) === centerId)

  // Si no pertenece a este centro, vuelve a elegir uno. (La pantalla "sin permiso" viene en el siguiente paso.)
  if (!membership) return <Navigate to="/panel" replace />

  return (
    <div className={styles.layout}>
      <AppHeader>
        <span className={styles.centerName}>{membership.center.name}</span>
        <RoleBadge role={membership.role} />
        {memberships.length > 1 && (
          <Link to="/panel" className={styles.switch}>
            Cambiar centro
          </Link>
        )}
      </AppHeader>
      <main className={styles.content}>
        <h1>Hola, {session?.user.name.split(' ')[0]}</h1>
        <p className={styles.lead}>Esto es lo que puedes hacer en {membership.center.name}:</p>
        <ul className={styles.permissions}>
          {membership.permissions.map((permission) => (
            <li key={permission}>{PERMISSION_LABELS[permission]}</li>
          ))}
        </ul>
      </main>
    </div>
  )
}
