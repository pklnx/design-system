// Menu (plan, part 3): React Aria `MenuTrigger` and `Menu` in the library's popover card. Items carry an
// optional icon and shortcut; sections carry a header; separators; single and multiple selection with a
// check mark (the non-colour cue of the selected state, plan A5); a `danger` item. The item under the
// keyboard or the pointer (`data-focused`) is the `highlight` row; keyboard focus (`data-focus-visible`)
// adds the inset ring of rows (plan A5, "State rules"), so it never reaches a neighbouring item (pklnx/design-system-legacy#119).
// Keyboard (React Aria): Enter, Space, ArrowDown or ArrowUp on the trigger opens the menu (ArrowUp on the
// last item); arrow keys move, Home and End jump, typing a letter moves to the next item that starts with
// it, Enter or Space activates, Escape closes; focus returns to the trigger.
// Refs: forwardRef on Menu, MenuItem, MenuSection and MenuSeparator (React 18.3 and 19).
import { forwardRef } from 'react';
import { Header, Keyboard, Menu as AriaMenu, MenuItem as AriaMenuItem, MenuSection as AriaMenuSection, MenuTrigger as AriaMenuTrigger, Separator, Text } from 'react-aria-components';
import { CheckIcon } from './icons.js';
import { PopoverSurface } from './Popover.js';
import { cx } from './internal/cx.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

// The trigger renders no element of its own: its first child is the pressable (a Button), the second the Menu.
export function MenuTrigger(props) {
  useAriaStyleMarker();
  return <AriaMenuTrigger {...props} />;
}

export const Menu = /* @__PURE__ */ forwardRef(function Menu({ placement = 'bottom start', className, children, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  return (
    <PopoverSurface placement={placement} className="pklnx-popover--menu">
      <AriaMenu {...rest} ref={markerRef} className={cx('pklnx-menu', className)}>
        {children}
      </AriaMenu>
    </PopoverSurface>
  );
});

const ITEM_VARIANTS = ['default', 'danger'];

export const MenuItem = /* @__PURE__ */ forwardRef(function MenuItem({ icon, shortcut, variant = 'default', textValue, children, className, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  // Typeahead and the accessible name read textValue; a plain string label is its own.
  const text = textValue !== undefined ? textValue : typeof children === 'string' ? children : undefined;
  return (
    <AriaMenuItem
      {...rest}
      ref={markerRef}
      textValue={text}
      className={cx('pklnx-menu-item', ITEM_VARIANTS.includes(variant) && variant !== 'default' && `pklnx-menu-item--${variant}`, icon && 'pklnx-menu-item--with-icon', className)}
    >
      {({ selectionMode }) => (
        <>
          {selectionMode !== 'none' ? <span className="pklnx-menu-item__check" aria-hidden="true"><CheckIcon /></span> : null}
          {icon ? <span className="pklnx-menu-item__icon" aria-hidden="true">{icon}</span> : null}
          <Text slot="label" className="pklnx-menu-item__label">{children}</Text>
          {shortcut ? <Keyboard className="pklnx-menu-item__shortcut">{shortcut}</Keyboard> : null}
        </>
      )}
    </AriaMenuItem>
  );
});

export const MenuSection = /* @__PURE__ */ forwardRef(function MenuSection({ title, className, children, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  return (
    <AriaMenuSection {...rest} ref={markerRef} className={cx('pklnx-menu-section', className)}>
      {title !== undefined && title !== null ? <Header className="pklnx-menu-section__header">{title}</Header> : null}
      {children}
    </AriaMenuSection>
  );
});

export const MenuSeparator = /* @__PURE__ */ forwardRef(function MenuSeparator({ className, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  return <Separator {...rest} ref={markerRef} className={cx('pklnx-menu-separator', className)} />;
});
