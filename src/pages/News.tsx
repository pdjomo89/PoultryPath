import { useId, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from 'convex/react';
import {
  ArrowLeft, ArrowRight, CalendarDays, ClipboardList, Coins, Egg, GraduationCap, Newspaper, Quote,
  ShieldCheck, Sprout, SunMedium, Syringe, Tractor, Wheat, type LucideIcon,
} from 'lucide-react';
import { api } from '../../convex/_generated/api';
import type { NewsSummary } from '../../convex/news';
import { useI18n, usePageTitle, type Lang } from '../i18n';
import PageHero from '../components/PageHero';
import { fileArticles } from '../data/newsFiles';
import { testimonials as fileTestimonials } from '../data/testimonialFiles';
import CardArt, { type CardArtTone } from '../components/CardArt';

/**
 * Banner illustration for a news card, picked from words in the English title
 * and summary. First match wins; anything else gets a newspaper.
 */
const NEWS_ART: [RegExp, LucideIcon, CardArtTone][] = [
  [/biosecurity|disease|hygiene/i, ShieldCheck, 'forest'],
  [/vaccin|medicine|vet/i, Syringe, 'forest'],
  [/heat|hot|weather|sun|rain|season/i, SunMedium, 'harvest'],
  [/record|data|track/i, ClipboardList, 'leaf'],
  [/feed|ration|provender|mill/i, Wheat, 'harvest'],
  [/crop|soil|plant|harvest/i, Sprout, 'leaf'],
  [/equipment|tractor|machine/i, Tractor, 'forest'],
  [/egg|layer|chick|poultry|broiler/i, Egg, 'harvest'],
  [/profit|price|cost|money|financ|loan/i, Coins, 'leaf'],
  [/training|course|learn/i, GraduationCap, 'forest'],
];
function newsArt(a: NewsSummary): { icon: LucideIcon; tone: CardArtTone } {
  const text = `${a.titleEn} ${a.summaryEn}`;
  const hit = NEWS_ART.find(([pattern]) => pattern.test(text));
  return hit ? { icon: hit[1], tone: hit[2] } : { icon: Newspaper, tone: 'forest' };
}

/**
 * Text of an article in the visitor's language. Articles without a French
 * version are shown in English, marked with lang="en" for screen readers.
 */
function localized<T extends NewsSummary & { bodyEn?: string; bodyFr?: string }>(a: T, lang: Lang) {
  const fr = lang === 'fr' && !!a.titleFr.trim();
  return {
    lang: fr ? 'fr' : 'en',
    title: fr ? a.titleFr : a.titleEn,
    summary: fr ? a.summaryFr : a.summaryEn,
    body: (fr ? a.bodyFr : a.bodyEn) ?? '',
  } as const;
}

const paragraphs = (text: string) => text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

function PublishedDate({ at }: { at: number }) {
  const { locale } = useI18n();
  const d = new Date(at);
  return (
    <time className="news-date" dateTime={d.toISOString().slice(0, 10)}>
      <CalendarDays size={15} aria-hidden="true" /> {d.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })}
    </time>
  );
}

function Header({ title, lead, eyebrow }: { title: string; lead?: string; eyebrow?: string }) {
  return (
    <section className="page-hero">
      <div className="container">
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {lead && <p className="lead" style={{ maxWidth: 720, marginBottom: 0 }}>{lead}</p>}
      </div>
    </section>
  );
}

/** Title compared loosely: case, punctuation and spacing ignored. */
const titleKey = (title: string) => title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const fileTitles = new Set(fileArticles.map((a) => titleKey(a.titleEn)));
/**
 * Admin articles that repeat one in content/news/ (same English title) are
 * dropped, so an article typed into Admin and also saved as a file shows once.
 */
const withoutFileCopies = <T extends NewsSummary>(list: T[]) => list.filter((a) => !fileTitles.has(titleKey(a.titleEn)));

export default function News() {
  const { t, lang } = useI18n();
  usePageTitle(t.nav.news, t.news.lead);
  const n = t.news;
  const fromAdmin = useQuery(api.news.listPublished);
  // Articles from content/news/ are in the bundle, so they show straight away;
  // admin-written ones join them once the database answers.
  const articles =
    fromAdmin === undefined && fileArticles.length === 0
      ? undefined
      : [...fileArticles, ...withoutFileCopies(fromAdmin ?? [])].sort((a, b) => b.publishedAt - a.publishedAt);

  return (
    <>
      <PageHero eyebrow={n.eyebrow} title={n.title} lead={n.lead} photo="news" wide />
      <section className="section" style={{ paddingTop: 48 }}>
        <div className="container">
          {articles === undefined ? (
            <p className="muted" role="status">{n.loading}</p>
          ) : articles.length === 0 ? (
            <div className="card empty">{n.none}</div>
          ) : (
            <div className="grid grid--3">
              {articles.map((a) => {
                const l = localized(a, lang);
                const art = newsArt(a);
                return (
                  <article className="card card--hover news-card" key={a.id} lang={l.lang === lang ? undefined : l.lang}>
                    <CardArt icon={art.icon} tone={art.tone} />
                    <PublishedDate at={a.publishedAt} />
                    <h2 className="news-card__title">
                      <Link to={`/news/${a.id}`}>{l.title}</Link>
                    </h2>
                    {l.summary && <p>{l.summary}</p>}
                    <div className="card__foot">
                      <Link to={`/news/${a.id}`} className="news-card__more" aria-label={n.readMoreLabel(l.title)}>
                        {n.readMore} <ArrowRight size={16} aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
      <Testimonials />
    </>
  );
}

/** "Paola Kengne" -> "PK": first letters of the first and last words. */
const initials = (name: string) => {
  const words = name.trim().split(/\s+/);
  return (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase();
};

/** Quotes longer than this fold to a few lines behind a "Read more" toggle. */
const FOLD_AFTER_CHARS = 360;

/** One testimonial's quote; long ones fold so the cards stay a similar height. */
function TestimonialQuote({ text, lang }: { text: string; lang?: string }) {
  const n = useI18n().t.news;
  const foldable = text.length > FOLD_AFTER_CHARS;
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <blockquote id={id} className={`testimonial__quote${foldable && !open ? ' testimonial__quote--folded' : ''}`} lang={lang}>
        {paragraphs(text).map((p, i) => <p key={i}>{p}</p>)}
      </blockquote>
      {foldable && (
        <button type="button" className="testimonial__toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          {open ? n.quoteLess : n.quoteMore}
        </button>
      )}
    </>
  );
}

/** "What farmers say" — hidden until content/testimonials/ has at least one. */
function Testimonials() {
  const { t, lang } = useI18n();
  const n = t.news;
  const fromAdmin = useQuery(api.testimonials.listPublished);
  // File testimonials are in the bundle; ones written in Admin join them when the database answers.
  const testimonials = [...fileTestimonials, ...(fromAdmin ?? [])].sort((a, b) => b.addedAt - a.addedAt);
  if (testimonials.length === 0) return null;

  return (
    <section className="section section--cream" aria-labelledby="testimonials-title">
      <div className="container">
        <div className="section-head section-head--center">
          <span className="eyebrow">{n.testimonialsEyebrow}</span>
          <h2 id="testimonials-title">{n.testimonialsTitle}</h2>
          <p className="lead">{n.testimonialsLead}</p>
        </div>
        <div className="testimonials">
          {testimonials.map((item) => {
            const fr = lang === 'fr' && !!item.quoteFr;
            const role = lang === 'fr' && item.roleFr ? item.roleFr : item.roleEn;
            return (
              <figure className="card testimonial" key={item.id}>
                <Quote className="testimonial__mark" size={28} aria-hidden="true" />
                <TestimonialQuote text={fr ? item.quoteFr : item.quoteEn} lang={lang === 'fr' && !fr ? 'en' : undefined} />
                <figcaption className="testimonial__by card__foot">
                  {'photo' in item && item.photo
                    ? <img className="testimonial__avatar testimonial__avatar--photo" src={item.photo} alt="" width={56} height={56} loading="lazy" />
                    : <span className="testimonial__avatar" aria-hidden="true">{initials(item.name)}</span>}
                  <span className="testimonial__who">
                    <strong>{item.name}</strong>
                    {role && <span>{role}</span>}
                  </span>
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function NewsArticle() {
  const { id = '' } = useParams();
  const { t, lang } = useI18n();
  const n = t.news;
  const fromFile = fileArticles.find((a) => a.id === id);
  const fromAdmin = useQuery(api.news.get, fromFile ? 'skip' : { id });
  const article = fromFile ?? fromAdmin;
  const shown = article ? localized(article, lang) : null;
  usePageTitle(shown ? shown.title : t.nav.news, shown?.summary || undefined);

  const back = (
    <Link to="/news" className="news-back"><ArrowLeft size={16} aria-hidden="true" /> {n.back}</Link>
  );

  if (article === undefined) {
    return (
      <section className="section">
        <div className="container news-article"><p className="muted" role="status">{n.loading}</p></div>
      </section>
    );
  }
  if (article === null) {
    return (
      <>
        <Header title={n.notFoundTitle} lead={n.notFoundLead} />
        <section className="section" style={{ paddingTop: 40 }}><div className="container">{back}</div></section>
      </>
    );
  }

  const l = localized(article, lang);
  return (
    <article className="section" style={{ paddingTop: 40 }}>
      <div className="container news-article">
        {back}
        <div lang={l.lang === lang ? undefined : l.lang}>
          <h1 className="news-article__title">{l.title}</h1>
          <PublishedDate at={article.publishedAt} />
          {l.lang !== lang && <p className="alert alert--info" lang={lang} style={{ marginTop: 16 }}>{n.englishOnly}</p>}
          <div className="news-article__body">
            {paragraphs(l.body).map((p, i) => <p key={i}>{p}</p>)}
          </div>
        </div>
        {back}
      </div>
    </article>
  );
}
