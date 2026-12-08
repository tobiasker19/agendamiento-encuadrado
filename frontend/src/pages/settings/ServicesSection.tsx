import { useState, type FormEvent } from 'react'
import {
  createService,
  deleteService,
  updateService,
  type Service,
  type ServiceInput,
  type TeamMember,
} from '../../api/settings'
import Section from '../../components/Section'
import TextField from '../../components/TextField'
import { formatDuration, formatPrice, groupByCategory } from '../../utils/format'
import { fieldErrors, useSaveSettings } from './useSettings'
import styles from './ServicesSection.module.css'

type Props = { centerId: number; services: Service[]; team: TeamMember[] }

const EMPTY: ServiceInput = { category: '', name: '', price_clp: 0, duration_minutes: 30, professional_ids: [] }

/** Servicios del centro, agrupados por categoría. Cada uno lo ofrecen uno o varios profesionales. */
export default function ServicesSection({ centerId, services, team }: Props) {
  // null: ninguno abierto · 'new': creando · número: editando ese servicio.
  const [editing, setEditing] = useState<number | 'new' | null>(null)
  const remove = useSaveSettings(centerId, (id: number) => deleteService(centerId, id))
  const names = new Map(team.map((m) => [m.membership_id, m.name]))
  const categories = [...new Set(services.map((s) => s.category).filter(Boolean))]

  function handleDelete(service: Service) {
    // Eliminar archiva: las citas que ya lo usan no se pierden.
    if (window.confirm(`¿Eliminar "${service.name}"? Dejará de ofrecerse, pero las citas ya agendadas se mantienen.`)) {
      remove.mutate(service.id)
    }
  }

  return (
    <Section title="Servicios" description="Lo que ofrece el centro, quién lo atiende, cuánto dura y cuánto cuesta.">
      {services.length === 0 && editing !== 'new' && (
        <p className={styles.empty}>Todavía no hay servicios. Agrega el primero para que los pacientes puedan agendar.</p>
      )}
      {groupByCategory(services).map(([category, items]) => (
        <div key={category} className={styles.group}>
          <h3 className={styles.category}>{category}</h3>
          {items.map((service) =>
            editing === service.id ? (
              <ServiceForm
                key={service.id}
                centerId={centerId}
                service={service}
                team={team}
                categories={categories}
                onClose={() => setEditing(null)}
              />
            ) : (
              <div key={service.id} className={styles.service}>
                <div>
                  <div className={styles.name}>{service.name}</div>
                  <div className={styles.meta}>
                    {formatDuration(service.duration_minutes)} · {formatPrice(service.price_clp)} ·{' '}
                    {service.professional_ids.map((id) => names.get(id)).join(', ')}
                  </div>
                </div>
                <div className={styles.actions}>
                  <button type="button" className={styles.link} onClick={() => setEditing(service.id)}>
                    Editar
                  </button>
                  <button type="button" className={styles.danger} onClick={() => handleDelete(service)}>
                    Eliminar
                  </button>
                </div>
              </div>
            ),
          )}
        </div>
      ))}
      {remove.error && <p className={styles.error}>{remove.error.message}</p>}
      {editing === 'new' ? (
        <ServiceForm centerId={centerId} team={team} categories={categories} onClose={() => setEditing(null)} />
      ) : (
        <button type="button" className={styles.add} onClick={() => setEditing('new')}>
          + Agregar servicio
        </button>
      )}
    </Section>
  )
}

type FormProps = {
  centerId: number
  service?: Service
  team: TeamMember[]
  categories: string[]
  onClose: () => void
}

function ServiceForm({ centerId, service, team, categories, onClose }: FormProps) {
  const [value, setValue] = useState<ServiceInput>(service ?? EMPTY)
  const save = useSaveSettings(centerId, () =>
    service ? updateService(centerId, service.id, value) : createService(centerId, value),
  )
  const errors = fieldErrors(save.error)
  const set = (change: Partial<ServiceInput>) => setValue({ ...value, ...change })

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    save.mutate(undefined, { onSuccess: onClose })
  }

  function toggleProfessional(id: number) {
    const ids = value.professional_ids
    set({ professional_ids: ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id] })
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.grid}>
        <TextField
          label="Categoría"
          placeholder="Ej. Nutrición"
          list="service-categories"
          maxLength={80}
          value={value.category}
          onChange={(e) => set({ category: e.target.value })}
          error={errors.category}
        />
        <datalist id="service-categories">
          {categories.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
        <TextField
          label="Nombre"
          placeholder="Ej. Consulta nutricional"
          maxLength={120}
          value={value.name}
          onChange={(e) => set({ name: e.target.value })}
          error={errors.name}
        />
        <TextField
          label="Precio (CLP)"
          type="number"
          min={0}
          step={1}
          value={value.price_clp}
          onChange={(e) => set({ price_clp: e.target.valueAsNumber })}
          error={errors.price_clp}
        />
        <TextField
          label="Duración (minutos)"
          type="number"
          min={1}
          step={1}
          value={value.duration_minutes}
          onChange={(e) => set({ duration_minutes: e.target.valueAsNumber })}
          error={errors.duration_minutes}
        />
      </div>
      <fieldset className={styles.professionals}>
        <legend>¿Quiénes lo ofrecen?</legend>
        {team.map((member) => (
          <label key={member.membership_id} className={styles.check}>
            <input
              type="checkbox"
              checked={value.professional_ids.includes(member.membership_id)}
              onChange={() => toggleProfessional(member.membership_id)}
            />
            {member.name}
            {member.specialty && <span className={styles.meta}> · {member.specialty}</span>}
          </label>
        ))}
        {errors.professional_ids && <p className={styles.error}>{errors.professional_ids}</p>}
      </fieldset>
      <div className={styles.formActions}>
        {save.error && !Object.keys(errors).length && <p className={styles.error}>{save.error.message}</p>}
        <button type="button" className={styles.link} onClick={onClose}>
          Cancelar
        </button>
        <button type="submit" className={styles.save} disabled={save.isPending}>
          {save.isPending ? 'Guardando…' : service ? 'Guardar cambios' : 'Crear servicio'}
        </button>
      </div>
    </form>
  )
}
