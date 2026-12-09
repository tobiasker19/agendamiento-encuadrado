import type { FormEvent } from 'react'
import Button from '../../components/Button'
import PhoneField from '../../components/PhoneField'
import TextAreaField from '../../components/TextAreaField'
import TextField from '../../components/TextField'
import type { PatientDraft } from './useBookingFlow'
import styles from './BookingPage.module.css'

type Props = {
  value: PatientDraft
  onChange: (value: PatientDraft) => void
  onSubmit: () => void
  isPending: boolean
  fieldErrors: Record<string, string>
  error: string
}

/** Paso: datos del paciente y confirmar. */
export default function PatientForm({ value, onChange, onSubmit, isPending, fieldErrors, error }: Props) {
  const set = (field: keyof PatientDraft) => (text: string) => onChange({ ...value, [field]: text })

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    onSubmit()
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <TextField
        label="Nombre y apellido"
        autoComplete="name"
        maxLength={120}
        value={value.name}
        onChange={(e) => set('name')(e.target.value)}
        error={fieldErrors.name}
      />
      <TextField
        label="Correo"
        type="email"
        autoComplete="email"
        maxLength={254}
        value={value.email}
        onChange={(e) => set('email')(e.target.value)}
        error={fieldErrors.email}
      />
      <PhoneField
        country={value.country}
        number={value.phone}
        onCountryChange={set('country')}
        onNumberChange={set('phone')}
        error={fieldErrors.phone}
      />
      <TextAreaField
        label="Comentario (opcional)"
        placeholder="Por ejemplo: es mi primera consulta."
        maxLength={300}
        value={value.comment}
        onChange={(e) => set('comment')(e.target.value)}
        error={fieldErrors.comment}
      />
      <p className={styles.muted}>El comentario solo lo ve tu profesional y la administración del centro.</p>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {/* Se desactiva mientras se envía, así un doble clic no intenta agendar dos veces. */}
      <Button type="submit" disabled={isPending}>
        {isPending ? 'Agendando…' : 'Confirmar hora'}
      </Button>
    </form>
  )
}
