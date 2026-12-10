import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { AgendaAppointment } from '../../api/agenda'
import type { Permission } from '../../api/auth'
import { can, useMembership } from '../../auth/permissions'
import { useSession } from '../../auth/session'
import Avatar from '../../components/Avatar'
import RoleBadge from '../../components/RoleBadge'
import { formatDay, formatDayShort, formatTime } from '../../utils/format'
import { today, weekDays } from '../agenda/week'
import { useAgenda } from '../agenda/useAgenda'
import styles from './CenterHomePage.module.css'

const PERMISSION_LABELS: Record<Permission, string> = {
  view_center: 'Ver la información del centro',
  view_own_agenda: 'Ver tu agenda',
  view_center_agenda: 'Ver la agenda de todo el centro',
  view_patient_comments: 'Leer el comentario de los pacientes de otros profesionales',
  manage_own_appointments: 'Agendar, reagendar y cancelar tus citas',
  manage_all_appointments: 'Agendar, reagendar y cancelar citas de cualquier profesional',
  edit_center: 'Editar los datos y el horario del centro',
  manage_services: 'Crear, editar y archivar servicios',
}

/** Cuántas próximas citas se muestran en el inicio; el resto está en la agenda. */
const UPCOMING = 4

/** Inicio de un centro: resumen de la agenda, accesos rápidos según el rol y qué permite ese rol. */
export default function CenterHomePage() {
  const membership = useMembership()
  const { data: session } = useSession()
  const base = `/panel/${membership.center.id}`
  const wholeCenter = can(membership, 'view_center_agenda')
  const seesAgenda = wholeCenter || can(membership, 'view_own_agenda')
  const attends = can(membership, 'view_own_agenda')

  const actions: { to: string; title: string; text: string; icon: ReactNode; show: boolean }[] = [
    {
      to: `${base}/agenda/nueva`,
      title: 'Agendar cita',
      text: 'Para un paciente, en cualquier hora libre.',
      icon: <path d="M12 5v14M5 12h14" />,
      show: can(membership, 'manage_own_appointments'),
    },
    {
      to: `${base}/agenda`,
      title: 'Ver agenda',
      text: wholeCenter ? 'Las citas de todo el centro.' : 'Tus próximas citas.',
      icon: (
        <>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M3 10h18M8 3v4M16 3v4" />
        </>
      ),
      show: seesAgenda,
    },
    {
      to: `${base}/configuracion`,
      title: 'Configurar centro',
      text: 'Datos, servicios, horario y equipo.',
      icon: (
        <>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" />
        </>
      ),
      show: can(membership, 'edit_center'),
    },
    {
      to: `/centro/${membership.center.slug}`,
      title: 'Perfil del centro',
      text: 'Lo que ven los pacientes.',
      icon: (
        <>
          <path d="M3 21h18M5 21V8l7-5 7 5v13" />
          <path d="M10 21v-5h4v5" />
        </>
      ),
      show: true,
    },
    {
      to: `${base}/perfil`,
      title: 'Mi perfil',
      text: 'Tu "Sobre mí" y cómo te ven los pacientes.',
      icon: (
        <>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
        </>
      ),
      show: attends,
    },
  ]

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.date}>{formatDay(today())}</p>
          <h1>Hola, {session?.user.name.split(' ')[0]}</h1>
          <p className={styles.lead}>Esto es lo que pasa en {membership.center.name}.</p>
        </div>
      </header>

      <div className={styles.columns}>
        <div className={styles.main}>
          {seesAgenda && <AgendaSummary centerId={membership.center.id} wholeCenter={wholeCenter} base={base} />}

          <section aria-labelledby="actions-title">
            <h2 id="actions-title" className={styles.sectionTitle}>
              Accesos rápidos
            </h2>
            <ul className={styles.actions}>
              {actions
                .filter((action) => action.show)
                .map((action) => (
                  <li key={action.title}>
                    <Link to={action.to} className={styles.action}>
                      <span className={styles.actionIcon} aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="20" height="20">
                          {action.icon}
                        </svg>
                      </span>
                      <span>
                        <span className={styles.actionTitle}>{action.title}</span>
                        <span className={styles.actionText}>{action.text}</span>
                      </span>
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        </div>

        <aside className={styles.role} aria-labelledby="role-title">
          <h2 id="role-title" className={styles.sectionTitle}>
            Tu rol en el centro
          </h2>
          <RoleBadge role={membership.role} />
          <ul className={styles.permissions}>
            {membership.permissions.map((permission) => (
              <li key={permission}>{PERMISSION_LABELS[permission]}</li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  )
}

/** Cifras de hoy y la semana, y las próximas citas. Usa la misma consulta que la agenda. */
function AgendaSummary({ centerId, wholeCenter, base }: { centerId: number; wholeCenter: boolean; base: string }) {
  const { data, isPending, error } = useAgenda(centerId)
  if (isPending) return <p className={styles.muted}>Cargando agenda…</p>
  if (error) return <p className={styles.muted}>No se pudo cargar la agenda. Recarga la página.</p>

  const day = today()
  const week = new Set(weekDays(0))
  const dayOf = (a: AgendaAppointment) => a.starts_at.slice(0, 10)
  const todayCount = data.filter((a) => dayOf(a) === day).length
  const weekCount = data.filter((a) => week.has(dayOf(a))).length

  return (
    <>
      <div className={styles.stats}>
        <Stat value={todayCount} label={wholeCenter ? 'Citas hoy en el centro' : 'Tus citas hoy'} />
        <Stat value={weekCount} label={wholeCenter ? 'Citas esta semana en el centro' : 'Tus citas esta semana'} />
        <Stat value={data.length} label="Próximas citas en total" />
      </div>

      <section className={styles.upcoming} aria-labelledby="upcoming-title">
        <div className={styles.upcomingHeader}>
          <h2 id="upcoming-title" className={styles.sectionTitle}>
            Próximas citas
          </h2>
          <Link to={`${base}/agenda`} className={styles.link}>
            Ver agenda completa →
          </Link>
        </div>
        {data.length === 0 ? (
          <p className={styles.muted}>No hay citas agendadas desde hoy.</p>
        ) : (
          <ul className={styles.list}>
            {data.slice(0, UPCOMING).map((appointment) => {
              const { weekday, date } = formatDayShort(appointment.starts_at)
              return (
                <li key={appointment.id} className={styles.item}>
                  <span className={styles.when}>
                    <span className={styles.weekday}>{weekday}</span>
                    <span>{date}</span>
                  </span>
                  <span className={styles.time}>{formatTime(appointment.starts_at)}</span>
                  <span className={styles.who}>
                    <span className={styles.patient}>{appointment.patient.name}</span>
                    <span className={styles.service}>{appointment.service}</span>
                  </span>
                  {wholeCenter && (
                    <span className={styles.professional} title={appointment.professional.name}>
                      <Avatar name={appointment.professional.name} src={appointment.professional.avatar_url} size={28} />
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </>
  )
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className={styles.stat}>
      <span className={styles.statValue}>{value}</span>
      <span className={styles.statLabel}>{label}</span>
    </div>
  )
}
