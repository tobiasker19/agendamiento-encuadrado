import type { FormEvent, ReactNode } from 'react'
import Button from './Button'
import styles from './Section.module.css'

type SaveState = { isPending: boolean }

type Props = {
  title: string
  description?: string
  children: ReactNode
  /** Si se indica, la sección es un formulario con botón "Guardar". El resultado lo avisa una notificación. */
  onSave?: () => void
  state?: SaveState
}

/** Tarjeta de una sección de configuración: título, contenido y, opcionalmente, botón para guardar. */
export default function Section({ title, description, children, onSave, state }: Props) {
  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    onSave?.()
  }

  const body = (
    <>
      <header className={styles.header}>
        <h2>{title}</h2>
        {description && <p className={styles.description}>{description}</p>}
      </header>
      <div className={styles.body}>{children}</div>
      {onSave && (
        <footer className={styles.footer}>
          <Button type="submit" disabled={state?.isPending}>
            {state?.isPending ? 'Guardando…' : 'Guardar'}
          </Button>
        </footer>
      )}
    </>
  )

  return onSave ? (
    <form className={styles.section} onSubmit={handleSubmit} noValidate>
      {body}
    </form>
  ) : (
    <section className={styles.section}>{body}</section>
  )
}
