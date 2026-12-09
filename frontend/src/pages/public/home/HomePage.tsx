import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { getPublicCenters, type CenterSummary } from '../../api/public'
import { useSession } from '../../auth/session'
import Avatar from '../../components/Avatar'
import ButtonLink from '../../components/ButtonLink'
import PublicHeader from '../../components/PublicHeader'
import styles from './HomePage.module.css'

/**
 * Portada: la aplicación tiene dos públicos y cada uno tiene su camino.
 * Pacientes eligen un centro para agendar; integrantes de un centro ingresan a la plataforma.
 */
export default function HomePage() {
  const { data: session } = useSession()
  const { data, isPending, error } = useQuery({ queryKey: ['public-centers'], queryFn: getPublicCenters })
  // Con sesión iniciada, el acceso lleva directo al panel.
  const platform = session ? { to: '/panel', label: 'Ir al panel' } : { to: '/login', label: 'Ingresar' }

  return (
    <div className={styles.page}>
      <PublicHeader>
        <ButtonLink to={platform.to} variant="secondary">
          {platform.label}
        </ButtonLink>
      </PublicHeader>

      <section className={styles.hero}>
        <h1 className={styles.title}>Agenda tu hora en minutos</h1>
        <p className={styles.lead}>Elige el centro, el servicio y con quién quieres atenderte. No necesitas crear una cuenta.</p>
      </section>

      <main className={styles.content}>
        <section aria-label="Centros">
          {isPending && <p className={styles.notice}>Cargando centros…</p>}
          {error && <p className={styles.notice}>No se pudieron cargar los centros. Intenta de nuevo en unos minutos.</p>}
          {data && (
            <ul className={styles.centers}>
              {data.centers.map((center) => (
                <CenterCard key={center.slug} center={center} />
              ))}
            </ul>
          )}
        </section>

        <section className={styles.team}>
          <div>
            <h2 className={styles.sectionTitle}>¿Trabajas en un centro?</h2>
            <p className={styles.muted}>Revisa tu agenda, gestiona tus citas y, si administras, configura el centro.</p>
          </div>
          <ButtonLink to={platform.to}>{session ? 'Ir al panel' : 'Ingresar a la plataforma'}</ButtonLink>
        </section>
      </main>
    </div>
  )
}

function CenterCard({ center }: { center: CenterSummary }) {
  return (
    <li className={styles.card}>
      <Avatar name={center.name} src={center.image_url} size={112} shape="rounded" framing="full" />
      <div className={styles.cardBody}>
        <h3 className={styles.centerName}>{center.name}</h3>
        {center.description && <p className={styles.description}>{center.description}</p>}
        {/* Quienes atienden: cada foto lleva al perfil del profesional. */}
        <ul className={styles.professionals} aria-label={`Profesionales de ${center.name}`}>
          {center.professionals.map((professional) => (
            <li key={professional.slug}>
              <Link
                to={`/p/${professional.slug}`}
                className={styles.professional}
                title={professional.name}
                aria-label={`Perfil de ${professional.name}`}
              >
                <Avatar name={professional.name} src={professional.avatar_url} size={36} />
              </Link>
            </li>
          ))}
        </ul>
        <ButtonLink to={`/centro/${center.slug}`} className={styles.cta}>
          Ver centro y agendar
        </ButtonLink>
      </div>
    </li>
  )
}
