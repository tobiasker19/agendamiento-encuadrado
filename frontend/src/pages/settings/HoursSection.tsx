import { useState } from 'react'
import { updateHours, type TimeRange } from '../../api/settings'
import Section from '../../components/Section'
import WeekRangesEditor from '../../components/WeekRangesEditor'
import { useSaveSettings } from './useSettings'

/** Horario de atención del centro, por día. La disponibilidad de cada profesional debe quedar dentro de él. */
export default function HoursSection({ centerId, hours }: { centerId: number; hours: TimeRange[] }) {
  const [value, setValue] = useState(hours)
  const save = useSaveSettings(centerId, () => updateHours(centerId, value))

  return (
    <Section
      title="Horario de atención"
      description="Puede ser distinto cada día. Para una pausa de almuerzo, agrega dos tramos."
      onSave={() => save.mutate(undefined)}
      state={save}
    >
      <WeekRangesEditor value={value} onChange={setValue} emptyLabel="Cerrado" />
    </Section>
  )
}
