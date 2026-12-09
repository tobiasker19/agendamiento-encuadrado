import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { getPublicProfessional } from '../../api/public'
import Avatar from '../../components/Avatar'
import ButtonLink from '../../components/ButtonLink'
import ProfileHero from '../../components/ProfileHero'
import PublicHeader from '../../components/PublicHeader'
import PublicMessage from '../../components/PublicMessage'
import ServiceCard from '../../components/ServiceCard'
import { formatDuration } from '../../utils/format'
import page from './PublicPage.module.css'
import styles from './ProfessionalProfilePage.module.css'

/** ["A", "B", "C"] → "A, B y C". */
const list = new Intl.ListFormat('es', { type: 'conjunction' })

/** Perfil público de un profesional: quién es, qué ofrece en cada centro donde atiende y dónde trabaja. */
export default function ProfessionalProfilePage() {
  const { slug = '' } = useParams()
  const { data, isPending, error } = useQuery({
    queryKey: ['public-professional', slug],
    queryFn: () => getPublicProfessional(slug),
  })

  if (isPending) return <PublicMessage>Cargando…</PublicMessage>
  if (error) return <PublicMessage>No se pudo cargar el perfil. Intenta de nuevo en unos minutos.</PublicMessage>
  if (!data) {
    return (
      <PublicMessage>
        <h1>No encontramos a este profesional</h1>
        <p>Revisa que la dirección esté bien escrita.</p>
      </PublicMessage>
    )
  }

  const { professional, centers } = data
  // Sin repetir: Felipe es kinesiólogo en un centro y kinesiólogo deportivo en otro.
  const specialties = [...new Set(centers.map((c) => c.specialty).filter(Boolean))]
  const bookable = centers.filter((c) => c.services.length > 0)
  const bookingUrl = (center: (typeof centers)[number]) => `/centro/${center.slug}/agendar?profesional=${center.professional_id}`

  return (
    <div className={page.page}>
      <PublicHeader />

      <ProfileHero
        title={professional.name}
        image={<Avatar name={professional.name} src={professional.avatar_url} size={220} shape="rounded" framing="full" />}
      >
        {specialties.length > 0 && <p className={`${page.specialty} ${styles.specialties}`}>{specialties.join(' · ')}</p>}
        <p className={page.lead}>Atiende en {list.format(centers.map((c) => c.name))}.</p>
        {/* Si atiende en un solo centro, el botón lleva directo; si no, se elige el centro más abajo. */}
        {bookable.length === 1 && (
          <ButtonLink to={bookingUrl(bookable[0])} className={styles.bookButton}>
            Agendar hora
          </ButtonLink>
        )}
      </ProfileHero>

      <main className={page.content}>
        <section>
          <h2>Agenda tu hora</h2>
          {bookable.length === 0 && <p className={page.muted}>Todavía no publica servicios para agendar.</p>}
          {bookable.map((center) => (
            <div key={center.slug} className={page.group}>
              <h3 className={page.category}>{center.name}</h3>
              <ul className={page.list}>
                {center.services.map((service) => (
                  <ServiceCard
                    key={service.id}
                    service={service}
                    detail={`${formatDuration(service.duration_minutes)}${service.category ? ` · ${service.category}` : ''}`}
                    bookTo={`${bookingUrl(center)}&servicio=${service.id}`}
                  />
                ))}
              </ul>
            </div>
          ))}
        </section>

        {professional.bio && (
          <section>
            <h2>Sobre mí</h2>
            <p className={styles.bio}>{professional.bio}</p>
          </section>
        )}

        <section>
          <h2>Trabaja en</h2>
          <ul className={page.list}>
            {centers.map((center) => (
              <li key={center.slug}>
                <Link to={`/centro/${center.slug}`} className={styles.center}>
                  <Avatar name={center.name} src={center.image_url} size={56} shape="rounded" framing="full" />
                  <span>
                    <strong>{center.name}</strong>
                    {center.specialty && <span className={page.specialty}>{center.specialty}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  )
}
