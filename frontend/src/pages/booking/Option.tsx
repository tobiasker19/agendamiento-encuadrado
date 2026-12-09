import type { ReactNode } from 'react'
import styles from './Option.module.css'

type Props = { title: string; aside?: ReactNode; detail?: ReactNode; media?: ReactNode; onClick: () => void }

/** Una opción para elegir (un servicio o un profesional): toda la tarjeta es el botón. `media`: imagen a la izquierda. */
export default function Option({ title, aside, detail, media, onClick }: Props) {
  return (
    <li>
      <button type="button" className={`${styles.option} ${media ? styles.withMedia : ''}`} onClick={onClick}>
        {media}
        <span className={styles.text}>
          <span className={styles.title}>
            <span>{title}</span>
            {aside && <span className={styles.aside}>{aside}</span>}
          </span>
          {detail && <span className={styles.detail}>{detail}</span>}
        </span>
      </button>
    </li>
  )
}
