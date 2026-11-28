import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Google Maps Platform Quota & Auth Error listener
// Source: Google Maps Platform Code Assist
(window as any).__gmpMapsFailed = false;
(window as any).__gmpQuotaExceeded = false;

(window as any).gm_authFailure = () => {
  (window as any).__gmpMapsFailed = true;
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded', { detail: { reason: 'auth_failure' } }));
};

const origError = console.error;
console.error = (...args: unknown[]) => {
  origError.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  const isQuota = msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError');
  const isAuthOrConfig =
    msg.includes('RefererNotAllowedMapError') ||
    msg.includes('InvalidKeyMapError') ||
    msg.includes('ApiNotActivatedMapError') ||
    msg.includes('BillingNotEnabledMapError') ||
    msg.includes('ExpiredKeyMapError') ||
    msg.includes('MissingKeyMapError');

  if (isQuota) {
    (window as any).__gmpQuotaExceeded = true;
    (window as any).__gmpMapsFailed = true;
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded', { detail: { reason: 'quota' } }));
  } else if (isAuthOrConfig) {
    (window as any).__gmpMapsFailed = true;
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded', { detail: { reason: 'auth_config' } }));
  }
};

createRoot(document.getElementById('root')!).render(<App />);

