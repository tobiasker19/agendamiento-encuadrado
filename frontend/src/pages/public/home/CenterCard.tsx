import { Link } from 'react-router'
import type { CenterSummary } from '../../../api/public'
import Avatar from '../../../components/Avatar'
import ButtonLink from '../../../components/ButtonLink'
import styles from './CenterCard.module.css'

/** Un centro en la portada: ilustración, adelanto de la descripción y quienes atienden. */
export default function CenterCard({ center }: { center: CenterSummary }) {
  return (
    <li className={styles.card}>
      <Avatar name={center.name} src={center.image_url} size={104} shape="rounded" framing="full" />
      <div className={styles.body}>
        <h3 className={styles.name}>{center.name}</h3>
        {center.description && <p className={styles.description}>{center.description}</p>}
        {/* Cada foto lleva al perfil del profesional. */}
        <ul className={styles.faces} aria-label={`Profesionales de ${center.name}`}>
          {center.professionals.map((professional) => (
            <li key={professional.slug}>
              <Link
                to={`/p/${professional.slug}`}
                className={styles.face}
                title={professional.name}
                aria-label={`Perfil de ${professional.name}`}
              >
                <Avatar name={professional.name} src={professional.avatar_url} size={34} />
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
