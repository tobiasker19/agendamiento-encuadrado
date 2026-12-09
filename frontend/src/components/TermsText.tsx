import styles from './TermsText.module.css'

/** Texto de los términos y condiciones, respetando los párrafos que escribió el centro. */
export default function TermsText({ content }: { content: string }) {
  return <div className={styles.text}>{content}</div>
}
