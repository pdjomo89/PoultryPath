import { useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { Brand } from './Navbar';
import SocialIcons from './SocialIcons';
import { WhatsAppIcon } from './WhatsApp';
import { PHONE, whatsappUrl } from '../data/site';
import { useI18n } from '../i18n';

export default function Footer() {
  // The Gallery link appears once Admin has uploaded at least one photo.
  const hasPhotos = !!useQuery(api.gallery.list)?.length;
  const { t } = useI18n();
  const f = t.footer;
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__grid">
          <div>
            <Brand size="footer" />
            <p style={{ marginTop: 16, maxWidth: 340, fontSize: '0.93rem' }}>{f.blurb}</p>
          </div>
          <div>
            <h4>{f.services}</h4>
            <ul className="footer__list">
              <li><Link to="/services#startup">{f.startupConsulting}</Link></li>
              <li><Link to="/services#management">{f.farmManagement}</Link></li>
              <li><Link to="/services#equipment">{f.equipment}</Link></li>
              <li><Link to="/services#agriculture">{f.agriculture}</Link></li>
              <li><Link to="/services#feedmill">{f.feedMill}</Link></li>
              <li><Link to="/training">{f.training}</Link></li>
              <li><Link to="/careers">{f.hiring}</Link></li>
            </ul>
          </div>
          <div>
            <h4>{f.tools}</h4>
            <ul className="footer__list">
              <li><Link to="/start-a-farm">{f.roadmap}</Link></li>
              <li><Link to="/calculator">{f.calculator}</Link></li>
              <li><Link to="/careers">{f.jobsBoard}</Link></li>
              <li><Link to="/news">{f.news}</Link></li>
              <li><Link to="/faq">{f.faq}</Link></li>
              {hasPhotos && <li><Link to="/gallery">{f.gallery}</Link></li>}
              <li><Link to="/contact">{f.book}</Link></li>
            </ul>
          </div>
          <div>
            <h4>{f.contact}</h4>
            <ul className="footer__list footer__contact">
              <li><Phone size={16} /> <a href={PHONE.tel}>{PHONE.display}</a></li>
              <li><WhatsAppIcon size={16} /> <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer">{t.whatsapp.chat}</a></li>
              <li><Mail size={16} /> <a href="mailto:poultrypathconsult@gmail.com">poultrypathconsult@gmail.com</a></li>
              <li><MapPin size={16} /> {f.address}</li>
            </ul>
            <h4 className="footer__follow">{f.follow}</h4>
            <SocialIcons />
          </div>
        </div>
        <div className="footer__bottom">
          <span>{f.rights(new Date().getFullYear())} · <Link to="/credits">{f.photoCredits}</Link></span>
          <span>{t.brand.tagline}</span>
        </div>
      </div>
    </footer>
  );
}
