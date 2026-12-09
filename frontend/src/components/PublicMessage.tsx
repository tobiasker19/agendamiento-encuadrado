import type { ReactNode } from 'react'
import { Link } from 'react-router'
import PublicHeader from './PublicHeader'
import styles from './PublicMessage.module.css'

/** Página pública con solo un mensaje: cargando, error o "no existe". */
export default function PublicMessage({ children }: { children: ReactNode }) {
  return (
    <div className={styles.page}>
      <PublicHeader />
      <main className={styles.message}>
        {children}
        <Link to="/">Ir al inicio</Link>
      </main>
    </div>
  )
}
