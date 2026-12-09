import type { ReactNode } from 'react'
import type { Permission } from '../api/auth'
import ForbiddenPage from '../pages/errors/ForbiddenPage'
import { can, useMembership } from './permissions'

/** Muestra el contenido solo si el rol tiene el permiso. Si no, explica por qué no puede verlo. */
export default function RequirePermission({ permission, children }: { permission: Permission; children: ReactNode }) {
  const membership = useMembership()
  return can(membership, permission) ? children : <ForbiddenPage membership={membership} />
}
