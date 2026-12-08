import styles from './Logo.module.css'

/** Marca: el rombo coral (motivo del logo de Encuadrado) junto al nombre del producto. */
export default function Logo({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  return (
    <span className={`${styles.logo} ${styles[tone]}`}>
      <span className={styles.mark} aria-hidden="true" />
      Agendamiento
    </span>
  )
}
