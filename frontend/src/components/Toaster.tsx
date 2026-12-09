import { useEffect, useRef, useSyncExternalStore } from 'react'
import { confetti, ENTER, fallingSheet, prefersReducedMotion } from '../utils/effects'
import { formatDayShort } from '../utils/format'
import { dismiss, getToasts, subscribe, type Toast } from '../utils/toast'
import styles from './Toaster.module.css'

/** Cuánto se ven antes de irse solas. Los errores, un poco más, para alcanzar a leerlos. */
const DURATION = { success: 4500, cancel: 4500, error: 7000 }

const ICONS = { success: 'M7 13l4 4 8-9', cancel: 'M8 8l8 8M16 8l-8 8', error: 'M12 7v6M12 17v.5' }

/** Muestra las notificaciones arriba a la derecha. Va una sola vez en la aplicación. */
export default function Toaster() {
  const toasts = useSyncExternalStore(subscribe, getToasts)
  return (
    <div className={styles.toaster}>
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </div>
  )
}

function ToastItem({ toast }: { toast: Toast }) {
  const ref = useRef<HTMLDivElement>(null)
  const iconRef = useRef<HTMLSpanElement>(null)
  // En desarrollo React ejecuta los efectos dos veces: los efectos visuales se lanzan solo la primera.
  const played = useRef(false)

  useEffect(() => {
    const element = ref.current
    const icon = iconRef.current
    if (!element || !icon) return
    const timer = setTimeout(() => dismiss(toast.id), DURATION[toast.kind])
    if (played.current) return () => clearTimeout(timer)
    played.current = true
    if (!prefersReducedMotion()) {
      element.animate(ENTER[toast.kind], { duration: toast.kind === 'error' ? 750 : 600, easing: 'cubic-bezier(.3,1.4,.5,1)' })
    }
    if (toast.kind === 'success') setTimeout(() => confetti(icon), 250)
    if (toast.kind === 'cancel' && toast.date) {
      const { weekday, date } = formatDayShort(toast.date)
      fallingSheet(icon, weekday, date.split(' ')[0])
    }
    return () => clearTimeout(timer)
  }, [toast])

  return (
    <div ref={ref} className={`${styles.toast} ${styles[toast.kind]}`} role={toast.kind === 'error' ? 'alert' : 'status'}>
      <span ref={iconRef} className={styles.icon} aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 24 24">
          <path d={ICONS[toast.kind]} />
        </svg>
      </span>
      <div>
        <strong>{toast.title}</strong>
        {toast.text && <p>{toast.text}</p>}
      </div>
      <button type="button" className={styles.close} aria-label="Cerrar notificación" onClick={() => dismiss(toast.id)}>
        ×
      </button>
    </div>
  )
}
