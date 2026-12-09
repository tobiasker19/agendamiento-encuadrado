import { Link, type LinkProps } from 'react-router'
import type { Variant } from './Button'
import styles from './Button.module.css'

/** Enlace con aspecto de botón (ej. "Agendar hora"). Usa los mismos estilos que Button. */
export default function ButtonLink({ variant = 'primary', className, ...props }: LinkProps & { variant?: Variant }) {
  return <Link className={`${styles.button} ${styles[variant]} ${className ?? ''}`} {...props} />
}
