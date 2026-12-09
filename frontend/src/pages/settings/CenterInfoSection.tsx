import { useState } from 'react'
import { fieldErrors } from '../../api/client'
import { updateCenter, type CenterSettings } from '../../api/settings'
import Section from '../../components/Section'
import TextField from '../../components/TextField'
import { useSaveSettings } from './useSettings'
import styles from './CenterInfoSection.module.css'

const DESCRIPTION_MAX = 400

/** Nombre y descripción. El nombre define la URL pública; si cambia, la anterior sigue funcionando. */
export default function CenterInfoSection({ center }: { center: CenterSettings['center'] }) {
  const [name, setName] = useState(center.name)
  const [description, setDescription] = useState(center.description)
  // También se refresca la sesión: el nombre del centro aparece en la cabecera.
  const save = useSaveSettings(center.id, () => updateCenter(center.id, { name, description }), {
    refresh: [['session']],
  })
  const errors = fieldErrors(save.error)

  return (
    <Section
      title="Datos del centro"
      description="Se muestran en el perfil público."
      onSave={() => save.mutate(undefined)}
      state={save}
    >
      <TextField label="Nombre" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} maxLength={120} />
      <p className={styles.url}>
        Dirección pública:{' '}
        <a href={`/centro/${center.slug}`} target="_blank" rel="noreferrer">
          /centro/{center.slug}
        </a>
      </p>
      <label className={styles.field}>
        <span className={styles.label}>Descripción</span>
        <textarea
          className={styles.textarea}
          rows={4}
          maxLength={DESCRIPTION_MAX}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          aria-invalid={Boolean(errors.description)}
        />
        <span className={styles.counter}>
          {description.length}/{DESCRIPTION_MAX}
        </span>
        {errors.description && <span className={styles.error}>{errors.description}</span>}
      </label>
    </Section>
  )
}
