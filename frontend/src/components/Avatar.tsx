import styles from './Avatar.module.css'

type Props = {
  name: string
  /** Ruta de la ilustración. Si no hay, se muestran las iniciales. */
  src?: string
  size?: number
  /** Personas en círculo; centros en cuadrado redondeado. */
  shape?: 'circle' | 'rounded'
  /** 'face': acerca la imagen a la cara, para tamaños chicos. 'full': la ilustración completa. */
  framing?: 'face' | 'full'
}

const COLORS = ['#1915d1', '#f15f51', '#2a9d8f', '#7b61ff', '#d97706', '#5b8def']

/**
 * Fondo "aurora" para quien no tiene ilustración: tres colores de la paleta que se funden.
 * Siempre la misma combinación para el mismo nombre, y distinta entre personas.
 */
function auroraFor(name: string): string {
  let hash = 0
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  const pick = (offset: number) => COLORS[offset % COLORS.length]
  // El segundo color depende de otra parte del hash y nunca es igual al primero: 30 combinaciones.
  const shift = 1 + ((hash >>> 8) % (COLORS.length - 1))
  const [base, glow, accent] = [pick(hash), pick(hash + shift), pick(hash + shift + 1)]
  return [
    `radial-gradient(circle at 20% 15%, ${glow} 0%, transparent 60%)`,
    `radial-gradient(circle at 85% 90%, ${accent} 0%, transparent 55%)`,
    base,
  ].join(', ')
}

/** "Camila Rojas" → "CR". "Clínica Kinésica Ñuñoa" → "CK". */
function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('')
}

/** Ilustración de una persona o un centro. Es decorativa: el nombre siempre aparece al lado. */
export default function Avatar({ name, src, size = 40, shape = 'circle', framing = 'face' }: Props) {
  return (
    <span
      className={`${styles.avatar} ${styles[shape]}`}
      style={{ width: size, height: size, fontSize: size * 0.38, background: src ? undefined : auroraFor(name) }}
      aria-hidden="true"
    >
      {src ? <img src={src} alt="" loading="lazy" className={styles[framing]} /> : initials(name)}
    </span>
  )
}
