import { useQuery } from '@tanstack/react-query'
import { getDemoAccounts } from '../../api/auth'
import Avatar from '../../components/Avatar'
import styles from './DemoAccounts.module.css'

type Props = {
  /** Correo escrito en el formulario: marca la cuenta elegida. */
  selected: string
  onPick: (email: string, password: string) => void
}

/**
 * Una cuenta de ejemplo por rol y una con varios centros. Elegir una completa el formulario.
 * La lista completa de cuentas está en docs/5-plan.md. Si no cargan, el login sigue funcionando.
 */
export default function DemoAccounts({ selected, onPick }: Props) {
  const { data } = useQuery({ queryKey: ['demo-accounts'], queryFn: getDemoAccounts, staleTime: Infinity })
  if (!data) return null

  return (
    <section className={styles.demo} aria-labelledby="demo-title">
      <p id="demo-title" className={styles.divider}>
        <span>o prueba con una cuenta de ejemplo</span>
      </p>
      <ul className={styles.accounts}>
        {data.accounts.map((account) => (
          <li key={account.email}>
            <button
              type="button"
              className={styles.account}
              aria-pressed={account.email === selected}
              title={account.description}
              onClick={() => onPick(account.email, data.password)}
            >
              <Avatar name={account.name} src={account.avatar_url} size={32} />
              <span className={styles.who}>
                <span className={styles.label}>{account.label}</span>
                <span className={styles.name}>{account.name}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className={styles.password}>
        Contraseña de todas: <code>{data.password}</code>
      </p>
    </section>
  )
}
