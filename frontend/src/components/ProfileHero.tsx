import type { ReactNode } from 'react'
import styles from './ProfileHero.module.css'

type Props = { title: string; image: ReactNode; children?: ReactNode }

/**
 * Cabecera de un perfil público (centro o profesional): franja azul de la marca, la ilustración en un marco
 * con las esquinas coral del "encuadre" y el texto en blanco. Los datos cortos van como `chips` (ver ProfileChips).
 */
export default function ProfileHero({ title, image, children }: Props) {
  return (
    <section className={styles.hero}>
      <div className={styles.inner}>
        <div className={styles.frame}>{image}</div>
        <div className={styles.text}>
          <h1 className={styles.title}>{title}</h1>
          {children}
        </div>
      </div>
    </section>
  )
}
