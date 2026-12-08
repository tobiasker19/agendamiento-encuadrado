import { can, useMembership } from '../auth/permissions'
import UnderConstruction from '../components/UnderConstruction'

/** Agenda: el profesional ve la suya; administrador y recepcionista, la de todo el centro. Se construye en la iteración 3. */
export default function AgendaPage() {
  const membership = useMembership()
  const description = can(membership, 'view_center_agenda')
    ? 'Aquí verás las citas de todos los profesionales del centro.'
    : 'Aquí verás tus citas en este centro.'

  return <UnderConstruction title="Agenda" description={description} />
}
