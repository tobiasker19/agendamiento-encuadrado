import type { TimeRange } from '../api/settings'
import { WEEKDAYS } from '../utils/format'
import Button from './Button'
import styles from './WeekRangesEditor.module.css'

type Props = {
  value: TimeRange[]
  onChange: (ranges: TimeRange[]) => void
  /** Texto para un día sin tramos (ej. "Cerrado" para el centro, "No atiende" para un profesional). */
  emptyLabel: string
  /**
   * Tramos de referencia junto a cada día, con su nombre y el texto si un día no tiene.
   * Ej. el horario del centro al editar la disponibilidad de un profesional.
   */
  reference?: { label: string; ranges: TimeRange[]; empty: string }
}

const MONDAY = 0
const WEEKDAYS_ONLY = [1, 2, 3, 4] // Martes a viernes: a donde se copia el lunes.

/** Edita tramos por día de la semana. Un día con almuerzo son dos tramos; un día sin tramos queda vacío. */
export default function WeekRangesEditor({ value, onChange, emptyLabel, reference }: Props) {
  const rangesOf = (day: number) => value.filter((r) => r.weekday === day)

  function replaceDay(day: number, ranges: TimeRange[]) {
    onChange([...value.filter((r) => r.weekday !== day), ...ranges])
  }

  function addRange(day: number) {
    const last = rangesOf(day).at(-1)
    const next = last ? { starts_at: last.ends_at, ends_at: last.ends_at } : { starts_at: '09:00', ends_at: '13:00' }
    replaceDay(day, [...rangesOf(day), { weekday: day, ...next }])
  }

  function copyMondayToWeekdays() {
    const monday = rangesOf(MONDAY)
    const copies = WEEKDAYS_ONLY.flatMap((day) => monday.map((r) => ({ ...r, weekday: day })))
    onChange([...value.filter((r) => !WEEKDAYS_ONLY.includes(r.weekday)), ...copies])
  }

  return (
    <div className={styles.editor}>
      {WEEKDAYS.map((dayName, day) => {
        const ranges = rangesOf(day)
        const referenceText = reference?.ranges
          .filter((r) => r.weekday === day)
          .map((r) => `${r.starts_at}–${r.ends_at}`)
          .join(', ')
        return (
          <div key={day} className={styles.day}>
            <div className={styles.dayName}>
              {dayName}
              {reference && (
                <span className={styles.limit}>
                  {reference.label}: {referenceText || reference.empty}
                </span>
              )}
            </div>
            <div className={styles.ranges}>
              {ranges.length === 0 && <span className={styles.empty}>{emptyLabel}</span>}
              {ranges.map((range, index) => (
                <div key={index} className={styles.range}>
                  <input
                    type="time"
                    aria-label={`${dayName}, inicio del tramo ${index + 1}`}
                    value={range.starts_at}
                    onChange={(e) =>
                      replaceDay(day, ranges.map((r, i) => (i === index ? { ...r, starts_at: e.target.value } : r)))
                    }
                  />
                  <span>a</span>
                  <input
                    type="time"
                    aria-label={`${dayName}, término del tramo ${index + 1}`}
                    value={range.ends_at}
                    onChange={(e) =>
                      replaceDay(day, ranges.map((r, i) => (i === index ? { ...r, ends_at: e.target.value } : r)))
                    }
                  />
                  <Button
                    variant="icon"
                    aria-label={`Quitar tramo ${index + 1} del ${dayName.toLowerCase()}`}
                    onClick={() => replaceDay(day, ranges.filter((_, i) => i !== index))}
                  >
                    ×
                  </Button>
                </div>
              ))}
              <Button variant="link" className={styles.small} onClick={() => addRange(day)}>
                + Agregar tramo
              </Button>
            </div>
          </div>
        )
      })}
      {rangesOf(MONDAY).length > 0 && (
        <Button variant="link" className={`${styles.small} ${styles.copy}`} onClick={copyMondayToWeekdays}>
          Copiar el horario del lunes de martes a viernes
        </Button>
      )}
    </div>
  )
}
