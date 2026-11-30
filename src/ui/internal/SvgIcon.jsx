// The <svg> of every icon (ui/icons.js holds the shapes as data, generated from lucide-react). A
// 24 x 24 view box drawn with currentColor strokes; `size` sets width and height (default 20px,
// `pklnx-size-icon`). With `label` the icon is an image with that name, without it is hidden from
// assistive technology (it sits next to text or inside a labelled control).
import { createElement } from 'react';
import { cx } from './cx.js';
import { useAriaStyleMarker } from './useAriaStyleMarker.js';

export function SvgIcon({ nodes, size = 20, label, className, ref, ...rest }) {
  const markerRef = useAriaStyleMarker(ref);
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };
  return (
    <svg
      {...rest}
      ref={markerRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      className={cx('pklnx-icon', className)}
      {...a11y}
    >
      {nodes.map(([tag, attrs], i) => createElement(tag, { key: i, ...attrs }))}
    </svg>
  );
}
