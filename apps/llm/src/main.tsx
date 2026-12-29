import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource/ibm-plex-mono/500.css'
import './app/styles.css'
import { App } from './app/App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={window.location.pathname.startsWith("/llm/") ? "/llm" : "/"}>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
