import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { ThemeProvider } from './ThemeContext' // <-- IMPORTED HERE

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>  {/* <-- ADDED PROVIDER */}
      <App />
    </ThemeProvider>
  </StrictMode>,
)