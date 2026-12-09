import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { getPublicCenter } from '../../api/public'
import Avatar from '../../components/Avatar'
import ButtonLink from '../../components/ButtonLink'
import ProfileHero from '../../components/ProfileHero'
import PublicHeader from '../../components/PublicHeader'
import PublicMessage from '../../components/PublicMessage'
import ServiceCard from '../../components/ServiceCard'
import TermsText from '../../components/TermsText'
import { formatDuration, groupByCategory, summarizeWeek } from '../../utils/format'
import page from './PublicPage.module.css'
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

  if (isPending) return <PublicMessage>Cargando…</PublicMessage>
  if (error) return <PublicMessage>No se pudo cargar el centro. Intenta de nuevo en unos minutos.</PublicMessage>
  if (!data) {
    return (
      <PublicMessage>
        <h1>No encontramos este centro</h1>
        <p>Revisa que la dirección esté bien escrita.</p>
      </PublicMessage>
    )
  }

  const { center, hours, professionals, services, terms } = data
  const professionalName = new Map(professionals.map((p) => [p.id, p.name]))
  const serviceName = new Map(services.map((s) => [s.id, s.name]))
  const week = summarizeWeek(hours)

  return (
    <div className={page.page}>
      <PublicHeader />

      <ProfileHero
        title={center.name}
        image={<Avatar name={center.name} src={center.image_url} size={220} shape="rounded" framing="full" />}
      >
        {center.description && <p className={page.lead}>{center.description}</p>}
        <div className={styles.hours}>
          <span className={styles.label}>Horario</span>
          {week.length ? week.map((line) => <span key={line}>{line}</span>) : <span>Sin horario publicado</span>}
        </div>
        {services.length > 0 && (
          <ButtonLink to={`/centro/${center.slug}/agendar`} className={styles.bookButton}>
            Agendar hora
          </ButtonLink>
        )}
      </ProfileHero>

      <main className={page.content}>
        <section>
          <h2>Servicios</h2>
          {services.length === 0 && <p className={page.muted}>Este centro todavía no publica servicios.</p>}
          {groupByCategory(services).map(([category, items]) => (
            <div key={category} className={page.group}>
              <h3 className={page.category}>{category}</h3>
              <ul className={page.list}>
                {items.map((service) => (
                  <ServiceCard
                    key={service.id}
                    service={service}
                    detail={`${formatDuration(service.duration_minutes)} · Con ${service.professional_ids.map((id) => professionalName.get(id)).join(', ')}`}
                    bookTo={`/centro/${center.slug}/agendar?servicio=${service.id}`}
                  />
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section>
          <h2>Profesionales</h2>
          {professionals.length === 0 && <p className={page.muted}>Este centro todavía no publica su equipo.</p>}
          <ul className={page.list}>
            {professionals.map((professional) => (
              <li key={professional.id} className={styles.professional}>
                <Avatar name={professional.name} src={professional.avatar_url} size={72} />
                <div className={styles.professionalInfo}>
                  <Link to={`/p/${professional.slug}`} className={styles.name}>
                    {professional.name}
                  </Link>
                  {professional.specialty && <div className={page.specialty}>{professional.specialty}</div>}
                  <div className={page.muted}>
                    {professional.service_ids.map((id) => serviceName.get(id)).join(' · ') || 'Sin servicios publicados'}
                  </div>
                  <div className={styles.actions}>
                    <Link to={`/p/${professional.slug}`} className={page.link}>
                      Ver perfil
                    </Link>
                    {professional.service_ids.length > 0 && (
                      <Link to={`/centro/${center.slug}/agendar?profesional=${professional.id}`} className={page.link}>
                        Agendar
                      </Link>
                    )}
                  </div>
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
