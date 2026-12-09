import type { ReactNode } from 'react'
import Logo from './Logo'
import styles from './PublicHeader.module.css'

/** Barra superior de las páginas públicas (perfil del centro y agendar). */
export default function PublicHeader({ children }: { children?: ReactNode }) {
  return (
    <header className={styles.topbar}>
      <Logo />
      {children}
    </header>
  )
}
