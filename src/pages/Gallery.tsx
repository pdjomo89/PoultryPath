import { useState } from 'react';
import { useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { useI18n, usePageTitle } from '../i18n';
import Modal from '../components/Modal';
import CtaBand from '../components/CtaBand';
import { PHOTO_CREDITS } from '../components/HeroPhoto';

interface Shown {
  id: string;
  /** Grid-sized image. */
  src: string;
  /** Full-size image for the enlarged view. */
  large: string;
  caption: string;
  /** Photographer credit, for the licensed stand-in photos. */
  credit?: string;
}

/**
 * Photo gallery, managed in Admin → Gallery. Clicking a photo shows it larger.
 * Until Admin has uploaded photos, the licensed hero photos stand in, each with
 * its photographer credit, under a lead that says they aren't PoultryPath's own.
 */
export default function Gallery() {
  const { t, lang } = useI18n();
  const g = t.gallery;
  usePageTitle(g.title, g.lead);
  const uploaded = useQuery(api.gallery.list);
  const [open, setOpen] = useState<number | null>(null);

  const stock = uploaded !== undefined && uploaded.length === 0;
  const photos: Shown[] | undefined = uploaded === undefined
    ? undefined
    : stock
      ? PHOTO_CREDITS.map((c) => ({
          id: c.key,
          src: `/images/hero/${c.key}-720.webp`,
          large: `/images/hero/${c.key}-1600.webp`,
          caption: t.photos.alt[c.key],
          credit: t.photos.credit(c.author, c.license),
        }))
      : uploaded.map((p) => {
          const caption = lang === 'fr' && p.captionFr ? p.captionFr : p.captionEn;
          return { id: p.id, src: p.url, large: p.url, caption };
        });
  const current = open !== null && photos ? photos[open] : null;

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">{g.eyebrow}</span>
          <h1>{stock ? g.stockTitle : g.title}</h1>
          <p className="lead" style={{ maxWidth: 720, marginBottom: 0 }}>{stock ? g.stockLead : g.lead}</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 40 }}>
        <div className="container">
          {photos === undefined ? <p className="muted" role="status">{t.news.loading}</p> : (
            <div className="gallery">
              {photos.map((p, i) => (
                <figure className="gallery__item" key={p.id}>
                  <button type="button" onClick={() => setOpen(i)} aria-label={p.caption || g.view}>
                    <img src={p.src} alt={p.caption} loading="lazy" />
                  </button>
                  {(p.caption || p.credit) && (
                    <figcaption>
                      {p.caption}
                      {p.credit && <small className="gallery__credit">{p.credit}</small>}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          )}
        </div>
      </section>
      <CtaBand />
      {current && (
        <Modal title={current.caption || g.title} onClose={() => setOpen(null)}>
          <img src={current.large} alt={current.caption} style={{ width: '100%', height: 'auto', borderRadius: 'var(--radius-sm)' }} />
          {current.credit && <p className="muted" style={{ margin: '8px 0 0', fontSize: '0.85rem' }}>{current.credit}</p>}
        </Modal>
      )}
    </>
  );
}
