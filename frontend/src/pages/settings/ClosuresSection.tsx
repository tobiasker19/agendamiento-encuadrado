import { useState } from 'react'
import { updateClosures, type Closure } from '../../api/settings'
import Section from '../../components/Section'
import { useSaveSettings } from './useSettings'
import styles from './ClosuresSection.module.css'

/** Fechas puntuales en que el centro no atiende, como feriados. Ese día no se ofrecen horas. */
export default function ClosuresSection({ centerId, closures }: { centerId: number; closures: Closure[] }) {
  const [value, setValue] = useState(closures)
  const save = useSaveSettings(centerId, () => updateClosures(centerId, value))

  const update = (index: number, change: Partial<Closure>) =>
    setValue(value.map((c, i) => (i === index ? { ...c, ...change } : c)))

  return (
    <Section
      title="Días cerrados"
      description="Feriados u otros días en que el centro no atiende."
      onSave={() => save.mutate(undefined)}
      state={save}
    >
      {value.length === 0 && <p className={styles.empty}>No hay días cerrados.</p>}
      {value.map((closure, index) => (
        <div key={index} className={styles.row}>
          <input
            type="date"
            aria-label="Fecha"
            value={closure.date}
            onChange={(e) => update(index, { date: e.target.value })}
          />
          <input
            type="text"
            aria-label="Motivo"
            placeholder="Motivo (opcional)"
            maxLength={120}
            value={closure.reason}
            onChange={(e) => update(index, { reason: e.target.value })}
          />
          <button
            type="button"
            className={styles.remove}
            aria-label="Quitar día cerrado"
            onClick={() => setValue(value.filter((_, i) => i !== index))}
          >
            ×
          </button>
        </div>
      ))}
      <button type="button" className={styles.add} onClick={() => setValue([...value, { date: '', reason: '' }])}>
        + Agregar día cerrado
      </button>
    </Section>
  )
}
