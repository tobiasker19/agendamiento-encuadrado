import type { ReactNode } from 'react'
import styles from './HowItWorks.module.css'

const STEPS: { title: string; text: string; icon: ReactNode }[] = [
  {
    title: 'Elige servicio o profesional',
    text: 'Parte por lo que necesitas o por la persona que te recomendaron.',
    icon: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
      </>
    ),
  },
  {
    title: 'Elige la hora',
    text: 'Solo ves horas libres, según la duración del servicio y la agenda del profesional.',
    icon: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M3 10h18M8 3v4M16 3v4" />
      </>
    ),
  },
  {
    title: 'Deja tus datos',
    text: 'Nombre, correo y teléfono. Sin crear cuenta ni contraseña.',
    icon: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  },
]

/** Los tres pasos para agendar, tal como funciona el flujo del paciente. */
export default function HowItWorks() {
  return (
    <section className={styles.how} aria-labelledby="how-title">
      <h2 id="how-title" className={styles.title}>
        Cómo funciona
      </h2>
      <ol className={styles.steps}>
        {STEPS.map((step, index) => (
          <li key={step.title} className={styles.step}>
            <span className={styles.icon} aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22">
                {step.icon}
              </svg>
              <span className={styles.number}>{index + 1}</span>
            </span>
            <h3 className={styles.stepTitle}>{step.title}</h3>
            <p className={styles.text}>{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
