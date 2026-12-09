import { useId, type SelectHTMLAttributes } from 'react'
import styles from './SelectField.module.css'

type Props = SelectHTMLAttributes<HTMLSelectElement> & { label: string }

/** Lista desplegable con etiqueta. Se ve igual que TextField. */
export default function SelectField({ label, children, ...props }: Props) {
  const id = useId()
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <select id={id} className={styles.input} {...props}>
        {children}
      </select>
    </div>
  )
}
