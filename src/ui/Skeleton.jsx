// Skeleton and SkeletonShape (plan, part 6): placeholders while content loads. `Skeleton` is the container:
// while `isLoading` (default true) it is `aria-busy="true"`, holds a visually hidden text ("Wird geladen" /
// "Loading", a built-in string, A7; `label` overrides it) and draws `shapes` (SkeletonShapes) in a wrapper
// hidden from assistive technology (`aria-hidden`); once `isLoading` is false it draws its children instead
// and `aria-busy` goes, so assistive technology reads the content that came. `SkeletonShape` is one shape:
// `text` (a line of text, `lines` lines with the last one shorter), `circle` (an avatar) or `rect` (an image
// or a card); `width` and `height` take CSS lengths (set through CSSOM, which a CSP `style-src 'self'` allows).
// Look: the shapes are `fill` (exempt from contrast: hidden from assistive technology, plan A5), text lines
// radius-s, a rect radius-l, a circle round; they pulse gently (5 x duration-sheet); under reduced motion
// they stand still.
// Refs: forwardRef to the container and to a shape's element (React 18.3 and 19).
import { forwardRef } from 'react';
import { useStrings } from './strings.js';
import { cx } from './internal/cx.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

export const SKELETON_VARIANTS = ['text', 'circle', 'rect'];

export const Skeleton = /* @__PURE__ */ forwardRef(function Skeleton({ isLoading = true, shapes, label, className, children, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  const strings = useStrings();
  if (!isLoading) return <div {...rest} ref={markerRef} className={cx('pklnx-skeleton', className)}>{children}</div>;
  return (
    <div {...rest} ref={markerRef} aria-busy="true" className={cx('pklnx-skeleton', 'pklnx-skeleton--loading', className)}>
      <span className="pklnx-skeleton__label">{label || strings.loading}</span>
      <div className="pklnx-skeleton__shapes" aria-hidden="true">{shapes}</div>
    </div>
  );
});

const size = (v) => (typeof v === 'number' ? `${v}px` : v);

export const SkeletonShape = /* @__PURE__ */ forwardRef(function SkeletonShape({ variant = 'text', width, height, lines = 1, className, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  const v = SKELETON_VARIANTS.includes(variant) ? variant : 'text';
  const style = {};
  if (width !== undefined) style.width = size(width);
  if (height !== undefined) style.height = size(height);
  const cls = cx('pklnx-skeleton-shape', `pklnx-skeleton-shape--${v}`, className);
  const count = v === 'text' && Number.isInteger(lines) && lines > 1 ? lines : 1;
  if (count === 1) return <span {...rest} ref={markerRef} aria-hidden="true" className={cls} style={style} />;
  return (
    <span {...rest} ref={markerRef} aria-hidden="true" className="pklnx-skeleton-lines" style={width !== undefined ? { width: size(width) } : undefined}>
      {Array.from({ length: count }, (_, i) => <span key={i} className={cls} style={height !== undefined ? { height: size(height) } : undefined} />)}
    </span>
  );
});
