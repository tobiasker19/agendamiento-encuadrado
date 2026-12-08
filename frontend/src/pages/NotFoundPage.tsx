import { Link } from 'react-router'

export default function NotFoundPage() {
  return (
    <main style={{ maxWidth: '32rem', margin: '4rem auto', padding: '0 1.5rem' }}>
      <h1>Página no encontrada</h1>
      <p>La dirección que buscas no existe.</p>
      <Link to="/panel">Volver al panel</Link>
    </main>
  )
}
