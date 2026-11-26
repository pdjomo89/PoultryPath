import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { loadNewsFiles } from './src/lib/newsParse';
import { loadTestimonialFiles } from './src/lib/testimonialParse';

function readContent(dir: string) {
  const files: Record<string, string> = {};
  for (const name of readdirSync(dir)) {
    if (name.endsWith('.md') && name !== 'README.md') files[`/${dir}/${name}`] = readFileSync(`${dir}/${name}`, 'utf8');
  }
  return files;
}

/** Fails the production build if any file in content/news/ or content/testimonials/ can't be published. */
function checkContentFiles(): Plugin {
  return {
    name: 'check-content-files',
    apply: 'build',
    buildStart() {
      const news = loadNewsFiles(readContent('content/news')).errors;
      if (news.length) this.error(`Fix these news articles before deploying:\n  - ${news.join('\n  - ')}`);
      const testimonials = loadTestimonialFiles(readContent('content/testimonials')).errors;
      if (testimonials.length) this.error(`Fix these testimonials before deploying:\n  - ${testimonials.join('\n  - ')}`);
    },
  };
}

/**
 * `vite preview` sends Admin and unknown pages to app.html, the way vercel.json
 * does on the live site, instead of to the pre-rendered Home page.
 */
function previewLikeProduction(): Plugin {
  return {
    name: 'preview-like-production',
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        const path = (req.url ?? '/').split('?')[0];
        if (path !== '/' && !path.includes('.') && !existsSync(`dist${path}.html`)) req.url = '/app.html';
        next();
      });
    },
  };
}

/**
 * Libraries go in their own files, separate from the site's code. They rarely
 * change, so returning visitors keep them cached across deploys and only
 * download the (much smaller) site code again.
 */
function vendorChunk(id: string) {
  if (!id.includes('node_modules')) return undefined;
  if (/node_modules\/(react|react-dom|scheduler|react-router|react-router-dom|@remix-run)\//.test(id)) return 'react';
  if (id.includes('node_modules/convex/')) return 'convex';
  return undefined;
}

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), checkContentFiles(), previewLikeProduction()],
  server: { host: true },
  build: isSsrBuild ? { copyPublicDir: false } : { rollupOptions: { output: { manualChunks: vendorChunk } } },
  test: {
    // Convex function tests run in the same edge runtime Convex uses.
    environmentMatchGlobs: [['convex/**', 'edge-runtime']],
    server: { deps: { inline: ['convex-test'] } },
  },
}));
