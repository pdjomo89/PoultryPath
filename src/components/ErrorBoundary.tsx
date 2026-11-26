import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { isChunkLoadError, reloadForNewVersion, reportError } from '../lib/errorReporting';
import { useI18n } from '../i18n';

function Fallback({ onRetry }: { onRetry: () => void }) {
  const { t } = useI18n();
  const e = t.errorPage;
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 640, textAlign: 'center' }}>
        <AlertTriangle size={44} style={{ color: 'var(--gold-dark)', marginBottom: 12 }} aria-hidden="true" />
        <h1 style={{ fontSize: '2rem' }}>{e.title}</h1>
        <p className="lead">{e.text}</p>
        <div className="hero__actions" style={{ justifyContent: 'center' }}>
          <button className="btn btn--primary" onClick={() => window.location.reload()}><RotateCcw size={18} /> {e.reload}</button>
          <Link to="/" className="btn btn--outline" onClick={onRetry}>{e.home}</Link>
        </div>
      </div>
    </section>
  );
}

/**
 * Catches a crash while showing a page: reports it and shows a friendly
 * message instead of a blank screen. `resetKey` (the page path) clears the
 * error when the visitor goes to another page.
 */
export default class ErrorBoundary extends Component<{ children: ReactNode; resetKey: string }, { failed: boolean; key: string }> {
  state = { failed: false, key: this.props.resetKey };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  static getDerivedStateFromProps(props: { resetKey: string }, state: { failed: boolean; key: string }) {
    return props.resetKey !== state.key ? { failed: false, key: props.resetKey } : null;
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (isChunkLoadError(error.message) && reloadForNewVersion()) return;
    reportError(error, info.componentStack ? `Component stack:${info.componentStack}` : '');
  }

  render() {
    return this.state.failed ? <Fallback onRetry={() => this.setState({ failed: false })} /> : this.props.children;
  }
}
