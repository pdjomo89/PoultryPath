import { useState } from 'react';
import { useQuery } from 'convex/react';
import { Images } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../../convex/_generated/api';
import { useI18n, usePageTitle } from '../i18n';
import Modal from '../components/Modal';
import CtaBand from '../components/CtaBand';

/** Photo gallery, managed in Admin → Gallery. Clicking a photo shows it larger. */
export default function Gallery() {
  const { t, lang } = useI18n();
  const g = t.gallery;
  usePageTitle(g.title, g.lead);
  const photos = useQuery(api.gallery.list);
  const [open, setOpen] = useState<number | null>(null);
  const caption = (p: { captionEn: string; captionFr: string }) => (lang === 'fr' && p.captionFr ? p.captionFr : p.captionEn);
  const current = open !== null && photos ? photos[open] : null;

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">{g.eyebrow}</span>
          <h1>{g.title}</h1>
          <p className="lead" style={{ maxWidth: 720, marginBottom: 0 }}>{g.lead}</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 40 }}>
        <div className="container">
          {photos === undefined ? <p className="muted" role="status">{t.news.loading}</p> : photos.length === 0 ? (
            <div className="card empty">
              <Images size={40} style={{ margin: '0 auto 12px', color: 'var(--gold-dark)' }} />
              {g.empty} <Link to="/">{g.home}</Link>
            </div>
          ) : (
            <div className="gallery">
              {photos.map((p, i) => (
                <figure className="gallery__item" key={p.id}>
                  <button type="button" onClick={() => setOpen(i)} aria-label={caption(p) || g.view}>
                    <img src={p.url} alt={caption(p)} loading="lazy" />
                  </button>
                  {caption(p) && <figcaption>{caption(p)}</figcaption>}
                </figure>
              ))}
            </div>
          )}
        </div>
      </section>
      <CtaBand />
      {current && (
        <Modal title={caption(current) || g.title} onClose={() => setOpen(null)}>
          <img src={current.url} alt={caption(current)} style={{ width: '100%', height: 'auto', borderRadius: 'var(--radius-sm)' }} />
        </Modal>
      )}
    </>
  );
}
