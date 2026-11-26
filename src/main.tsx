import { StrictMode, startTransition } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ConvexProvider, ConvexReactClient } from 'convex/react';
import App from './App';
import { LanguageProvider } from './i18n';
import { installErrorReporting } from './lib/errorReporting';
import './index.css';

const convexUrl = import.meta.env.VITE_CONVEX_URL as string | undefined;
const root = createRoot(document.getElementById('root')!);

if (!convexUrl) {
  root.render(
    <p style={{ padding: 24, fontFamily: 'system-ui' }}>
      Missing <code>VITE_CONVEX_URL</code>. Run <code>npx convex dev</code> to create <code>.env.local</code>.
    </p>,
  );
} else {
  const convex = new ConvexReactClient(convexUrl);
  installErrorReporting(convex);
  // Most pages arrive pre-rendered (scripts/prerender.mjs). Rendering as a
  // transition keeps that HTML on screen until the page's code has downloaded,
  // instead of flashing a blank page in between.
  startTransition(() => root.render(
    <StrictMode>
      <ConvexProvider client={convex}>
        <LanguageProvider>
          <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <App />
          </BrowserRouter>
        </LanguageProvider>
      </ConvexProvider>
    </StrictMode>,
  ));
}
