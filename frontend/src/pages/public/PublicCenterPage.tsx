import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { getPublicCenter } from '../../api/public'
import Avatar from '../../components/Avatar'
import ButtonLink from '../../components/ButtonLink'
import ProfileChips from '../../components/ProfileChips'
import ProfileHero from '../../components/ProfileHero'
import PublicHeader from '../../components/PublicHeader'
import PublicMessage from '../../components/PublicMessage'
import Loading from '../../components/Loading'
import ServiceCard from '../../components/ServiceCard'
import TermsText from '../../components/TermsText'
import { groupByCategory, summarizeWeek } from '../../utils/format'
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

  if (isPending) return (
      <PublicMessage>
        <Loading />
      </PublicMessage>
    )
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
  const bookingUrl = `/centro/${center.slug}/agendar`

  return (
    <div className={page.page}>
      <PublicHeader />

      <ProfileHero
        title={center.name}
        image={<Avatar name={center.name} src={center.image_url} size={180} shape="rounded" framing="full" />}
      >
        {center.description && <p>{center.description}</p>}
        <ProfileChips
          chips={
            week.length
              ? week.map((line) => ({ icon: 'clock' as const, text: line }))
              : [{ icon: 'clock', text: 'Sin horario publicado' }]
          }
        />
        {services.length > 0 && (
          <ButtonLink to={bookingUrl} variant="secondary">
            Agendar hora
          </ButtonLink>
        )}
      </ProfileHero>

      <main className={page.content}>
        <section>
          <h2 className={page.sectionTitle}>
            Servicios <span className={page.count}>{services.length}</span>
          </h2>
          {services.length === 0 && <p className={page.muted}>Este centro todavía no publica servicios.</p>}
          {groupByCategory(services).map(([category, items]) => (
            <div key={category} className={page.group}>
              <h3 className={page.category}>{category}</h3>
              <ul className={page.list}>
                {items.map((service) => (
                  <ServiceCard
                    key={service.id}
                    service={service}
                    detail={`Con ${service.professional_ids.map((id) => professionalName.get(id)).join(', ')}`}
                    bookTo={`${bookingUrl}?servicio=${service.id}`}
                  />
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section>
          <h2 className={page.sectionTitle}>
            Profesionales <span className={page.count}>{professionals.length}</span>
          </h2>
          {professionals.length === 0 && <p className={page.muted}>Este centro todavía no publica su equipo.</p>}
          <ul className={page.list}>
            {professionals.map((professional) => (
              <li key={professional.id} className={styles.professional}>
                <Link to={`/p/${professional.slug}`} className={styles.who}>
                  <Avatar name={professional.name} src={professional.avatar_url} size={64} />
                  <span className={styles.info}>
                    <span className={styles.name}>{professional.name}</span>
                    {professional.specialty && <span className={page.specialty}>{professional.specialty}</span>}
                  </span>
                </Link>
                <p className={page.muted}>
                  {professional.service_ids.map((id) => serviceName.get(id)).join(' · ') || 'Sin servicios publicados'}
                </p>
                <div className={styles.actions}>
                  {professional.service_ids.length > 0 && (
                    <ButtonLink to={`${bookingUrl}?profesional=${professional.id}`} className={styles.small}>
                      Agendar
                    </ButtonLink>
                  )}
                  <ButtonLink to={`/p/${professional.slug}`} variant="secondary" className={styles.small}>
                    Ver perfil
                  </ButtonLink>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {terms && (
          <section>
            <h2 className={page.sectionTitle}>Términos y condiciones</h2>
            <div className={page.card}>
              <p className={styles.termsLead}>Al agendar se te pedirá aceptarlos.</p>
              <TermsText content={terms.content} />
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
