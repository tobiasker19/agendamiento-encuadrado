import { useEffect, useState } from 'react'

type Health = { backend: string; database: string }

// Pantalla temporal para comprobar que frontend, backend y base de datos están conectados.
export default function App() {
  const [health, setHealth] = useState<Health | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    fetch('/api/health')
      .then((response) => response.json())
      .then(setHealth)
      .catch(() => setError(true))
  }, [])

  return (
    <main>
      <h1>Agendamiento</h1>
      {error && <p>Backend: sin conexión ❌</p>}
      {!error && !health && <p>Revisando conexión…</p>}
      {health && (
        <>
          <p>Backend: conectado ✅</p>
          <p>Base de datos: {health.database === 'ok' ? 'conectada ✅' : 'sin conexión ❌'}</p>
        </>
      )}
    </main>
  )
}
