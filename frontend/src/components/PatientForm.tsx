import type { FormEvent, ReactNode } from 'react'
import type { PatientDraft } from '../utils/patient'
import Button from './Button'
import PhoneField from './PhoneField'
import TextAreaField from './TextAreaField'
import TextField from './TextField'
import styles from './PatientForm.module.css'

type Props = {
  value: PatientDraft
  onChange: (value: PatientDraft) => void
  onSubmit: () => void
  isPending: boolean
  fieldErrors: Record<string, string>
  error: string
  /** Texto bajo el comentario (ej. quién lo puede leer). */
  commentNote?: string
  submitLabel?: string
  /** Contenido extra antes de confirmar (ej. aceptar los términos y condiciones). */
  children?: ReactNode
}

/** Datos del paciente y botón para confirmar. Lo usan el paciente al agendar y el profesional desde la plataforma. */
export default function PatientForm({
  value,
  onChange,
  onSubmit,
  isPending,
  fieldErrors,
  error,
  commentNote,
  submitLabel = 'Confirmar hora',
  children,
}: Props) {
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
      {commentNote && <p className={styles.note}>{commentNote}</p>}
      {children}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {/* Se desactiva mientras se envía, así un doble clic no intenta agendar dos veces. */}
      <Button type="submit" disabled={isPending}>
        {isPending ? 'Agendando…' : submitLabel}
      </Button>
    </form>
  )
}
