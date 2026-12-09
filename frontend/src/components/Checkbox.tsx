import type { InputHTMLAttributes, ReactNode } from 'react'
import styles from './Checkbox.module.css'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { children: ReactNode }

/** Casilla con su texto. Todo el texto es clickeable porque está dentro del label. */
export default function Checkbox({ children, ...props }: Props) {
  return (
    <label className={styles.check}>
      <input type="checkbox" {...props} />
      <span>{children}</span>
    </label>
  )
}
