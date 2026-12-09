import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { ApiError } from '../../api/client'
import { bookAppointment, getPublicCenter, type BookingInput, type PublicCenter } from '../../api/public'
import PatientForm from '../../components/PatientForm'
import PublicHeader from '../../components/PublicHeader'
import { EMPTY_PATIENT, toPatient, type PatientDraft } from '../../utils/patient'
import BookingSuccess from './BookingSuccess'
import BookingSummary from './BookingSummary'
import ChooseProfessional from './ChooseProfessional'
import ChooseService from './ChooseService'
import ChooseTime from './ChooseTime'
import Steps from './Steps'
import TermsAcceptance from './TermsAcceptance'
import { useBookingFlow } from './useBookingFlow'
import styles from './BookingPage.module.css'

const TITLES = {
  service: 'Elige el servicio',
  professional: 'Elige con quién atenderte',
  time: 'Elige día y hora',
  patient: 'Completa tus datos',
}

/** Agendar una hora en un centro, sin iniciar sesión. Carga el centro y luego muestra el flujo. */
export default function BookingPage() {
  const { slug = '' } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { data, isPending, error } = useQuery({
    queryKey: ['public-center', slug],
    queryFn: () => getPublicCenter(slug),
  })

  // Si se llegó por una URL antigua (el centro cambió de nombre), se muestra la actual.
  useEffect(() => {
    if (data && data.center.slug !== slug) {
      navigate(`/centro/${data.center.slug}/agendar?${searchParams}`, { replace: true })
    }
  }, [data, slug, searchParams, navigate])

  if (isPending) return <Shell>Cargando…</Shell>
  if (error) return <Shell>No se pudo cargar el centro. Intenta de nuevo en unos minutos.</Shell>
  if (!data) return <Shell>No encontramos este centro. Revisa que la dirección esté bien escrita.</Shell>

  return (
    <BookingFlow
      center={data}
      serviceId={numberParam(searchParams.get('servicio'))}
      professionalId={numberParam(searchParams.get('profesional'))}
    />
  )
}

type FlowProps = { center: PublicCenter; serviceId: number | null; professionalId: number | null }

function BookingFlow({ center, serviceId, professionalId }: FlowProps) {
  const slug = center.center.slug
  const flow = useBookingFlow(center, serviceId, professionalId)
  const queryClient = useQueryClient()
  const [patient, setPatient] = useState<PatientDraft>(EMPTY_PATIENT)
  const [notice, setNotice] = useState('')
  // Se guarda qué versión se aceptó: si el centro cambia sus TyC, la casilla se desmarca sola.
  const [acceptedTermsId, setAcceptedTermsId] = useState<number | null>(null)
  const terms = center.terms

  const booking = useMutation({
    mutationFn: (input: BookingInput) => bookAppointment(slug, input),
    onError: (error) => {
      // El centro cambió sus TyC mientras se agendaba: se cargan los nuevos para leerlos y aceptarlos.
      if (error instanceof ApiError && error.code === 'terms_changed') {
        queryClient.invalidateQueries({ queryKey: ['public-center'] })
        return
      }
      // La hora ya no está libre (otra persona la tomó): se vuelve a elegir hora, sin perder los datos escritos.
      const slotLost = error instanceof ApiError && (error.status === 409 || (error.status === 400 && !hasFields(error)))
      if (!slotLost) return
      setNotice(error.message)
      flow.change('time')
      queryClient.invalidateQueries({ queryKey: ['availability', slug] })
    },
  })

  if (booking.data) {
    return (
      <Page center={center}>
        <BookingSuccess booking={booking.data} slug={slug} />
      </Page>
    )
  }

  const { step, service, professional, startsAt } = flow
  const fieldErrors = booking.error instanceof ApiError ? booking.error.fields : {}
  const formError = booking.error && !booking.isPending && step === 'patient' ? formErrorMessage(booking.error) : ''

  function submit() {
    if (!service || !professional || !startsAt) return
    booking.mutate({
      service_id: service.id,
      professional_id: professional.id,
      starts_at: startsAt,
      patient: toPatient(patient),
      terms_id: terms && acceptedTermsId === terms.id ? terms.id : undefined,
    })
  }

  const isFirstStep = flow.order.indexOf(step) === 0 && !service && !professional

  return (
    <Page center={center}>
      <div className={styles.layout}>
        <section className={styles.main}>
          <Steps order={flow.order} current={step} />
          <h1 className={styles.title}>{TITLES[step]}</h1>

          {isFirstStep && (
            <div className={styles.startWith} role="group" aria-label="Por dónde empezar">
              <button type="button" aria-pressed={flow.start === 'service'} onClick={() => flow.startWith('service')}>
                Por servicio
              </button>
              <button type="button" aria-pressed={flow.start === 'professional'} onClick={() => flow.startWith('professional')}>
                Por profesional
              </button>
            </div>
          )}

          {step === 'service' && <ChooseService services={flow.services} onChoose={flow.chooseService} />}
          {step === 'professional' && (
            <ChooseProfessional professionals={flow.professionals} onChoose={flow.chooseProfessional} />
          )}
          {step === 'time' && service && professional && (
            <ChooseTime
              slug={slug}
              serviceId={service.id}
              professionalId={professional.id}
              notice={notice}
              onChoose={(value) => {
                setNotice('')
                booking.reset()
                flow.chooseTime(value)
              }}
            />
          )}
          {step === 'patient' && (
            <PatientForm
              value={patient}
              onChange={setPatient}
              onSubmit={submit}
              isPending={booking.isPending}
              fieldErrors={fieldErrors}
              error={formError}
              commentNote="El comentario solo lo ve tu profesional y la administración del centro."
            >
              {terms && (
                <TermsAcceptance
                  content={terms.content}
                  accepted={acceptedTermsId === terms.id}
                  onChange={(accepted) => setAcceptedTermsId(accepted ? terms.id : null)}
                  error={fieldErrors.terms}
                />
              )}
            </PatientForm>
          )}
        </section>

        <BookingSummary service={service} professional={professional} startsAt={startsAt} onChange={flow.change} />
      </div>
    </Page>
  )
}

function hasFields(error: ApiError): boolean {
  return Object.keys(error.fields).length > 0
}

/** Mensaje general del formulario. Los errores de cada campo se muestran junto a él. */
function formErrorMessage(error: Error): string {
  if (error instanceof ApiError && hasFields(error)) return 'Revisa los datos marcados.'
  return error.message
}

function numberParam(value: string | null): number | null {
  const number = Number(value)
  return value && Number.isInteger(number) ? number : null
}

function Page({ center, children }: { center: PublicCenter; children: ReactNode }) {
  return (
    <div className={styles.page}>
      <PublicHeader>
        <Link to={`/centro/${center.center.slug}`} className={styles.back}>
          {center.center.name}
        </Link>
      </PublicHeader>
      <main className={styles.content}>{children}</main>
    </div>
  )
}

/** Marco simple para los estados de carga, error y "no existe". */
function Shell({ children }: { children: ReactNode }) {
  return (
    <div className={styles.page}>
      <PublicHeader />
      <main className={styles.message}>
        <p>{children}</p>
        <Link to="/">Ir al inicio</Link>
      </main>
    </div>
  )
}
