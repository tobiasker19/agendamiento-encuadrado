import { useOutletContext } from 'react-router'
import type { Membership, Permission } from '../api/auth'

/**
 * Si el rol de la persona en este centro tiene el permiso.
 * Solo decide qué mostrar: el backend vuelve a revisar el permiso en cada petición.
 */
export function can(membership: Membership, permission: Permission): boolean {
  return membership.permissions.includes(permission)
}

/** El centro actual y el rol de la persona en él. Lo entrega CenterLayout a todas las pantallas del centro. */
export function useMembership(): Membership {
  return useOutletContext<Membership>()
}
