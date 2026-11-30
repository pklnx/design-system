// Whether a media query matches, following its changes (useSyncExternalStore on matchMedia). Without
// matchMedia, and on the server, it reports false. COMPACT_QUERY is the `compact` breakpoint of
// theme/foundation.json (640px; plan A5, "Breakpoints"), the width below which Dialog's
// `presentation="auto"` draws a bottom sheet; scripts/ui-overlays.test.mjs checks that the two agree.
import { useCallback, useSyncExternalStore } from 'react';

export const COMPACT_QUERY = '(max-width: 640px)';

const media = (query) => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(query) : null);

export function useMediaQuery(query) {
  const subscribe = useCallback((notify) => {
    const list = media(query);
    if (!list) return () => {};
    if (list.addEventListener) list.addEventListener('change', notify);
    else list.addListener(notify);
    return () => {
      if (list.removeEventListener) list.removeEventListener('change', notify);
      else list.removeListener(notify);
    };
  }, [query]);
  const read = useCallback(() => {
    const list = media(query);
    return list ? list.matches : false;
  }, [query]);
  return useSyncExternalStore(subscribe, read, () => false);
}
