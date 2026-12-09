import type { ButtonHTMLAttributes } from 'react'
import styles from './Button.module.css'

/**
 * - primary: la acción principal (Guardar, Ingresar).
 * - secondary: acción alternativa con borde (Cerrar sesión).
 * - link: acción menor, solo texto (Editar, + Agregar tramo).
 * - danger: acción destructiva, solo texto (Eliminar).
 * - icon: botón de un símbolo, como la × para quitar algo de una lista.
 */
export type Variant = 'primary' | 'secondary' | 'link' | 'danger' | 'icon'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }

/** Botón común. Por defecto es type="button", para que no envíe un formulario por accidente. */
export default function Button({ variant = 'primary', type = 'button', className, ...props }: Props) {
  return <button type={type} className={`${styles.button} ${styles[variant]} ${className ?? ''}`} {...props} />
}
