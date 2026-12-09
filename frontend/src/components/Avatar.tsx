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

/** Siempre el mismo color para el mismo nombre. */
function colorFor(name: string): string {
  let hash = 0
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return COLORS[hash % COLORS.length]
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
      style={{ width: size, height: size, fontSize: size * 0.38, background: src ? undefined : colorFor(name) }}
      aria-hidden="true"
    >
      {src ? <img src={src} alt="" loading="lazy" className={styles[framing]} /> : initials(name)}
    </span>
  )
}
