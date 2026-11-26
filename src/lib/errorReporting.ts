import type { ConvexReactClient } from 'convex/react';
import { api } from '../../convex/_generated/api';

/*
 * Sends errors from the visitor's browser to Admin → Errors (convex/errors.ts).
 * Only the error itself, the page path and the browser name are sent.
 */

const MAX_PER_PAGE_LOAD = 10;
const sent = new Set<string>();
let client: ConvexReactClient | null = null;

/** True for "this page's code file couldn't be downloaded", usually because a new version was deployed. */
export const isChunkLoadError = (message: string) =>
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i.test(message);

const RELOAD_KEY = 'poultryfarm:reloaded-for-update';

/**
 * After a deploy, a tab opened earlier asks for page files that no longer
 * exist. Reloading once fetches the new version. Returns false if we already
 * reloaded in the last minute (so a real outage can't cause a reload loop).
 */
export function reloadForNewVersion(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
    if (Date.now() - last < 60_000) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

export function reportError(error: unknown, extra = '') {
  if (!client) return;
  const err = error instanceof Error ? error : new Error(typeof error === 'string' ? error : JSON.stringify(error) ?? 'Unknown error');
  const message = `${err.name && err.name !== 'Error' ? `${err.name}: ` : ''}${err.message}`;
  const stack = `${err.stack ?? ''}${extra ? `\n\n${extra}` : ''}`;
  const key = `${message}|${stack.split('\n')[1] ?? ''}`;
  if (sent.has(key) || sent.size >= MAX_PER_PAGE_LOAD) return;
  sent.add(key);
  void client
    .mutation(api.errors.report, { message, stack, path: window.location.pathname, userAgent: navigator.userAgent })
    .catch(() => { /* reporting must never cause more errors */ });
}

/** Call once at start-up. Catches errors that escape React (event handlers, timers, promises). */
export function installErrorReporting(convex: ConvexReactClient) {
  client = convex;
  window.addEventListener('error', (e) => {
    if (isChunkLoadError(e.message) && reloadForNewVersion()) return;
    reportError(e.error ?? e.message);
  });
  window.addEventListener('unhandledrejection', (e) => {
    const message = e.reason instanceof Error ? e.reason.message : String(e.reason);
    if (isChunkLoadError(message) && reloadForNewVersion()) return;
    reportError(e.reason);
  });
}
