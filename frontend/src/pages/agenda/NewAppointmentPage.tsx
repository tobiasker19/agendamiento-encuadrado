import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { createAppointment } from '../../api/agenda'
import { ApiError } from '../../api/client'
import { getPublicCenter } from '../../api/public'
import { can, useMembership } from '../../auth/permissions'
import Button from '../../components/Button'
import PatientForm from '../../components/PatientForm'
import SelectField from '../../components/SelectField'
import { formatDateTime, formatDuration, formatPrice } from '../../utils/format'
import { EMPTY_PATIENT, toPatient, type PatientDraft } from '../../utils/patient'
import PlatformTimePicker from './PlatformTimePicker'
import { isSlotLost, useRefreshAgenda } from './useAgenda'
import styles from './NewAppointmentPage.module.css'

/**
 * Agendar desde la plataforma: para cuándo, qué servicio, con quién y los datos del paciente.
 * El profesional agenda en su propia agenda (también en sus horas de agenda cerrada); el Administrador, en la de cualquiera.
 */
export default function NewAppointmentPage() {
  const membership = useMembership()
  const centerId = membership.center.id
  const navigate = useNavigate()
  const refresh = useRefreshAgenda(centerId)
  // Los profesionales y servicios son los mismos del perfil público.
  const { data: center, isPending, error } = useQuery({
    queryKey: ['public-center', membership.center.slug],
    queryFn: () => getPublicCenter(membership.center.slug),
  })

  const canBookForOthers = can(membership, 'manage_all_appointments')
  const [professionalId, setProfessionalId] = useState<number | null>(canBookForOthers ? null : membership.id)
  const [serviceId, setServiceId] = useState<number | null>(null)
  const [startsAt, setStartsAt] = useState<string | null>(null)
  const [patient, setPatient] = useState<PatientDraft>(EMPTY_PATIENT)
  const [notice, setNotice] = useState('')

  const booking = useMutation({
    mutationFn: () =>
      createAppointment(centerId, {
        service_id: serviceId!,
        professional_id: professionalId!,
        starts_at: startsAt!,
        patient: toPatient(patient),
      }),
    onSuccess: (appointment) => {
      refresh()
      const notice = `Cita agendada: ${appointment.patient.name}, ${formatDateTime(appointment.starts_at).toLowerCase()}.`
      navigate(`/panel/${centerId}/agenda`, { state: { notice } })
    },
    onError: (error) => {
      // La hora se tomó mientras se llenaban los datos: se vuelve a elegir hora, sin perder lo escrito.
      if (!isSlotLost(error)) return
      setNotice(error.message)
      setStartsAt(null)
      refresh()
    },
  })

  if (isPending) return <p className={styles.muted}>Cargando…</p>
  if (error || !center) return <p className={styles.muted}>No se pudo cargar el centro. Recarga la página.</p>

  // El Administrador elige entre quienes atienden; el Profesional, solo se ve a sí mismo.
  const professionals = center.professionals.filter((p) => p.service_ids.length > 0 && (canBookForOthers || p.id === membership.id))
  const professional = professionals.find((p) => p.id === professionalId)
  const services = professional ? center.services.filter((s) => professional.service_ids.includes(s.id)) : []
  const service = services.find((s) => s.id === serviceId)

  const fieldErrors = booking.error instanceof ApiError ? booking.error.fields : {}
  const formError = booking.error && !isSlotLost(booking.error) && !Object.keys(fieldErrors).length ? booking.error.message : ''

  return (
    <div className={styles.page}>
      <header>
        <Link to={`/panel/${centerId}/agenda`} className={styles.back}>
          ← Volver a la agenda
        </Link>
        <h1>Agendar cita</h1>
        <p className={styles.lead}>
          Desde aquí también puedes usar las horas de agenda cerrada, que los pacientes no ven en el perfil público.
        </p>
      </header>

      <section className={styles.card}>
        <h2>1. Profesional y servicio</h2>
        {professionals.length === 0 ? (
          <p className={styles.muted}>Todavía no ofreces servicios en este centro. La administración los asigna.</p>
        ) : (
          <div className={styles.selects}>
            {canBookForOthers ? (
              <SelectField
                label="Profesional"
                value={professionalId ?? ''}
                onChange={(e) => {
                  setProfessionalId(Number(e.target.value) || null)
                  setServiceId(null)
                  setStartsAt(null)
                }}
              >
                <option value="">Elige un profesional</option>
                {professionals.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {p.specialty && ` · ${p.specialty}`}
                  </option>
                ))}
              </SelectField>
            ) : null}
            <SelectField
              label="Servicio"
              value={serviceId ?? ''}
              disabled={!professional}
              onChange={(e) => {
                setServiceId(Number(e.target.value) || null)
                setStartsAt(null)
              }}
            >
              <option value="">Elige un servicio</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} · {formatDuration(s.duration_minutes)} · {formatPrice(s.price_clp)}
                </option>
              ))}
            </SelectField>
          </div>
        )}
      </section>

      {professional && service && (
        <section className={styles.card}>
          <h2>2. Día y hora</h2>
          {notice && (
            <p className={styles.notice} role="alert">
              {notice}
            </p>
          )}
          {startsAt ? (
            <div className={styles.chosen}>
              <strong>{formatDateTime(startsAt)}</strong>
              <Button variant="link" onClick={() => setStartsAt(null)}>
                Cambiar
              </Button>
            </div>
          ) : (
            <PlatformTimePicker
              centerId={centerId}
              serviceId={service.id}
              professionalId={professional.id}
              onChoose={(value) => {
                setNotice('')
                booking.reset()
                setStartsAt(value)
              }}
            />
          )}
        </section>
      )}

      {startsAt && (
        <section className={styles.card}>
          <h2>3. Datos del paciente</h2>
          <PatientForm
            value={patient}
            onChange={setPatient}
            onSubmit={() => booking.mutate()}
            isPending={booking.isPending}
            fieldErrors={fieldErrors}
            error={formError || (Object.keys(fieldErrors).length ? 'Revisa los datos marcados.' : '')}
            submitLabel="Agendar cita"
          />
        </section>
      )}
    </div>
  )
}
