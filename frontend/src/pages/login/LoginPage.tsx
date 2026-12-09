import { useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { login } from '../../api/auth'
import { ApiError } from '../../api/client'
import { useSession, useSetSession } from '../../auth/session'
import Button from '../../components/Button'
import Checkbox from '../../components/Checkbox'
import Logo from '../../components/Logo'
import PasswordField from '../../components/PasswordField'
import TextField from '../../components/TextField'
import BackLink from '../../components/BackLink'
import AgendaPreview from './AgendaPreview'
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
      <main className={styles.formSide}>
        <Link to="/" className={styles.logo} aria-label="Ir a la portada">
          <Logo />
        </Link>

        <div className={styles.frame}>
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

          <DemoAccounts selected={email} onPick={pickAccount} />
        </div>
      </main>

      {/* Panel de marca: una vista previa de la agenda y qué ve cada rol. */}
      <aside className={styles.brandPanel}>
        <div className={styles.back}>
          <BackLink to="/" tone="light">
            Volver al inicio
          </BackLink>
        </div>
        <div className={styles.showcase}>
          <AgendaPreview />
          <div className={styles.pitch}>
            <h2 className={styles.pitchTitle}>Cada integrante ve lo suyo</h2>
            <p className={styles.pitchText}>
              Quien administra configura el centro, cada profesional gestiona sus citas y recepción consulta la agenda
              completa.
            </p>
          </div>
        </div>
      </aside>
    </div>
  )
}
