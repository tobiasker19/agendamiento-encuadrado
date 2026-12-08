import styles from './Logo.module.css'

/** Marca: el rombo coral (motivo del logo de Encuadrado) junto al nombre del producto. */
export default function Logo() {
  return (
    <span className={styles.logo}>
      <span className={styles.mark} aria-hidden="true" />
      Agendamiento
    </span>
  )
}
