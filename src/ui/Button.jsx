// Button (plan A5, "State rules"): primary, secondary, plain and danger; sizes m (36px) and l (44px,
// and every size on a coarse pointer); pill radius; an icon before the label or alone, an icon-only
// button needs `aria-label`. On React Aria `Button`, with `href` on React Aria `Link`.
import { Button as AriaButton, Link as AriaLink } from 'react-aria-components';
import { cx } from './internal/cx.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

const BUTTON_VARIANTS = ['primary', 'secondary', 'plain', 'danger'];
const BUTTON_SIZES = ['m', 'l'];

export function Button({ variant = 'secondary', size = 'm', icon, children, className, href, ref, ...rest }) {
  const markerRef = useAriaStyleMarker(ref);
  const hasLabel = children !== undefined && children !== null && children !== false;
  const cls = cx(
    'pklnx-button',
    `pklnx-button--${BUTTON_VARIANTS.includes(variant) ? variant : 'secondary'}`,
    `pklnx-button--${BUTTON_SIZES.includes(size) ? size : 'm'}`,
    icon && !hasLabel && 'pklnx-button--icon',
    className,
  );
  const content = (
    <>
      {icon ? <span className="pklnx-button__icon" aria-hidden="true">{icon}</span> : null}
      {hasLabel ? <span className="pklnx-button__label">{children}</span> : null}
    </>
  );
  if (href !== undefined) return <AriaLink {...rest} ref={markerRef} href={href} className={cls}>{content}</AriaLink>;
  return <AriaButton {...rest} ref={markerRef} className={cls}>{content}</AriaButton>;
}
