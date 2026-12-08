import type { FormEvent, ReactNode } from 'react'
import Button from './Button'
import styles from './Section.module.css'

type SaveState = { isPending: boolean; isSuccess: boolean; error: Error | null }

type Props = {
  title: string
  description?: string
  children: ReactNode
  /** Si se indica, la sección es un formulario con botón "Guardar" y el resultado de guardar. */
  onSave?: () => void
  state?: SaveState
}

/** Tarjeta de una sección de configuración: título, contenido y, opcionalmente, guardar con su resultado. */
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
          {state?.error && (
            <p className={styles.error} role="alert">
              {state.error.message}
            </p>
          )}
          {state?.isSuccess && !state.isPending && <p className={styles.success}>Cambios guardados</p>}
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
