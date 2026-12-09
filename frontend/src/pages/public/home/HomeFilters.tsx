import type { CenterSummary } from '../../../api/public'
import Button from '../../../components/Button'
import SelectField from '../../../components/SelectField'
import TextField from '../../../components/TextField'
import { areas, hasFilters, NO_FILTERS, type Filters } from './directory'
import styles from './HomeFilters.module.css'

type Props = { centers: CenterSummary[]; filters: Filters; onChange: (filters: Filters) => void }

/** Tres filtros que se combinan: área (especialidad), centro y nombre del profesional. */
export default function HomeFilters({ centers, filters, onChange }: Props) {
  const set = (change: Partial<Filters>) => onChange({ ...filters, ...change })

  return (
    <div className={styles.filters} role="search">
      <SelectField label="Área" value={filters.area} onChange={(e) => set({ area: e.target.value })}>
        <option value="">Todas las áreas</option>
        {areas(centers).map((area) => (
          <option key={area}>{area}</option>
        ))}
      </SelectField>
      <SelectField label="Centro" value={filters.center} onChange={(e) => set({ center: e.target.value })}>
        <option value="">Todos los centros</option>
        {centers.map((center) => (
          <option key={center.slug}>{center.name}</option>
        ))}
      </SelectField>
      <TextField
        label="Profesional"
        type="search"
        placeholder="Busca por nombre"
        value={filters.name}
        onChange={(e) => set({ name: e.target.value })}
      />
      {hasFilters(filters) && (
        <Button variant="link" className={styles.clear} onClick={() => onChange(NO_FILTERS)}>
          Limpiar filtros
        </Button>
      )}
    </div>
  )
}
