import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { registerPwa } from './lib/pwa'
import App from './App.tsx'

registerPwa()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
