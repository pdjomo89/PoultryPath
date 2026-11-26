import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { FAQS } from '../data/faq';
import { useI18n, usePageTitle } from '../i18n';
import CtaBand from '../components/CtaBand';

export default function Faq() {
  const { t, tx } = useI18n();
  const f = t.faq;
  usePageTitle(f.title, f.lead);

  // FAQ structured data, so search engines can show answers directly in results.
  useEffect(() => {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.text = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQS.map((item) => ({ '@type': 'Question', name: tx(item.q), acceptedAnswer: { '@type': 'Answer', text: tx(item.a) } })),
    });
    document.head.appendChild(script);
    return () => script.remove();
  }, [tx]);

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">{f.eyebrow}</span>
          <h1>{f.title}</h1>
          <p className="lead" style={{ maxWidth: 720, marginBottom: 0 }}>{f.lead}</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 40 }}>
        <div className="container faq">
          {FAQS.map((item) => (
            <details className="faq__item" key={item.q.en}>
              <summary>
                <span>{tx(item.q)}</span>
                <ChevronDown size={20} aria-hidden="true" />
              </summary>
              <div className="faq__answer">
                <p>{tx(item.a)}</p>
                {item.link && (
                  <Link to={item.link.to} className="news-card__more">{tx(item.link.label)} <ArrowRight size={16} aria-hidden="true" /></Link>
                )}
              </div>
            </details>
          ))}
          <p className="muted" style={{ marginTop: 28 }}>{f.more} <Link to="/contact">{f.contactUs}</Link></p>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
