import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initializeDesktopBridge } from './desktop/desktopBridge';

// Pages such as /features/incidents/ are real files, so search engines can list them. The app reads its page from the part after #, so copy it there.
if (/^\/(story|features|downloads|docs|open-source)(\/[\w-]+)?\/?$/.test(window.location.pathname) && !window.location.hash) {
  const page = window.location.pathname.replace(/\/$/, '');
  window.history.replaceState(null, '', `${page}/#${page}`);
}

async function bootstrap() {
  await initializeDesktopBridge().catch(() => undefined);
  createRoot(document.getElementById('root')!).render(<App />);
}

void bootstrap();
