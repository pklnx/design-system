// Light and dark (plan A6). theme/pklnx.css follows the system unless `data-theme` on <html> forces
// a theme. setColorScheme sets or removes that attribute; useColorScheme follows it and the system
// setting. Remembering the choice is the app's job.
import { useSyncExternalStore } from 'react';

export const COLOR_SCHEMES = ['system', 'light', 'dark'];
const QUERY = '(prefers-color-scheme: dark)';

// 'system' removes data-theme from <html>; 'light' and 'dark' set it.
export function setColorScheme(scheme) {
  if (!COLOR_SCHEMES.includes(scheme)) throw new TypeError(`setColorScheme: expected 'system', 'light' or 'dark', got ${JSON.stringify(scheme)}`);
  const root = document.documentElement;
  if (scheme === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', scheme);
}

const read = () => {
  const attr = document.documentElement.getAttribute('data-theme');
  const scheme = attr === 'light' || attr === 'dark' ? attr : 'system';
  const system = typeof window.matchMedia === 'function' && window.matchMedia(QUERY).matches ? 'dark' : 'light';
  return `${scheme} ${scheme === 'system' ? system : scheme}`;
};

const subscribe = (notify) => {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const media = typeof window.matchMedia === 'function' ? window.matchMedia(QUERY) : null;
  if (media) {
    if (media.addEventListener) media.addEventListener('change', notify);
    else media.addListener(notify);
  }
  return () => {
    observer.disconnect();
    if (media) {
      if (media.removeEventListener) media.removeEventListener('change', notify);
      else media.removeListener(notify);
    }
  };
};

// { scheme: 'system' | 'light' | 'dark', resolved: 'light' | 'dark' }. On the server: system, light.
export function useColorScheme() {
  const [scheme, resolved] = useSyncExternalStore(subscribe, read, () => 'system light').split(' ');
  return { scheme, resolved };
}
