import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import axios from 'axios';
import './index.css';
import App from './App.jsx';
import { ThemeProvider } from './ThemeContext';

// ─── Global connectivity tracking ───
// Emit events so any component can react to API failures / successes.
// - Network errors (no response) or 5xx server errors → offline signal
// - 4xx business errors (auth, validation) → NOT offline
axios.interceptors.response.use(
  (response) => {
    window.dispatchEvent(new Event('api-success'));
    return response;
  },
  (error) => {
    const isNetworkError = !error.response;
    const isServerDown = error.response && error.response.status >= 500;
    if (isNetworkError || isServerDown) {
      window.dispatchEvent(new Event('api-failure'));
    }
    return Promise.reject(error);
  }
);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </StrictMode>,
);