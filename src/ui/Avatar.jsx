// Avatar (plan, part 5): a person's or an account's initials, `on-accent` on the `accent` fill, round
// (radius-full). Size `m` is 32px (`pklnx-size-avatar`), `l` 40px (the avatar in a menu header, plan A5).
// The initials are `initials`, else the first letters of the first two words of `name`. With `aria-label`
// the avatar is an image with that name; without it, it is hidden from assistive technology (it stands
// next to the name it shows).
// Refs: forwardRef to the element (React 18.3 and 19).
import { forwardRef } from 'react';
import { cx } from './internal/cx.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

export const AVATAR_SIZES = ['m', 'l'];

// "Robert Pöhler" -> "RP", "pklnx" -> "P", "" -> "".
export function initialsOf(name) {
  const words = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((w) => Array.from(w)[0]).join('').toLocaleUpperCase();
}

export const Avatar = /* @__PURE__ */ forwardRef(function Avatar({ name, initials, size = 'm', className, 'aria-label': ariaLabel, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  const text = initials !== undefined && initials !== null ? initials : initialsOf(name);
  const a11y = ariaLabel ? { role: 'img', 'aria-label': ariaLabel } : { 'aria-hidden': true };
  return (
    <span {...rest} {...a11y} ref={markerRef} className={cx('pklnx-avatar', `pklnx-avatar--${AVATAR_SIZES.includes(size) ? size : 'm'}`, className)}>
      {text}
    </span>
  );
});
