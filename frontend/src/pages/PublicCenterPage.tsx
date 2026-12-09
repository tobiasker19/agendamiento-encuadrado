import { useQuery } from '@tanstack/react-query'
import { useEffect, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { getPublicCenter } from '../api/public'
import Avatar from '../components/Avatar'
import ButtonLink from '../components/ButtonLink'
import PublicHeader from '../components/PublicHeader'
import TermsText from '../components/TermsText'
import { formatDuration, formatPrice, groupByCategory, summarizeWeek } from '../utils/format'
import styles from './PublicCenterPage.module.css'

/** Perfil público del centro: lo que ve un paciente sin iniciar sesión. */
export default function PublicCenterPage() {
  const { slug = '' } = useParams()
  const navigate = useNavigate()
  const { data, isPending, error } = useQuery({
    queryKey: ['public-center', slug],
    queryFn: () => getPublicCenter(slug),
  })

  // Si se llegó por una URL antigua (el centro cambió de nombre), se muestra la actual.
  useEffect(() => {
    if (data && data.center.slug !== slug) navigate(`/centro/${data.center.slug}`, { replace: true })
  }, [data, slug, navigate])

  if (isPending) return <Shell>Cargando…</Shell>
  if (error) return <Shell>No se pudo cargar el centro. Intenta de nuevo en unos minutos.</Shell>
  if (!data) {
    return (
      <Shell>
        <h1>No encontramos este centro</h1>
        <p>Revisa que la dirección esté bien escrita.</p>
      </Shell>
    )
  }

  const { center, hours, professionals, services, terms } = data
  const professionalName = new Map(professionals.map((p) => [p.id, p.name]))
  const serviceName = new Map(services.map((s) => [s.id, s.name]))
  const week = summarizeWeek(hours)

  return (
    <div className={styles.page}>
      <PublicHeader />

      <section className={styles.hero}>
        <div className={styles.heroText}>
          <h1>{center.name}</h1>
          {center.description && <p className={styles.description}>{center.description}</p>}
          <div className={styles.hours}>
            <span className={styles.label}>Horario</span>
            {week.length ? week.map((line) => <span key={line}>{line}</span>) : <span>Sin horario publicado</span>}
          </div>
          {services.length > 0 && (
            <ButtonLink to={`/centro/${center.slug}/agendar`} className={styles.bookButton}>
              Agendar hora
            </ButtonLink>
          )}
        </div>
        <Avatar name={center.name} src={center.image_url} size={220} shape="rounded" framing="full" />
      </section>

      <main className={styles.content}>
        <section>
          <h2>Servicios</h2>
          {services.length === 0 && <p className={styles.muted}>Este centro todavía no publica servicios.</p>}
          {groupByCategory(services).map(([category, items]) => (
            <div key={category} className={styles.group}>
              <h3 className={styles.category}>{category}</h3>
              <ul className={styles.list}>
                {items.map((service) => (
                  <li key={service.id} className={styles.card}>
                    <div className={styles.cardTitle}>
                      <span>{service.name}</span>
                      <span className={styles.price}>{formatPrice(service.price_clp)}</span>
                    </div>
                    <div className={styles.muted}>
                      {formatDuration(service.duration_minutes)} · Con{' '}
                      {service.professional_ids.map((id) => professionalName.get(id)).join(', ')}
                    </div>
                    <Link to={`/centro/${center.slug}/agendar?servicio=${service.id}`} className={styles.bookLink}>
                      Agendar
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section>
          <h2>Profesionales</h2>
          {professionals.length === 0 && <p className={styles.muted}>Este centro todavía no publica su equipo.</p>}
          <ul className={styles.list}>
            {professionals.map((professional) => (
              <li key={professional.id} className={`${styles.card} ${styles.professional}`}>
                <Avatar name={professional.name} src={professional.avatar_url} size={72} />
                <div className={styles.professionalInfo}>
                  <div className={styles.cardTitle}>
                    <span>{professional.name}</span>
                  </div>
                  {professional.specialty && <div className={styles.specialty}>{professional.specialty}</div>}
                  <div className={styles.muted}>
                    {professional.service_ids.map((id) => serviceName.get(id)).join(' · ') || 'Sin servicios publicados'}
                  </div>
                  {professional.service_ids.length > 0 && (
                    <Link to={`/centro/${center.slug}/agendar?profesional=${professional.id}`} className={styles.bookLink}>
                      Agendar
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>

        {terms && (
          <section>
            <h2>Términos y condiciones</h2>
            <p className={styles.termsLead}>Al agendar se te pedirá aceptarlos.</p>
            <TermsText content={terms.content} />
          </section>
        )}
      </main>
    </div>
  )
}

/** Marco simple para los estados de carga, error y "no existe". */
function Shell({ children }: { children: ReactNode }) {
  return (
    <div className={styles.page}>
      <PublicHeader />
      <main className={styles.message}>
        {children}
        <Link to="/">Ir al inicio</Link>
      </main>
    </div>
  )
}
