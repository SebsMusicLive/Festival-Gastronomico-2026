// En main.tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import Resultados from './Resultados';
import './index.css';

const isResultados = window.location.pathname === '/resultados';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isResultados ? (
      <Resultados onBack={() => (window.location.href = '/')} />
    ) : (
      <App />
    )}
  </StrictMode>
);