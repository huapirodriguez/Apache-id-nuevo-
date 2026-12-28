import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import ErrorBoundary from './components/ErrorBoundary.tsx';
import { notifySwUpdateAvailable } from './services/appUpdateService.ts';
import './index.css';

// Register PWA Service Worker and ask users to update when a new version is ready
const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    notifySwUpdateAvailable(updateSW);
  },
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return;
    // Check for deployed updates every 60s and whenever the tab becomes visible or back online
    window.setInterval(() => {
      registration.update().catch(() => {});
    }, 60000);

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        registration.update().catch(() => {});
      }
    });

    window.addEventListener('online', () => {
      registration.update().catch(() => {});
    });
  }
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
