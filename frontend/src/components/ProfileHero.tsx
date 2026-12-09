import type { ReactNode } from 'react'
import styles from './ProfileHero.module.css'

type Props = { title: string; image: ReactNode; children?: ReactNode }

/** Cabecera de un perfil público (centro o profesional): texto a la izquierda e ilustración a la derecha. */
export default function ProfileHero({ title, image, children }: Props) {
  return (
    <section className={styles.hero}>
      <div className={styles.text}>
        <h1>{title}</h1>
        {children}
      </div>
      {image}
    </section>
  )
}
