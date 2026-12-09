import { useId } from 'react'
import TermsText from '../../components/TermsText'
import styles from './TermsAcceptance.module.css'

type Props = { content: string; accepted: boolean; onChange: (accepted: boolean) => void; error?: string }

/** Casilla para aceptar los términos y condiciones del centro, con el texto a la vista para leerlo antes. */
export default function TermsAcceptance({ content, accepted, onChange, error }: Props) {
  const errorId = useId()

  return (
    <div className={styles.terms}>
      <details className={styles.details}>
        <summary>Leer términos y condiciones del centro</summary>
        <TermsText content={content} />
      </details>
      {/* Nunca viene marcada: aceptar tiene que ser una decisión del paciente. */}
      <label className={styles.check}>
        <input
          type="checkbox"
          checked={accepted}
          onChange={(e) => onChange(e.target.checked)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
        />
        <span>He leído y acepto los términos y condiciones.</span>
      </label>
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  )
}
