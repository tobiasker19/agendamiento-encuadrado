import { Link } from 'react-router'
import Avatar from '../../../components/Avatar'
import type { Professional } from './directory'
import styles from './ProfessionalCard.module.css'

/** Un profesional en la portada. Toda la tarjeta lleva a su perfil, donde se agenda. */
export default function ProfessionalCard({ professional }: { professional: Professional }) {
  return (
    <li>
      <Link to={`/p/${professional.slug}`} className={styles.card}>
        <Avatar name={professional.name} src={professional.avatar_url} size={56} />
        <span className={styles.info}>
          <span className={styles.name}>{professional.name}</span>
          <span className={styles.specialty}>{professional.specialties.join(' · ')}</span>
          <span className={styles.centers}>{professional.centers.join(' · ')}</span>
        </span>
        <span className={styles.arrow} aria-hidden="true">
          →
        </span>
      </Link>
    </li>
  )
}
