import type { ReactNode } from 'react'
import styles from './ProfileChips.module.css'

export type Chip = { icon: 'clock' | 'pin' | 'star'; text: ReactNode }

const ICONS = {
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </>
  ),
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />,
}

/** Datos cortos de un perfil (horario, especialidad, dónde atiende) como etiquetas con ícono, sobre la franja azul. */
export default function ProfileChips({ chips }: { chips: Chip[] }) {
  return (
    <ul className={styles.chips}>
      {chips.map((chip, index) => (
        <li key={index} className={styles.chip}>
          <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
            {ICONS[chip.icon]}
          </svg>
          <span>{chip.text}</span>
        </li>
      ))}
    </ul>
  )
}
