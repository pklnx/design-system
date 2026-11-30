// NavigationSidebar (plan, part 5): the app's navigation, a `<nav>` landmark named by `aria-label`, with
// sections (`NavigationSection`, a header in `text-secondary`, footnote weight 700) of links
// (`NavigationLink`, on React Aria `Link`): an optional icon (`accent`), the label and an optional count
// (`pklnx-caption`, `text-secondary`). The current page's link carries `aria-current="page"` and is drawn
// as the rounded `selected` surface with everything in it `on-selected`, weight 600 (plan A5, "Selection").
// The sidebar is `surface`, 260px wide (`pklnx-size-sidebar`), padding 8px 10px; rows 8px 10px (11px 10px
// compact), gap 12px, radius-m; section headers 16px 10px 6px (plan A5, geometry). The link under the pointer
// lies on `highlight`; keyboard focus draws the inset ring of rows, `on-selected` on the current link.
// Below the `compact` breakpoint (640px; `presentation="auto"`, the default) the sidebar is a drawer from the
// left on React Aria `Modal`: a button (the panel icon, "Navigation öffnen" / "Open navigation") opens it;
// Escape, a press on the scrim, its close button or a press on a link closes it, and the focus returns to the
// button. `presentation="sidebar"` or `"drawer"` forces one; `isDrawerOpen`, `defaultDrawerOpen` and
// `onDrawerOpenChange` control the drawer, and `hideDrawerButton` leaves the button out (the app opens the
// drawer from a button of its own, in the AppHeader for example).
// Keyboard: Tab and Shift+Tab move through the links (native links); Enter follows one.
// Refs: forwardRef to the `<nav>` (React 18.3 and 19): in the sidebar layout and while the drawer is open; `null`
// while the drawer is closed (the `<nav>` is mounted only inside the open drawer).
import { createContext, forwardRef, useContext, useEffect, useId, useRef, useState } from 'react';
import { Dialog as AriaDialog, Link as AriaLink, Modal, ModalOverlay } from 'react-aria-components';
import { Button } from './Button.js';
import { PanelLeftIcon, XIcon } from './icons.js';
import { useStrings } from './strings.js';
import { cx } from './internal/cx.js';
import { hasContent } from './internal/Field.js';
import { COMPACT_QUERY, useMediaQuery } from './internal/useMediaQuery.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

export const SIDEBAR_PRESENTATIONS = ['auto', 'sidebar', 'drawer'];

// A press on a link inside the drawer closes it (the page it leads to replaces the one behind the drawer).
const DrawerCloseContext = /* @__PURE__ */ createContext(null);

export const NavigationSidebar = /* @__PURE__ */ forwardRef(function NavigationSidebar({
  presentation = 'auto', isDrawerOpen, defaultDrawerOpen = false, onDrawerOpenChange, hideDrawerButton = false,
  openLabel, closeLabel, className, children, 'aria-label': ariaLabel, ...rest
}, ref) {
  const markerRef = useAriaStyleMarker(ref);
  const strings = useStrings();
  const compact = useMediaQuery(COMPACT_QUERY);
  const mode = SIDEBAR_PRESENTATIONS.includes(presentation) ? presentation : 'auto';
  const drawer = mode === 'drawer' || (mode === 'auto' && compact);
  const [ownOpen, setOwnOpen] = useState(defaultDrawerOpen === true);
  const open = isDrawerOpen !== undefined ? isDrawerOpen === true : ownOpen;
  const setOpen = (next) => {
    if (isDrawerOpen === undefined) setOwnOpen(next);
    if (onDrawerOpenChange) onDrawerOpenChange(next);
  };
  // When the layout leaves the drawer while it is open (`presentation="auto"`, the viewport grows past
  // `compact`), the drawer closes: its own state is reset and a controlled drawer reports the close through
  // `onDrawerOpenChange(false)`, as for every other way it closes. Coming back below `compact` shows it
  // closed instead of opening it again by itself.
  const wasDrawer = useRef(drawer);
  useEffect(() => {
    if (wasDrawer.current && !drawer && open) setOpen(false);
    wasDrawer.current = drawer;
  });
  const nav = (
    <nav {...rest} ref={markerRef} aria-label={ariaLabel} className={cx('pklnx-sidebar', drawer && 'pklnx-sidebar--drawer', className)}>
      {children}
    </nav>
  );
  if (!drawer) return nav;
  return (
    <>
      {hideDrawerButton ? null : <Button variant="plain" icon={<PanelLeftIcon />} aria-label={openLabel || strings.openNavigation} aria-expanded={open} onPress={() => setOpen(true)} className="pklnx-sidebar-button" />}
      <ModalOverlay isOpen={open} onOpenChange={setOpen} isDismissable className="pklnx-scrim pklnx-drawer-overlay">
        <Modal className="pklnx-drawer">
          <AriaDialog aria-label={ariaLabel} className="pklnx-drawer__dialog">
            {({ close }) => (
              <DrawerCloseContext.Provider value={close}>
                <div className="pklnx-drawer__header">
                  <Button variant="plain" icon={<XIcon />} aria-label={closeLabel || strings.close} onPress={close} className="pklnx-drawer__close" />
                </div>
                {nav}
              </DrawerCloseContext.Provider>
            )}
          </AriaDialog>
        </Modal>
      </ModalOverlay>
    </>
  );
});

export const NavigationSection = /* @__PURE__ */ forwardRef(function NavigationSection({ title, className, children, 'aria-label': ariaLabel, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  const id = useId();
  const titled = hasContent(title);
  return (
    <div {...rest} ref={markerRef} className={cx('pklnx-sidebar-section', className)}>
      {titled ? <div id={id} className="pklnx-sidebar-section__header">{title}</div> : null}
      <ul className="pklnx-sidebar-section__links" aria-labelledby={titled ? id : undefined} aria-label={titled ? undefined : ariaLabel}>
        {children}
      </ul>
    </div>
  );
});

export const NavigationLink = /* @__PURE__ */ forwardRef(function NavigationLink({ icon, count, isCurrent = false, onPress, className, children, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  const close = useContext(DrawerCloseContext);
  return (
    <li className="pklnx-sidebar-section__item">
      <AriaLink
        {...rest}
        ref={markerRef}
        aria-current={isCurrent ? 'page' : undefined}
        onPress={(e) => {
          if (onPress) onPress(e);
          if (close) close();
        }}
        className={cx('pklnx-sidebar-link', className)}
      >
        {icon ? <span className="pklnx-sidebar-link__icon" aria-hidden="true">{icon}</span> : null}
        <span className="pklnx-sidebar-link__label">{children}</span>
        {/* A space between label and count: the link's name reads "Posteingang 12"; a flex container draws no
            white-space-only item. */}
        {hasContent(count) ? <>{' '}<span className="pklnx-sidebar-link__count">{count}</span></> : null}
      </AriaLink>
    </li>
  );
});
