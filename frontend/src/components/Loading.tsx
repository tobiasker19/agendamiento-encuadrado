import { useEffect, useState } from 'react'
import styles from './Loading.module.css'

/** Cuánto esperar antes de explicar la demora. */
const SLOW_AFTER_MS = 3000

/**
 * "Cargando…". Si tarda, explica por qué: en el plan gratis de Render el servidor se duerme después de
 * 15 minutos sin uso y tarda hasta un minuto en despertar. Así la espera no parece un error.
 */
export default function Loading({ label = 'Cargando…' }: { label?: string }) {
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS)
    return () => clearTimeout(timer)
  }, [])

  return (
    <span className={styles.loading} role="status">
      {label}
      {slow && <span className={styles.hint}>El servidor estaba inactivo y está despertando. Puede tardar hasta un minuto.</span>}
    </span>
  )
}
