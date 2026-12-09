import styles from './AgendaPreview.module.css'

// Datos de muestra solo para la ilustración del login: no son citas reales.
const ROWS = [
  { time: '09:00', patient: 'Josefa M.', service: 'Medicina general', tone: 'primary' },
  { time: '10:30', patient: 'Benjamín C.', service: 'Psicología', tone: 'success' },
  { time: '12:00', patient: 'Antonia R.', service: 'Kinesiología', tone: 'brand' },
] as const

/** Vista previa decorativa de la agenda, en el panel de marca del login. */
export default function AgendaPreview() {
  return (
    <div className={styles.preview} aria-hidden="true">
      <div className={styles.card}>
        <p className={styles.title}>Agenda de hoy</p>
        <ul className={styles.rows}>
          {ROWS.map((row) => (
            <li key={row.time} className={`${styles.row} ${styles[row.tone]}`}>
              <span className={styles.time}>{row.time}</span>
              <span>
                <span className={styles.patient}>{row.patient}</span>
                <span className={styles.service}>{row.service}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className={styles.chip}>
        <span className={styles.check}>✓</span>
        <span>
          <span className={styles.chipTitle}>Cita agendada</span>
          <span className={styles.chipText}>Mañana, 11:00</span>
        </span>
      </div>
    </div>
  )
}
