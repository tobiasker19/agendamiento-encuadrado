import { useState } from 'react'
import { fieldErrors } from '../../api/client'
import { updateTeamMember, type TeamMember, type TimeRange } from '../../api/settings'
import Button from '../../components/Button'
import RoleBadge from '../../components/RoleBadge'
import Section from '../../components/Section'
import TextField from '../../components/TextField'
import WeekRangesEditor from '../../components/WeekRangesEditor'
import { summarizeWeek } from '../../utils/format'
import { useSaveSettings } from './useSettings'
import styles from './TeamSection.module.css'

type Props = { centerId: number; team: TeamMember[]; centerHours: TimeRange[] }

/** Quienes atienden en el centro: su especialidad y en qué días y horas atienden aquí. */
export default function TeamSection({ centerId, team, centerHours }: Props) {
  const [openId, setOpenId] = useState<number | null>(null)

  return (
    <Section
      title="Equipo"
      description="Especialidad y disponibilidad de quienes atienden. Siempre dentro del horario del centro."
    >
      {team.map((member) =>
        openId === member.membership_id ? (
          <MemberForm
            key={member.membership_id}
            centerId={centerId}
            member={member}
            centerHours={centerHours}
            onClose={() => setOpenId(null)}
          />
        ) : (
          <div key={member.membership_id} className={styles.member}>
            <div>
              <div className={styles.name}>
                {member.name} <RoleBadge role={member.role} />
              </div>
              <div className={styles.meta}>{member.specialty || 'Sin especialidad'}</div>
              <div className={styles.meta}>
                {summarizeWeek(member.availability).join(' · ') || 'Sin disponibilidad: no se le pueden agendar horas.'}
              </div>
            </div>
            <Button variant="link" onClick={() => setOpenId(member.membership_id)}>
              Editar
            </Button>
          </div>
        ),
      )}
    </Section>
  )
}

type FormProps = { centerId: number; member: TeamMember; centerHours: TimeRange[]; onClose: () => void }

function MemberForm({ centerId, member, centerHours, onClose }: FormProps) {
  const [specialty, setSpecialty] = useState(member.specialty)
  const [availability, setAvailability] = useState(member.availability)
  const save = useSaveSettings(centerId, () =>
    updateTeamMember(centerId, member.membership_id, { specialty, availability }),
  )

  return (
    <div className={styles.form}>
      <div className={styles.name}>
        {member.name} <RoleBadge role={member.role} />
      </div>
      <TextField
        label="Especialidad"
        placeholder="Ej. Psicología"
        maxLength={80}
        value={specialty}
        onChange={(e) => setSpecialty(e.target.value)}
        error={fieldErrors(save.error).specialty}
      />
      <WeekRangesEditor
        value={availability}
        onChange={setAvailability}
        emptyLabel="No atiende"
        reference={{ label: 'Centro', ranges: centerHours, empty: 'cerrado' }}
      />
      <div className={styles.actions}>
        {save.error && <p className={styles.error}>{save.error.message}</p>}
        {save.isSuccess && <p className={styles.success}>Cambios guardados</p>}
        <Button variant="link" onClick={onClose}>
          Cerrar
        </Button>
        <Button disabled={save.isPending} onClick={() => save.mutate(undefined)}>
          {save.isPending ? 'Guardando…' : 'Guardar'}
        </Button>
      </div>
    </div>
  )
}
