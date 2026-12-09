import { useId, type TextareaHTMLAttributes } from 'react'
import styles from './TextAreaField.module.css'

type Props = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string
  error?: string
  /** Si se indica junto a maxLength, muestra cuántos caracteres quedan. */
  value?: string
}

/** Texto largo con etiqueta, error y contador de caracteres. Se ve igual que TextField. */
export default function TextAreaField({ label, error, value = '', maxLength, ...props }: Props) {
  const id = useId()
  const errorId = `${id}-error`

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <textarea
        id={id}
        className={styles.input}
        value={value}
        maxLength={maxLength}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...props}
      />
      <div className={styles.footer}>
        {error ? (
          <p id={errorId} className={styles.error}>
            {error}
          </p>
        ) : (
          <span />
        )}
        {maxLength && (
          <span className={styles.counter}>
            {value.length}/{maxLength}
          </span>
        )}
      </div>
    </div>
  )
}
