import { useQuery } from '@tanstack/react-query'
import { getDemoAccounts } from '../../api/auth'
import Avatar from '../../components/Avatar'
import RoleBadge from '../../components/RoleBadge'
import styles from './DemoAccounts.module.css'

type Props = {
  /** Correo escrito en el formulario: marca la cuenta elegida. */
  selected: string
  onPick: (email: string, password: string) => void
}

/**
 * Cuentas de prueba por centro. Elegir una completa el formulario, para evaluar cada rol sin copiar correos.
 * Una misma persona puede aparecer en ambos centros con roles distintos. Si no cargan, el login sigue funcionando.
 */
export default function DemoAccounts({ selected, onPick }: Props) {
  const { data } = useQuery({ queryKey: ['demo-accounts'], queryFn: getDemoAccounts, staleTime: Infinity })
  if (!data) return null

  return (
    <section className={styles.card} aria-labelledby="demo-accounts-title">
      <header>
        <h2 id="demo-accounts-title" className={styles.title}>
          Cuentas de prueba
        </h2>
        <p className={styles.hint}>
          Elige una para completar el formulario. Todas usan la contraseña <code>{data.password}</code>.
        </p>
      </header>

      {data.centers.map((center) => (
        <div key={center.name} className={styles.center}>
          <h3 className={styles.centerName}>
            <Avatar name={center.name} src={center.image_url} size={24} shape="rounded" framing="full" />
            {center.name}
          </h3>
          <ul className={styles.accounts}>
            {center.accounts.map((account) => (
              <li key={account.email}>
                <button
                  type="button"
                  className={styles.account}
                  aria-pressed={account.email === selected}
                  onClick={() => onPick(account.email, data.password)}
                >
                  <Avatar name={account.name} src={account.avatar_url} size={34} />
                  <span className={styles.who}>
                    <span className={styles.name}>{account.name}</span>
                    <span className={styles.email}>{account.email}</span>
                  </span>
                  <RoleBadge role={account.role} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}
