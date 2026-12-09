import { useRef, useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { login } from '../../api/auth'
import { ApiError } from '../../api/client'
import { useSession, useSetSession } from '../../auth/session'
import Button from '../../components/Button'
import Checkbox from '../../components/Checkbox'
import Logo from '../../components/Logo'
import PasswordField from '../../components/PasswordField'
import TextField from '../../components/TextField'
import DemoAccounts from './DemoAccounts'
import styles from './LoginPage.module.css'

export default function LoginPage() {
  const { data: session, isPending } = useSession()
  const setSession = useSetSession()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const submitRef = useRef<HTMLButtonElement>(null)

  // Con sesión iniciada no tiene sentido ver el login. Siempre se entra a los centros de la persona.
  if (!isPending && session) return <Navigate to="/panel" replace />

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFieldErrors({})
    setFormError('')
    setSubmitting(true)
    try {
      setSession(await login(email, password, remember))
      navigate('/panel', { replace: true })
    } catch (error) {
      if (error instanceof ApiError && error.code === 'validation_error') {
        setFieldErrors(error.fields)
      } else {
        // El correo se mantiene para que solo haya que corregir la contraseña.
        setFormError(error instanceof ApiError ? error.message : 'No se pudo conectar. Intenta de nuevo.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  /** Completa el formulario con una cuenta de prueba y deja el foco en "Ingresar". */
  function pickAccount(accountEmail: string, accountPassword: string) {
    setEmail(accountEmail)
    setPassword(accountPassword)
    setFieldErrors({})
    setFormError('')
    submitRef.current?.focus()
  }

  return (
    <div className={styles.page}>
      {/* Panel de marca con las cuentas de prueba: cada rol ve y hace algo distinto. */}
      <aside className={styles.brandPanel}>
        <Logo tone="light" />
        <div className={styles.pitch}>
          <h2 className={styles.pitchTitle}>Tu centro, todo en un solo lugar</h2>
          <p className={styles.pitchText}>Cada integrante ve y hace exactamente lo que su rol permite.</p>
        </div>
        <DemoAccounts selected={email} onPick={pickAccount} />
      </aside>

      <main className={styles.formSide}>
        <div className={styles.frame}>
          <div className={styles.mobileLogo}>
            <Logo />
          </div>
          <div>
            <h1 className={styles.title}>Ingresa a tu centro</h1>
            <p className={styles.subtitle}>Gestiona la agenda y la configuración de tu centro.</p>
          </div>

          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <TextField
              label="Correo"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              error={fieldErrors.email}
              autoFocus
            />
            <PasswordField
              label="Contraseña"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              error={fieldErrors.password}
            />
            <Checkbox checked={remember} onChange={(event) => setRemember(event.target.checked)}>
              Recordarme por 30 días
            </Checkbox>
            {formError && (
              <p className={styles.formError} role="alert">
                {formError}
              </p>
            )}
            <Button ref={submitRef} type="submit" disabled={submitting}>
              {submitting ? 'Ingresando…' : 'Ingresar'}
            </Button>
          </form>
        </div>
      </main>
    </div>
  )
}
