// Runs after `vite build` (see "build:web" in package.json). For every public
// page it writes dist/<page>.html containing the page's HTML, its own
// title and description, and link-preview tags (WhatsApp, Facebook, LinkedIn…).
// It also writes sitemap.xml, robots.txt, and app.html: the plain app that
// any other address (Admin, unknown pages) is served.
//
// The site's address comes from SITE_URL, or on Vercel from the production
// domain Vercel provides. Without one, pages are still pre-rendered but the
// sitemap and absolute link-preview URLs are skipped.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { loadEnv } from 'vite';
import { ConvexHttpClient } from 'convex/browser';
import { anyApi } from 'convex/server';

const DIST = 'dist';
const env = { ...loadEnv('production', process.cwd(), ''), ...process.env };
const vercelDomain = env.VERCEL_PROJECT_PRODUCTION_URL;
const siteUrl = (env.SITE_URL || (vercelDomain ? `https://${vercelDomain}` : '')).replace(/\/$/, '');

/** Public pages, in sitemap order. Gallery is pre-rendered but left out of the sitemap: it can be empty. */
const PAGES = ['/', '/services', '/start-a-farm', '/calculator', '/training', '/careers', '/news', '/contact', '/faq', '/gallery', '/credits'];
const NOT_IN_SITEMAP = new Set(['/gallery', '/credits']);

const { render, fileArticles } = await import(`../dist-ssr/entry-server.js`);
const template = readFileSync(`${DIST}/index.html`, 'utf8');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const absolute = (path) => `${siteUrl}${path}`;
const frUrl = (path) => absolute(`${path === '/' ? '/' : path}?lang=fr`);

/*
 * The pre-rendered HTML is in English. A visitor whose language is French (same
 * rules as initialLang() in src/i18n/index.tsx) gets it removed before it shows,
 * so they never see an English flash; the app then draws the French page.
 */
const LANGUAGE_GUARD = `<script>(function(){try{var q=new URLSearchParams(location.search).get('lang'),s=localStorage.getItem('poultryfarm:lang'),l=q==='en'||q==='fr'?q:s==='en'||s==='fr'?s:(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language]).some(function(x){return x&&x.toLowerCase().indexOf('fr')===0})?'fr':'en';if(l!=='en')document.getElementById('root').innerHTML=''}catch(e){}})()</script>`;

function headTags(path, { title, description }) {
  const tags = [
    `<meta property="og:type" content="${path.startsWith('/news/') ? 'article' : 'website'}" />`,
    `<meta property="og:site_name" content="PoultryPath" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:locale" content="en_GB" />`,
    `<meta property="og:locale:alternate" content="fr_FR" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ];
  if (siteUrl) {
    tags.push(
      `<link rel="canonical" href="${absolute(path)}" />`,
      `<link rel="alternate" hreflang="en" href="${absolute(path)}" />`,
      `<link rel="alternate" hreflang="fr" href="${frUrl(path)}" />`,
      `<link rel="alternate" hreflang="x-default" href="${absolute(path)}" />`,
      `<meta property="og:url" content="${absolute(path)}" />`,
      `<meta property="og:image" content="${absolute('/images/hero/home-1200.jpg')}" />`,
      `<meta property="og:image:width" content="1200" />`,
      `<meta property="og:image:height" content="795" />`,
    );
  }
  return tags.join('\n    ');
}

function page(path, head, body = '') {
  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(head.title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(head.description)}$2`)
    .replace('</head>', `  ${headTags(path, head)}\n  </head>`);
  if (body) html = html.replace('<div id="root"></div>', `<div id="root">${body}</div>${LANGUAGE_GUARD}`);
  // services.html is served at /services ("cleanUrls" in vercel.json; Netlify and `vite preview` do the same).
  const file = path === '/' ? `${DIST}/index.html` : `${DIST}${path}.html`;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

// The plain app, for every address that isn't pre-rendered (see vercel.json and public/_redirects).
writeFileSync(`${DIST}/app.html`, template);

const sitemap = [];
for (const path of PAGES) {
  const { html, head } = await render(path);
  page(path, head, html);
  if (!NOT_IN_SITEMAP.has(path)) sitemap.push({ path });
}
for (const a of fileArticles) {
  const path = `/news/${a.id}`;
  const { html, head } = await render(path);
  page(path, head, html);
  sitemap.push({ path, lastmod: new Date(a.publishedAt).toISOString().slice(0, 10) });
}

// Articles written in Admin live in the database. Their pages get the right
// title, description and link preview; the article itself loads in the browser.
const convexUrl = env.VITE_CONVEX_URL || env.CONVEX_URL;
let fromAdmin = 0;
if (convexUrl) {
  try {
    const articles = await new ConvexHttpClient(convexUrl).query(anyApi.news.listPublished, {});
    for (const a of articles) {
      // Skip copies of articles that also exist as files (same id or same title).
      if (fileArticles.some((f) => f.id === a.id || f.titleEn === a.titleEn)) continue;
      const path = `/news/${a.id}`;
      page(path, { title: `${a.titleEn} | PoultryPath`, description: a.summaryEn || a.titleEn });
      sitemap.push({ path, lastmod: new Date(a.publishedAt).toISOString().slice(0, 10) });
      fromAdmin++;
    }
  } catch (err) {
    console.warn(`[prerender] couldn't load news from the database, skipping those pages: ${err.message}`);
  }
}

const robots = ['User-agent: *', 'Allow: /', 'Disallow: /admin'];
if (siteUrl) {
  const urls = sitemap.map(({ path, lastmod }) =>
    [
      '  <url>',
      `    <loc>${esc(absolute(path))}</loc>`,
      `    <xhtml:link rel="alternate" hreflang="en" href="${esc(absolute(path))}"/>`,
      `    <xhtml:link rel="alternate" hreflang="fr" href="${esc(frUrl(path))}"/>`,
      lastmod ? `    <lastmod>${lastmod}</lastmod>` : '',
      '  </url>',
    ].filter(Boolean).join('\n'),
  );
  writeFileSync(
    `${DIST}/sitemap.xml`,
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`,
  );
  robots.push('', `Sitemap: ${absolute('/sitemap.xml')}`);
} else {
  console.warn('[prerender] SITE_URL is not set (and this is not a Vercel build): no sitemap.xml, and link previews use relative URLs.');
}
writeFileSync(`${DIST}/robots.txt`, `${robots.join('\n')}\n`);

/*
 * Service worker (offline support, see scripts/sw-template.js). It saves the
 * app shell, the home page, the profit calculator and the site's code up
 * front; other pages and photos are saved as they are visited. Admin code is
 * left out: it only ever runs online.
 */
const PRECACHE_PAGES = ['/app', '/', '/calculator'];
const assets = readdirSync(`${DIST}/assets`)
  .filter((f) => /\.(js|css)$/.test(f) && !/^Admin/.test(f))
  .map((f) => `/assets/${f}`);
const precache = [...PRECACHE_PAGES, ...assets, '/manifest.webmanifest', '/logo.webp', '/favicon.png'];
const fileFor = (path) => (path === '/' ? `${DIST}/index.html` : path.startsWith('/assets/') || path.includes('.') ? `${DIST}${path}` : `${DIST}${path}.html`);
const hash = createHash('sha256');
for (const path of precache) hash.update(path).update(readFileSync(fileFor(path)));
writeFileSync(
  `${DIST}/sw.js`,
  readFileSync('scripts/sw-template.js', 'utf8')
    .replace("'__VERSION__'", JSON.stringify(hash.digest('hex').slice(0, 12)))
    .replace('__PRECACHE__', JSON.stringify(precache, null, 2)),
);

rmSync('dist-ssr', { recursive: true, force: true });
console.log(
  `[prerender] ${PAGES.length} pages + ${fileArticles.length} news files + ${fromAdmin} news from Admin` +
    (siteUrl ? `, sitemap for ${siteUrl}` : '') +
    `, service worker with ${precache.length} files`,
);
process.exit(0); // the renderer's database clients would otherwise keep Node running
