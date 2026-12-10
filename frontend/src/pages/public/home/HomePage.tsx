import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { getPublicCenters } from '../../../api/public'
import { useSession } from '../../../auth/session'
import Avatar from '../../../components/Avatar'
import Button from '../../../components/Button'
import ButtonLink from '../../../components/ButtonLink'
import Loading from '../../../components/Loading'
import Logo from '../../../components/Logo'
import PublicHeader from '../../../components/PublicHeader'
import CenterCard from './CenterCard'
import { filterCenters, filterProfessionals, hasFilters, NO_FILTERS, type Filters } from './directory'
import HomeFilters from './HomeFilters'
import styles from './HomePage.module.css'
import HowItWorks from './HowItWorks'
import ProfessionalCard from './ProfessionalCard'

/** Sin filtros se muestran algunos profesionales; el resto con "Ver todos", para no saturar la portada. */
const PROFESSIONALS_PREVIEW = 6

/**
 * Portada: la aplicación tiene dos públicos y cada uno tiene su camino.
 * Pacientes buscan un centro o un profesional para agendar; integrantes de un centro ingresan a la plataforma.
 */
export default function HomePage() {
  const { data: session } = useSession()
  const { data, isPending, error } = useQuery({ queryKey: ['public-centers'], queryFn: getPublicCenters })
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [showAll, setShowAll] = useState(false)

  const centers = data?.centers ?? []
  const allProfessionals = filterProfessionals(centers, NO_FILTERS)
  const foundCenters = filterCenters(centers, filters)
  const foundProfessionals = filterProfessionals(centers, filters)
  const filtering = hasFilters(filters)
  const visibleProfessionals =
    filtering || showAll ? foundProfessionals : foundProfessionals.slice(0, PROFESSIONALS_PREVIEW)

  // Con sesión iniciada, el acceso lleva directo al panel.
  const platform = session ? { to: '/panel', label: 'Ir al panel' } : { to: '/login', label: 'Ingresar' }
  // Ilustraciones a los lados del título: dos por lado.
  const floating = allProfessionals.filter((p) => p.avatar_url).slice(0, 4)

  return (
    <div className={styles.page}>
      <PublicHeader>
        <ButtonLink to={platform.to}>{platform.label}</ButtonLink>
      </PublicHeader>

      <section className={styles.hero}>
        {floating.map((professional, index) => (
          <span key={professional.slug} className={`${styles.floating} ${styles[`floating${index}`]}`}>
            <Avatar name={professional.name} src={professional.avatar_url} size={index % 2 ? 76 : 96} framing="full" />
          </span>
        ))}
        <h1 className={styles.title}>Agenda tu hora en minutos</h1>
        <p className={styles.lead}>Elige el centro, el servicio y con quién quieres atenderte. No necesitas crear una cuenta.</p>
      </section>

      <main className={styles.content}>
        <HowItWorks />

        <section className={styles.directory} aria-labelledby="directory-title">
          <h2 id="directory-title" className={styles.sectionTitle}>
            Encuentra tu hora
          </h2>
          {isPending && (
            <p className={styles.muted}>
              <Loading label="Cargando centros…" />
            </p>
          )}
          {error && <p className={styles.muted}>No se pudieron cargar los centros. Intenta de nuevo en unos minutos.</p>}
          {data && (
            <>
              <HomeFilters centers={centers} filters={filters} onChange={setFilters} />

              {foundCenters.length === 0 && foundProfessionals.length === 0 && (
                <p className={styles.empty}>No encontramos centros ni profesionales con estos filtros.</p>
              )}

              {foundCenters.length > 0 && (
                <div>
                  <h3 className={styles.listTitle}>
                    Centros <span className={styles.count}>{foundCenters.length}</span>
                  </h3>
                  <ul className={styles.centers}>
                    {foundCenters.map((center) => (
                      <CenterCard key={center.slug} center={center} />
                    ))}
                  </ul>
                </div>
              )}

              {foundProfessionals.length > 0 && (
                <div>
                  <h3 className={styles.listTitle}>
                    Profesionales <span className={styles.count}>{foundProfessionals.length}</span>
                  </h3>
                  <ul className={styles.professionals}>
                    {visibleProfessionals.map((professional) => (
                      <ProfessionalCard key={professional.slug} professional={professional} />
                    ))}
                  </ul>
                  {visibleProfessionals.length < foundProfessionals.length && (
                    <Button variant="secondary" className={styles.more} onClick={() => setShowAll(true)}>
                      Ver los {foundProfessionals.length} profesionales
                    </Button>
                  )}
                </div>
              )}
            </>
          )}
        </section>

        <section className={styles.team}>
          <div>
            <h2 className={styles.teamTitle}>¿Trabajas en un centro?</h2>
            <p className={styles.muted}>Revisa tu agenda, gestiona tus citas y, si administras, configura el centro.</p>
          </div>
          <ButtonLink to={platform.to}>
            {session ? 'Ir al panel' : 'Ingresar a la plataforma'}
          </ButtonLink>
        </section>
      </main>

      <footer className={styles.footer}>
        <Logo />
        <span>Agenda en centros de salud, sin crear cuenta.</span>
      </footer>
    </div>
  )
}
