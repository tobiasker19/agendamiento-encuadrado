import type { Permission } from '../../api/auth'
import { useMembership } from '../../auth/permissions'
import { useSession } from '../../auth/session'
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

/** Inicio de un centro: lo que la persona puede hacer en él según su rol. */
export default function CenterHomePage() {
  const membership = useMembership()
  const { data: session } = useSession()

  return (
    <>
      <h1>Hola, {session?.user.name.split(' ')[0]}</h1>
      <p className={styles.lead}>Esto es lo que puedes hacer en {membership.center.name}:</p>
      <ul className={styles.permissions}>
        {membership.permissions.map((permission) => (
          <li key={permission}>{PERMISSION_LABELS[permission]}</li>
        ))}
      </ul>
    </>
  )
}
