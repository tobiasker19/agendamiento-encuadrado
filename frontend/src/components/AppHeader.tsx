import type { ReactNode } from 'react'
import { useLogout, useSession } from '../auth/session'
import Avatar from './Avatar'
import Button from './Button'
import Logo from './Logo'
import styles from './AppHeader.module.css'

/** Cabecera de las pantallas internas. `children` muestra el centro actual al lado del logo. */
export default function AppHeader({ children }: { children?: ReactNode }) {
  const { data: session } = useSession()
  const logout = useLogout()

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <Logo />
        {children && <div className={styles.context}>{children}</div>}
      </div>
      <div className={styles.user}>
        {session && <Avatar name={session.user.name} src={session.user.avatar_url} size={36} />}
        <span className={styles.name}>{session?.user.name}</span>
        <Button variant="secondary" onClick={logout}>
          Cerrar sesión
        </Button>
      </div>
    </header>
  )
}
