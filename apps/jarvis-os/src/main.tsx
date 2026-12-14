import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {installOfflineBackend} from './lib/offlineBackend';
import {startRealSatelliteEngine} from './lib/realSatellites';

// Tier 0: Offline Sovereign Backend — intercepts all /api/* requests and
// serves them entirely in-browser. Zero API keys, zero external services.
installOfflineBackend();

// Tier 0.5: LIVE satellite engine — real NORAD TLEs + SGP4 + NOAA space weather (keyless).
startRealSatelliteEngine();

// Tier 1: Maps JavaScript API & Map Loading Level Quota Defense
(window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};
const origError = console.error;
console.error = (...args: unknown[]) => {
  origError.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
};

createRoot(document.getElementById('root')!).render(<App />);
