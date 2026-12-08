import styles from './UnderConstruction.module.css'

/** Sección que existe en el menú pero todavía no se construye. Se reemplaza en su iteración. */
export default function UnderConstruction({ title, description }: { title: string; description: string }) {
  return (
    <section>
      <h1>{title}</h1>
      <p className={styles.description}>{description}</p>
      <p className={styles.notice}>En construcción</p>
    </section>
  )
}
