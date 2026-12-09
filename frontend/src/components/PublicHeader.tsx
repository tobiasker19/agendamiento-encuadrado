import type { ReactNode } from 'react'
import { Link } from 'react-router'
import Logo from './Logo'
import styles from './PublicHeader.module.css'

/** Barra superior de las páginas públicas. El logo vuelve a la portada. */
export default function PublicHeader({ children }: { children?: ReactNode }) {
  return (
    <header className={styles.topbar}>
      <Link to="/" className={styles.home} aria-label="Ir a la portada">
        <Logo />
      </Link>
      {children}
    </header>
  )
}
