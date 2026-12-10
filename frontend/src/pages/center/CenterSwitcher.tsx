import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import type { Membership } from '../../api/auth'
import Avatar from '../../components/Avatar'
import RoleBadge from '../../components/RoleBadge'
import styles from './CenterSwitcher.module.css'

type Props = { current: Membership; memberships: Membership[] }

/** Menú para pasar a otro centro donde trabaja la persona, con su rol en cada uno. Solo aparece si tiene varios. */
export default function CenterSwitcher({ current, memberships }: Props) {
  const menu = useRef<HTMLDetailsElement>(null)
  const close = () => menu.current?.removeAttribute('open')

  // Se cierra al hacer clic fuera del menú.
  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (!menu.current?.contains(event.target as Node)) close()
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  const others = memberships.filter((m) => m.id !== current.id)

  return (
    <details ref={menu} className={styles.switcher}>
      <summary className={styles.trigger}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />
        </svg>
        Cambiar centro
      </summary>
      <div className={styles.menu}>
        <p className={styles.heading}>Tus otros centros</p>
        <ul className={styles.list}>
          {others.map((membership) => (
            <li key={membership.id}>
              <Link to={`/panel/${membership.center.id}`} className={styles.option} onClick={close}>
                <Avatar
                  name={membership.center.name}
                  src={membership.center.image_url}
                  size={36}
                  shape="rounded"
                  framing="full"
                />
                <span className={styles.info}>
                  <span className={styles.name}>{membership.center.name}</span>
                  <RoleBadge role={membership.role} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <Link to="/panel" className={styles.all} onClick={close}>
          Ver todos tus centros
        </Link>
      </div>
    </details>
  )
}
