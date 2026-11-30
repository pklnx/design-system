// Card: a surface with the large radius and the card shadow (cards, groups, panels).
import { cx } from './internal/cx.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

const ELEMENTS = ['div', 'section', 'article', 'aside'];

export function Card({ as = 'div', className, children, ref, ...rest }) {
  const markerRef = useAriaStyleMarker(ref);
  const Element = ELEMENTS.includes(as) ? as : 'div';
  return <Element {...rest} ref={markerRef} className={cx('pklnx-card', className)}>{children}</Element>;
}
