import { useNavigate } from 'react-router'
import { logout } from '../api/auth'
import Button from '../components/Button'
import Logo from '../components/Logo'
import { useSession, useSetSession } from '../auth/session'
import styles from './PanelPage.module.css'

/** Panel temporal: confirma la sesión y permite cerrarla. La selección de centro y los roles vienen después. */
export default function PanelPage() {
  const { data: session } = useSession()
  const setSession = useSetSession()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    setSession(null)
    navigate('/login', { replace: true })
  }

  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <Logo />
        <div className={styles.user}>
          <span>{session?.user.name}</span>
          <Button variant="secondary" onClick={handleLogout}>
            Cerrar sesión
          </Button>
        </div>
      </header>
      <main className={styles.content}>
        <h1>Hola, {session?.user.name.split(' ')[0]}</h1>
      </main>
    </div>
  )
}
