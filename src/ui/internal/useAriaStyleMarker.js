// The CSP marker of plan A8 (pklnx/design-system-legacy#92). React Aria 1.22.1 (react-aria 3.53.1,
// interactions/usePress.mjs) prepends <style id="react-aria-pressable-style"> with a touch-action
// rule to the head of a pressable's owner document, in a passive effect, unless that document
// already holds an element with this id. Under `style-src 'self'` the browser refuses that <style>.
// So every component of the library calls this hook: a layout effect, which runs before every
// passive effect of the same commit, appends <meta name="pklnx-ui" id="react-aria-pressable-style">
// to the head of the owner document of the component's own element (an iframe or popup window gets
// its own marker) unless an element with that id exists. ui/pklnx-ui.css ships the rule instead.
// The id is React Aria's internal one; the exact pin of react-aria-components holds it, and
// scripts/ui-csp.test.mjs reads the id and the rule from React Aria's source.
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

export const MARKER_ID = 'react-aria-pressable-style';

// No layout effects without a DOM (server rendering): the marker is set on the client.
const useClientLayoutEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect;

// Appends the marker to doc's head unless an element with its id is already in doc.
export function ensureMarker(doc) {
  if (!doc || !doc.head || doc.getElementById(MARKER_ID)) return;
  const meta = doc.createElement('meta');
  meta.name = 'pklnx-ui';
  meta.id = MARKER_ID;
  doc.head.appendChild(meta);
}

const assign = (ref, value) => {
  if (typeof ref === 'function') ref(value);
  else if (ref && typeof ref === 'object') ref.current = value;
};

// Returns the ref to put on the component's root element; `forwarded` is the consumer's ref, if any
// (React 19 passes `ref` as a prop), and receives the element too.
export function useAriaStyleMarker(forwarded) {
  const own = useRef(null);
  useClientLayoutEffect(() => {
    ensureMarker(own.current ? own.current.ownerDocument : document);
  }, []);
  return useCallback((node) => {
    own.current = node;
    assign(forwarded, node);
  }, [forwarded]);
}
