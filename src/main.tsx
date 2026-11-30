import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { cssReady } from './lib/boot'

// La hoja de estilos se carga sin bloquear la primera pintura (ver vite.config.ts): mientras baja se ve la pantalla
// de carga de index.html. React espera a que esté aplicada para no pintar la página sin estilos.
cssReady().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})

// Panel de rendimiento (fps, cuadros largos, cambios de tamaño). Solo con VITE_PERF_PANEL=1 al compilar: es una
// constante, así que en el build normal este bloque y el módulo del panel no llegan al bundle.
if (import.meta.env.VITE_PERF_PANEL === '1') {
  import('./debug/perfPanel').then((m) => m.mountPerfPanel())
}
