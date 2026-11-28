import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { useI18n } from '../i18n';

/** A strip under the navigation bar while the visitor has no connection. */
export default function OfflineNotice() {
  const { t } = useI18n();
  // Starts "online" so the pre-rendered HTML and the first render match.
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  if (!offline) return null;
  return (
    <div className="offline-notice" role="status">
      <WifiOff size={18} aria-hidden="true" /> {t.common.offline}
    </div>
  );
}
