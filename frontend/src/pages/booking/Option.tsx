import type { ReactNode } from 'react'
import styles from './Option.module.css'

type Props = { title: string; aside?: ReactNode; detail?: ReactNode; onClick: () => void }

/** Una opción para elegir (un servicio o un profesional): toda la tarjeta es el botón. */
export default function Option({ title, aside, detail, onClick }: Props) {
  return (
    <li>
      <button type="button" className={styles.option} onClick={onClick}>
        <span className={styles.title}>
          <span>{title}</span>
          {aside && <span className={styles.aside}>{aside}</span>}
        </span>
        {detail && <span className={styles.detail}>{detail}</span>}
      </button>
    </li>
  )
}
