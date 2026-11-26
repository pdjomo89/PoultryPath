import { useServices } from '../data/catalog';
import ServiceCard from '../components/ServiceCard';
import CtaBand from '../components/CtaBand';
import { useI18n, usePageTitle } from '../i18n';
import PageHero from '../components/PageHero';

export default function Services() {
  const { t } = useI18n();
  usePageTitle(t.nav.services, t.services.lead);
  const services = useServices();
  const s = t.services;
  return (
    <>
      <PageHero eyebrow={s.eyebrow} title={s.title} lead={s.lead} photo="services" />
      <section className="section">
        <div className="container grid grid--3">
          {services.map((svc) => <ServiceCard key={svc.id} service={svc} detailed />)}
        </div>
      </section>
      <CtaBand title={s.ctaTitle} text={s.ctaText} />
    </>
  );
}
