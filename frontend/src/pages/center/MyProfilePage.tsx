import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { updateProfile } from '../../api/auth'
import { fieldErrors } from '../../api/client'
import { useMembership } from '../../auth/permissions'
import { useSession, useSetSession } from '../../auth/session'
import Avatar from '../../components/Avatar'
import ButtonLink from '../../components/ButtonLink'
import Section from '../../components/Section'
import TextAreaField from '../../components/TextAreaField'
import { notify, notifyError } from '../../utils/toast'
import styles from './MyProfilePage.module.css'

/** Igual que en el backend (BIO_MAX). */
const BIO_MAX = 600

/** Perfil propio de quien atiende: su "Sobre mí" y cómo se ve en el perfil público. */
export default function MyProfilePage() {
  const membership = useMembership()
  const { data: session } = useSession()
  const setSession = useSetSession()
  const [bio, setBio] = useState(session?.user.bio ?? '')

  const save = useMutation({
    mutationFn: () => updateProfile(bio),
    onSuccess: (updated) => {
      setSession(updated)
      setBio(updated.user.bio)
      notify({ kind: 'success', title: 'Perfil actualizado', text: 'Tu "Sobre mí" ya se ve en tu perfil público.' })
    },
    onError: (error) => notifyError(error),
  })

  if (!session) return null
  const { user } = session

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Avatar name={user.name} src={user.avatar_url} size={72} />
        <div className={styles.who}>
          <h1>{user.name}</h1>
          {membership.specialty && <span className={styles.specialty}>{membership.specialty}</span>}
        </div>
        <ButtonLink to={`/p/${user.slug}`} variant="secondary">
          Ver mi perfil público
        </ButtonLink>
      </header>

      <Section
        title="Sobre mí"
        description="Cuéntale a tus pacientes quién eres y cómo trabajas. Se muestra en tu perfil público, en todos los centros donde atiendes."
        onSave={() => save.mutate()}
        state={save}
      >
        <TextAreaField
          label="Tu presentación"
          value={bio}
          onChange={(event) => setBio(event.target.value)}
          maxLength={BIO_MAX}
          rows={6}
          error={fieldErrors(save.error).bio}
        />
      </Section>

      <p className={styles.note}>
        Tu especialidad en {membership.center.name} la define quien administra el centro, porque puedes tener una
        distinta en cada uno.
      </p>
    </div>
  )
}
