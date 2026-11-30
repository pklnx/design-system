// AppHeader (plan, part 5): the app's top bar, a `<header>` landmark with three slots: `brand` (the
// wordmark, at the start), `search` (a SearchField, in the middle, at most 380px wide) and `actions` (buttons,
// at the end); `children` go between search and actions. It is translucent (`pklnx-header`) with the header
// blur (`pklnx-blur-header`, `backdrop-filter`), `surface` where the browser cannot blur; 56px high (54px
// compact, `pklnx-size-header`), padding 0 18px (0 16px compact), a `separator` hairline at its lower edge,
// and it stays at the top of its scroll container (`position: sticky`). Text on it is `text`, header actions
// `accent` (text and accent on `header@ground`, FOUNDATION_PAIRS); a SearchField in it keeps its 3:1
// boundary (`control-border` on `header@ground`).
// Refs: forwardRef to the `<header>` (React 18.3 and 19).
import { forwardRef } from 'react';
import { cx } from './internal/cx.js';
import { hasContent } from './internal/Field.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

export const AppHeader = /* @__PURE__ */ forwardRef(function AppHeader({ brand, search, actions, className, children, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  return (
    <header {...rest} ref={markerRef} className={cx('pklnx-app-header', className)}>
      {hasContent(brand) ? <div className="pklnx-app-header__brand">{brand}</div> : null}
      {hasContent(search) ? <div className="pklnx-app-header__search">{search}</div> : null}
      {children}
      {hasContent(actions) ? <div className="pklnx-app-header__actions">{actions}</div> : null}
    </header>
  );
});
