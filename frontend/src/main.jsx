import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/lora/400.css'
import '@fontsource/lora/400-italic.css'
import '@fontsource/lora/600.css'
import '@fontsource/lora/700.css'
import '@fontsource/pixelify-sans/400.css'
import '@fontsource/pixelify-sans/500.css'
import './index.css'
import App from './App.jsx'

try {
  document.documentElement.dataset.theme =
    localStorage.getItem('scholartrack-theme') === 'night' ? 'night' : 'day'
} catch {
  document.documentElement.dataset.theme = 'day'
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
