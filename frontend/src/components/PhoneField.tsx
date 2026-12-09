import { useId } from 'react'
import styles from './PhoneField.module.css'

/** Países más comunes entre los pacientes. Chile primero, porque es el predeterminado. */
const COUNTRIES = [
  { code: '+56', name: 'Chile' },
  { code: '+54', name: 'Argentina' },
  { code: '+591', name: 'Bolivia' },
  { code: '+57', name: 'Colombia' },
  { code: '+593', name: 'Ecuador' },
  { code: '+34', name: 'España' },
  { code: '+1', name: 'Estados Unidos' },
  { code: '+52', name: 'México' },
  { code: '+51', name: 'Perú' },
  { code: '+58', name: 'Venezuela' },
]

type Props = {
  country: string
  number: string
  onCountryChange: (code: string) => void
  onNumberChange: (number: string) => void
  error?: string
}

/** Teléfono con selector de país. El backend lo valida y lo guarda como +56912345678. */
export default function PhoneField({ country, number, onCountryChange, onNumberChange, error }: Props) {
  const id = useId()
  const errorId = `${id}-error`

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        Teléfono
      </label>
      <div className={styles.row}>
        <select
          aria-label="País"
          className={styles.country}
          value={country}
          onChange={(event) => onCountryChange(event.target.value)}
        >
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name} ({c.code})
            </option>
          ))}
        </select>
        <input
          id={id}
          type="tel"
          autoComplete="tel-national"
          placeholder="9 1234 5678"
          className={styles.input}
          value={number}
          onChange={(event) => onNumberChange(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
        />
      </div>
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  )
}
