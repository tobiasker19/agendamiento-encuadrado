import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import { login, type Role } from '../api/auth'
import { ApiError } from '../api/client'
import Button from '../components/Button'
import Logo from '../components/Logo'
import RoleBadge from '../components/RoleBadge'
import TextField from '../components/TextField'
import { safeNextPath, useSession, useSetSession } from '../auth/session'
import styles from './LoginPage.module.css'

const ROLES: { role: Role; description: string }[] = [
  { role: 'admin', description: 'Configura el centro y gestiona toda la agenda.' },
  { role: 'professional', description: 'Gestiona sus propias citas.' },
  { role: 'receptionist', description: 'Ve la agenda del centro, sin editar.' },
]

export default function LoginPage() {
  const { data: session, isPending } = useSession()
  const setSession = useSetSession()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const next = safeNextPath(searchParams.get('next'))

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Con sesión iniciada no tiene sentido ver el login.
  if (!isPending && session) return <Navigate to={next} replace />

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFieldErrors({})
    setFormError('')
    setSubmitting(true)
    try {
      setSession(await login(email, password))
      navigate(next, { replace: true })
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

  return (
    <div className={styles.page}>
      {/* Panel de marca: explica, antes de entrar, que lo que cada uno ve depende de su rol. */}
      <aside className={styles.brandPanel}>
        <Logo tone="light" />
        <div className={styles.pitch}>
          <h2 className={styles.pitchTitle}>Tu centro, todo en un solo lugar</h2>
          <p className={styles.pitchText}>Cada integrante ve y hace exactamente lo que su rol permite.</p>
        </div>
        <ul className={styles.roles}>
          {ROLES.map(({ role, description }) => (
            <li key={role} className={styles.roleItem}>
              <RoleBadge role={role} />
              <span>{description}</span>
            </li>
          ))}
        </ul>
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
            <TextField
              label="Contraseña"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              error={fieldErrors.password}
            />
            {formError && (
              <p className={styles.formError} role="alert">
                {formError}
              </p>
            )}
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Ingresando…' : 'Ingresar'}
            </Button>
          </form>
        </div>
      </main>
    </div>
  )
}
