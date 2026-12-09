import type { PublicCenter } from '../../api/public'
import Avatar from '../../components/Avatar'
import Option from './Option'
import styles from './BookingPage.module.css'

type Props = { professionals: PublicCenter['professionals']; onChoose: (id: number) => void }

/** Paso: elegir profesional. Si ya se eligió servicio, solo aparecen quienes lo ofrecen. */
export default function ChooseProfessional({ professionals, onChoose }: Props) {
  if (professionals.length === 0) return <p className={styles.muted}>No hay profesionales disponibles para agendar.</p>

  return (
    <ul className={styles.options}>
      {professionals.map((professional) => (
        <Option
          key={professional.id}
          title={professional.name}
          detail={professional.specialty}
          media={<Avatar name={professional.name} src={professional.avatar_url} size={56} />}
          onClick={() => onChoose(professional.id)}
        />
      ))}
    </ul>
  )
}
