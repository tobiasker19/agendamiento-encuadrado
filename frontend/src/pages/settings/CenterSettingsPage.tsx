import type { ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import type { CenterSettings } from '../../api/settings'
import { useMembership } from '../../auth/permissions'
import CenterInfoSection from './CenterInfoSection'
import ClosuresSection from './ClosuresSection'
import HoursSection from './HoursSection'
import ServicesSection from './ServicesSection'
import TeamSection from './TeamSection'
import TermsSection from './TermsSection'
import { useSettings } from './useSettings'
import styles from './CenterSettingsPage.module.css'

type Tab = { key: string; label: string; hint: string; render: (data: CenterSettings, centerId: number) => ReactNode }

/** Las secciones de la configuración, en el orden del menú. `key` es lo que queda en la URL. */
const TABS: Tab[] = [
  {
    key: 'datos',
    label: 'Datos del centro',
    hint: 'Nombre y descripción',
    render: (data) => <CenterInfoSection center={data.center} />,
  },
  {
    key: 'servicios',
    label: 'Servicios',
    hint: 'Precios, duración y quién atiende',
    render: (data, centerId) => <ServicesSection centerId={centerId} services={data.services} team={data.team} />,
  },
  {
    key: 'horario',
    label: 'Horario',
    hint: 'Días y horas de atención',
    render: (data, centerId) => <HoursSection centerId={centerId} hours={data.hours} />,
  },
  {
    key: 'equipo',
    label: 'Equipo',
    hint: 'Especialidad y disponibilidad',
    render: (data, centerId) => <TeamSection centerId={centerId} team={data.team} centerHours={data.hours} />,
  },
  {
    key: 'cierres',
    label: 'Días cerrados',
    hint: 'Feriados y vacaciones',
    render: (data, centerId) => <ClosuresSection centerId={centerId} closures={data.closures} />,
  },
  {
    key: 'terminos',
    label: 'Términos y condiciones',
    hint: 'Lo que acepta el paciente',
    render: (data, centerId) => <TermsSection centerId={centerId} terms={data.terms} />,
  },
]

/** Configuración del centro, solo para administradores. Una sección a la vez, elegida en el menú lateral. */
export default function CenterSettingsPage() {
  const centerId = useMembership().center.id
  const { data, isPending, error } = useSettings(centerId)
  // La sección queda en la URL: se mantiene al recargar y se puede enlazar directo.
  const [params, setParams] = useSearchParams()
  const active = TABS.find((tab) => tab.key === params.get('seccion')) ?? TABS[0]

  if (isPending) return <p className={styles.status}>Cargando configuración…</p>
  if (error) return <p className={styles.status}>No se pudo cargar la configuración. Recarga la página.</p>

  return (
    <div className={styles.page}>
      <header>
        <h1>Configuración</h1>
        <p className={styles.lead}>Lo que configures aquí es lo que ven los pacientes en el perfil público.</p>
      </header>

      <div className={styles.layout}>
        <nav className={styles.menu} aria-label="Secciones de la configuración">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={styles.tab}
              aria-current={tab === active ? 'page' : undefined}
              onClick={() => setParams({ seccion: tab.key }, { replace: true })}
            >
              <span className={styles.tabLabel}>{tab.label}</span>
              <span className={styles.tabHint}>{tab.hint}</span>
            </button>
          ))}
        </nav>
        <div>{active.render(data, centerId)}</div>
      </div>
    </div>
  )
}
