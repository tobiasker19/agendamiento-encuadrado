import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { getReservedHours, saveReservedHours, type ReservedHours } from '../../api/agenda'
import type { TimeRange } from '../../api/settings'
import { useMembership } from '../../auth/permissions'
import Section from '../../components/Section'
import WeekRangesEditor from '../../components/WeekRangesEditor'
import { notify, notifyError } from '../../utils/toast'
import styles from './ReservedHoursPage.module.css'

/** Agenda cerrada: horas que el profesional reserva para agendar él mismo. Los pacientes no las ven. */
export default function ReservedHoursPage() {
  const membership = useMembership()
  const centerId = membership.center.id
  const { data, isPending, error } = useQuery({
    queryKey: ['reserved-hours', centerId, membership.id],
    queryFn: () => getReservedHours(centerId, membership.id),
  })

  return (
    <div className={styles.page}>
      <header>
        <Link to={`/panel/${centerId}/agenda`} className={styles.back}>
          ← Volver a la agenda
        </Link>
        <h1>Agenda cerrada</h1>
        <p className={styles.lead}>
          Marca las horas que prefieres agendar tú. No se muestran en el perfil público: solo tú las ocupas desde
          "Agendar cita". Sin horas marcadas tu agenda es abierta; puedes cerrar una parte o toda.
        </p>
      </header>

      {isPending && <p className={styles.muted}>Cargando…</p>}
      {error && <p className={styles.muted}>No se pudo cargar tu disponibilidad. Recarga la página.</p>}
      {data &&
        (data.availability.length === 0 ? (
          <p className={styles.muted}>Aún no tienes disponibilidad en este centro. La asigna la administración.</p>
        ) : (
          // Sin `key` que lo reinicie al guardar: así el mensaje "Cambios guardados" se mantiene.
          <ReservedHoursForm centerId={centerId} memberId={membership.id} data={data} />
        ))}
    </div>
  )
}

function ReservedHoursForm({ centerId, memberId, data }: { centerId: number; memberId: number; data: ReservedHours }) {
  const [value, setValue] = useState<TimeRange[]>(data.reserved)
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: () => saveReservedHours(centerId, memberId, value),
    onSuccess: (saved) => {
      queryClient.setQueryData(['reserved-hours', centerId, memberId], saved)
      queryClient.invalidateQueries({ queryKey: ['platform-availability', centerId] })
      notify({ kind: 'success', title: 'Agenda cerrada guardada' })
    },
    onError: (error) => notifyError(error),
  })

  return (
    <Section
      title="Tus horas reservadas"
      description="Deben quedar dentro de tu disponibilidad, que aparece junto a cada día."
      onSave={() => save.mutate()}
      state={save}
    >
      <WeekRangesEditor
        value={value}
        onChange={setValue}
        emptyLabel="Agenda abierta"
        reference={{ label: 'Disponible', ranges: data.availability, empty: 'no atiende' }}
      />
    </Section>
  )
}
