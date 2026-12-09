import { useState, type ComponentProps } from 'react'
import styles from './PasswordField.module.css'
import TextField from './TextField'

type Props = Omit<ComponentProps<typeof TextField>, 'type' | 'trailing'>

/** Campo de contraseña con un botón para verla, así se puede revisar lo escrito antes de enviar. */
export default function PasswordField(props: Props) {
  const [visible, setVisible] = useState(false)

  return (
    <TextField
      {...props}
      type={visible ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          className={styles.toggle}
          onClick={() => setVisible(!visible)}
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-pressed={visible}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
            {/* Tachado cuando la contraseña está visible: el botón indica la acción de ocultarla. */}
            {visible && <path d="M4 4l16 16" />}
          </svg>
        </button>
      }
    />
  )
}
