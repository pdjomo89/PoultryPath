import { Suspense, lazy, useEffect, useLayoutEffect } from 'react';
import { Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { useMutation } from 'convex/react';
import { api } from '../convex/_generated/api';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import OfflineNotice from './components/OfflineNotice';
import Home from './pages/Home';
import { MobileActionBar, WhatsAppButton } from './components/WhatsApp';
import ErrorBoundary from './components/ErrorBoundary';

/*
 * Home is in the main bundle because most visitors land there. Every other
 * page is its own chunk, downloaded when first visited. Public pages are also
 * prefetched in the background once the site is idle, so clicking around
 * stays instant; Admin is only downloaded when someone opens it.
 */
const pages = {
  services: () => import('./pages/Services'),
  startFarm: () => import('./pages/StartFarm'),
  calculator: () => import('./pages/Calculator'),
  training: () => import('./pages/Training'),
  careers: () => import('./pages/Careers'),
  news: () => import('./pages/News'),
  contact: () => import('./pages/Contact'),
  credits: () => import('./pages/Credits'),
  faq: () => import('./pages/Faq'),
  gallery: () => import('./pages/Gallery'),
  notFound: () => import('./pages/NotFound'),
};
const Services = lazy(pages.services);
const StartFarm = lazy(pages.startFarm);
const Calculator = lazy(pages.calculator);
const Training = lazy(pages.training);
const Careers = lazy(pages.careers);
const News = lazy(pages.news);
const NewsArticle = lazy(() => pages.news().then((m) => ({ default: m.NewsArticle })));
const Contact = lazy(pages.contact);
const Credits = lazy(pages.credits);
const Faq = lazy(pages.faq);
const Gallery = lazy(pages.gallery);
const NotFound = lazy(pages.notFound);
const Admin = lazy(() => import('./pages/Admin'));

/**
 * Counts a page view for Admin → Stats on every page change. Skips Admin
 * itself and automated browsers (test tools set navigator.webdriver).
 */
function TrackPageViews() {
  const { pathname } = useLocation();
  const recordView = useMutation(api.stats.recordView);
  useEffect(() => {
    if (pathname.startsWith('/admin') || navigator.webdriver) return;
    void recordView({ path: pathname }).catch(() => {});
  }, [pathname, recordView]);
  return null;
}

function PrefetchPages() {
  useEffect(() => {
    const prefetch = () => Object.values(pages).forEach((load) => load().catch(() => {}));
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(prefetch, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(prefetch, 2000);
    return () => clearTimeout(id);
  }, []);
  return null;
}

/**
 * Every click to a new page starts at the top, instantly — before the new page
 * paints — so you never land mid-page or at the footer of the new page.
 * Links with a #hash (e.g. /services#feedmill from the footer) jump to that
 * element instead. Back/forward (POP) is left to the browser.
 */
// useLayoutEffect can't run while pages are pre-rendered at build time, and React warns about it there.
const useClientLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();
  useClientLayoutEffect(() => {
    if (navigationType === 'POP') return;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    if (!hash) return;
    // The page may still be downloading, so look for the target for up to 3s.
    const id = decodeURIComponent(hash.slice(1));
    const giveUp = Date.now() + 3000;
    let frame = 0;
    const find = () => {
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ block: 'start', behavior: 'instant' });
        // Restart the highlight even if this same card was linked a moment ago.
        target.classList.remove('is-linked');
        void target.offsetWidth;
        target.classList.add('is-linked');
      } else if (Date.now() < giveUp) frame = requestAnimationFrame(find);
    };
    find();
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash, navigationType]);
  return null;
}

export default function App() {
  const { pathname } = useLocation();
  return (
    <>
      <ScrollToTop />
      <PrefetchPages />
      <TrackPageViews />
      <Navbar />
      <OfflineNotice />
      <main>
        {/* Blank space while a page downloads keeps the footer from jumping up. */}
        <ErrorBoundary resetKey={pathname}>
        <Suspense fallback={<div style={{ minHeight: '100vh' }} />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/services" element={<Services />} />
          <Route path="/start-a-farm" element={<StartFarm />} />
          <Route path="/calculator" element={<Calculator />} />
          <Route path="/training" element={<Training />} />
          <Route path="/careers" element={<Careers />} />
          <Route path="/news" element={<News />} />
          <Route path="/news/:id" element={<NewsArticle />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/credits" element={<Credits />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
      <WhatsAppButton />
      <MobileActionBar />
    </>
  );
}
