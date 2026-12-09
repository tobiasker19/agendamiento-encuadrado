import { useMembership } from '../../auth/permissions'
import CenterInfoSection from './CenterInfoSection'
import ClosuresSection from './ClosuresSection'
import HoursSection from './HoursSection'
import ServicesSection from './ServicesSection'
import TeamSection from './TeamSection'
import TermsSection from './TermsSection'
import { useSettings } from './useSettings'
import styles from './CenterSettingsPage.module.css'

/** Configuración del centro, solo para administradores. Cada sección se guarda por separado. */
export default function CenterSettingsPage() {
  const centerId = useMembership().center.id
  const { data, isPending, error } = useSettings(centerId)

  if (isPending) return <p className={styles.status}>Cargando configuración…</p>
  if (error) return <p className={styles.status}>No se pudo cargar la configuración. Recarga la página.</p>

  return (
    <div className={styles.page}>
      <header>
        <h1>Configuración</h1>
        <p className={styles.lead}>Lo que configures aquí es lo que ven los pacientes en el perfil público.</p>
      </header>
      {/* `key` reinicia cada formulario con los datos del servidor después de guardar. */}
      <CenterInfoSection key={`info-${data.center.slug}`} center={data.center} />
      <ServicesSection centerId={centerId} services={data.services} team={data.team} />
      <HoursSection key={`hours-${JSON.stringify(data.hours)}`} centerId={centerId} hours={data.hours} />
      <TeamSection centerId={centerId} team={data.team} centerHours={data.hours} />
      <ClosuresSection key={`closures-${JSON.stringify(data.closures)}`} centerId={centerId} closures={data.closures} />
      <TermsSection key={`terms-${data.terms?.id}`} centerId={centerId} terms={data.terms} />
    </div>
  )
}
