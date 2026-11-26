import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { messages, type Messages } from './messages';

export type Lang = 'en' | 'fr';
export const LANGS: Lang[] = ['en', 'fr'];

/** A value written in every language, e.g. `{ en: 'Pigs', fr: 'Porcs' }`. */
export type L<T = string> = Record<Lang, T>;

/** Locale used for numbers, currency and dates. */
const LOCALES: Record<Lang, string> = { en: 'en-GB', fr: 'fr-FR' };
const STORAGE_KEY = 'poultryfarm:lang';

const isLang = (v: unknown): v is Lang => v === 'en' || v === 'fr';

/** ?lang=fr in the URL wins, then the visitor's saved choice, then their browser language. */
function initialLang(): Lang {
  if (typeof window === 'undefined') return 'en'; // pre-rendering at build time
  try {
    const fromUrl = new URLSearchParams(window.location.search).get('lang');
    if (isLang(fromUrl)) return fromUrl;
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isLang(saved)) return saved;
  } catch {
    /* storage blocked — fall through */
  }
  const browser = navigator.languages?.length ? navigator.languages : [navigator.language];
  return browser.some((l) => l?.toLowerCase().startsWith('fr')) ? 'fr' : 'en';
}

interface I18n {
  lang: Lang;
  setLang: (lang: Lang) => void;
  /** Interface text for the current language. */
  t: Messages;
  /** Pick the current language from a bilingual value. */
  tx: <T>(value: L<T>) => T;
  locale: string;
}

const I18nContext = createContext<I18n | null>(null);

export function LanguageProvider({ children, initial }: { children: ReactNode; initial?: Lang }) {
  const [lang, setLangState] = useState<Lang>(initial ?? initialLang);
  const t = messages[lang];

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try { localStorage.setItem(STORAGE_KEY, next); } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo<I18n>(
    () => ({ lang, setLang, t, tx: (v) => v[lang], locale: LOCALES[lang] }),
    [lang, setLang, t],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** Title and description of the page being pre-rendered (see src/entry-server.tsx). */
export interface PageHead {
  title?: string;
  description?: string;
}
export const PageHeadContext = createContext<PageHead | null>(null);

/**
 * Sets the browser tab / search result title — "<name> | PoultryPath", or the
 * full site title when no name is given (Home) — and the description search
 * engines show under it (the site-wide one when not given). Every page calls this.
 */
export function usePageTitle(name?: string, description?: string) {
  const { t, lang } = useI18n();
  const title = name ? `${name} | PoultryPath` : t.meta.title;
  const text = description || t.meta.description;
  const prerender = useContext(PageHeadContext);
  if (prerender) Object.assign(prerender, { title, description: text });
  useEffect(() => {
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', text);
    // Pre-rendered pages name their address for search engines (scripts/prerender.mjs).
    // Keep it pointing at the page and language actually shown, so French pages
    // (?lang=fr) are indexed as French rather than as copies of the English ones.
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) {
      const url = `${new URL(canonical.href).origin}${window.location.pathname}${lang === 'fr' ? '?lang=fr' : ''}`;
      canonical.href = url;
      document.querySelector('meta[property="og:url"]')?.setAttribute('content', url);
    }
  }, [title, text, lang]);
}

export function useI18n(): I18n {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <LanguageProvider>');
  return ctx;
}
