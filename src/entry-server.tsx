/*
 * Build-time renderer: turns one page of the site into HTML, so search engines
 * and link previews (WhatsApp, Facebook…) see real content without running
 * JavaScript. scripts/prerender.mjs calls render() for every public page after
 * `vite build`; the browser then replaces this HTML with the live app.
 *
 * Pages are rendered in English. Anything that comes from the database
 * (news from Admin, testimonials, gallery, jobs) shows its loading state here
 * and fills in once the live app takes over.
 */
import { PassThrough } from 'node:stream';
import { renderToPipeableStream } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { ConvexProvider, ConvexReactClient } from 'convex/react';
import App from './App';
import { LanguageProvider, PageHeadContext, type PageHead } from './i18n';

/** A connection that never opens: database queries stay "loading" and nothing goes over the network. */
class OfflineSocket {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSING = 2;
  static readonly CLOSED = 3;
  readyState = 0;
  send() {}
  close() {}
  addEventListener() {}
  removeEventListener() {}
}

export function render(url: string): Promise<{ html: string; head: PageHead }> {
  const convex = new ConvexReactClient('https://prerender.convex.cloud', {
    webSocketConstructor: OfflineSocket as unknown as typeof WebSocket,
    unsavedChangesWarning: false,
  });
  const head: PageHead = {};
  return new Promise((resolve, reject) => {
    const stream = renderToPipeableStream(
      <ConvexProvider client={convex}>
        <LanguageProvider initial="en">
          <PageHeadContext.Provider value={head}>
            <StaticRouter location={url}>
              <App />
            </StaticRouter>
          </PageHeadContext.Provider>
        </LanguageProvider>
      </ConvexProvider>,
      {
        onAllReady() {
          const out = new PassThrough();
          let html = '';
          out.on('data', (chunk) => (html += chunk));
          out.on('end', () => {
            void convex.close();
            resolve({ html, head });
          });
          stream.pipe(out);
        },
        onShellError: reject,
        onError: reject,
      },
    );
  });
}

/** News articles written as files in content/news/ — pre-rendered like the other pages. */
export { fileArticles } from './data/newsFiles';
