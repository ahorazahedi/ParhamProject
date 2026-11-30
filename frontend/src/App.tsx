import { useEffect, useState } from 'react'
import { getHealth } from './api/client'

type ApiState = 'checking' | 'online' | 'offline'

function App() {
  const [apiState, setApiState] = useState<ApiState>('checking')

  useEffect(() => {
    getHealth()
      .then((health) => setApiState(health.status === 'ok' ? 'online' : 'offline'))
      .catch(() => setApiState('offline'))
  }, [])

  return (
    <main className="app">
      <header className="app-header">
        <h1>Company Dashboard</h1>
        <span className={`api-status api-status--${apiState}`}>API: {apiState}</span>
      </header>
      <section className="app-content">
        <p>Dashboard widgets go here.</p>
      </section>
    </main>
  )
}

export default App
