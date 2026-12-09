import { useState } from 'react'
import { fieldErrors } from '../../api/client'
import { updateTerms, type CenterTerms } from '../../api/settings'
import Section from '../../components/Section'
import TextAreaField from '../../components/TextAreaField'
import { formatInstant } from '../../utils/format'
import { useSaveSettings } from './useSettings'
import styles from './TermsSection.module.css'

const TERMS_MAX = 5000

type Props = { centerId: number; terms: CenterTerms | null }

/** Términos y condiciones que el paciente acepta al agendar. Cada cambio crea una versión nueva. */
export default function TermsSection({ centerId, terms }: Props) {
  const [content, setContent] = useState(terms?.content ?? '')
  const save = useSaveSettings(centerId, () => updateTerms(centerId, content), {
    refresh: [['public-center']],
    success: 'Términos y condiciones guardados',
  })
  const errors = fieldErrors(save.error)

  return (
    <Section
      title="Términos y condiciones"
      description="Los pacientes deben aceptarlos para agendar desde el perfil público. Incluye también para qué usas sus datos personales."
      onSave={() => save.mutate(undefined)}
      state={save}
    >
      <p className={styles.status}>
        {terms
          ? `Versión ${terms.version}, del ${formatInstant(terms.updated_at)}. Al cambiar el texto se crea una versión nueva; cada cita guarda la versión que aceptó el paciente.`
          : 'Sin términos y condiciones: los pacientes agendan sin aceptar nada.'}
      </p>
      <TextAreaField
        label="Texto"
        rows={10}
        maxLength={TERMS_MAX}
        placeholder="Por ejemplo: las inasistencias sin aviso no tienen devolución."
        value={content}
        onChange={(e) => setContent(e.target.value)}
        error={errors.content}
      />
    </Section>
  )
}
