// AccountSwitcher (plan, part 5; draft variant A): a card button with the account tile, the account's name
// and its count that opens a Menu (part 3): "All accounts", the accounts, a separator and "Add account".
// One choice at a time (single selection; the chosen entry carries the menu's check mark). `value` is the
// chosen account's id, or null for all accounts; `onChange` reports a new choice. Remembering the choice is
// the app's job. "Add account" runs `onAddAccount`; it is left out without it. `allAccounts` (default true)
// shows the "All accounts" entry; its count is `allCount`.
// Look: the card is `surface` with radius-xl and shadow-card, padding 10px 12px (plan A5, geometry); the
// tile is 30px with radius 9px, the initials (or the users icon for all accounts) `on-accent` on `accent`;
// the name `text` in `pklnx-row` type at weight 600, the count `text-secondary` in `pklnx-caption`, the
// chevron `text-secondary`. Under the pointer the card lies on `highlight` over `surface`; the focus ring
// lies outside the card (a control, plan A5). The entries are menu items: the inset ring of rows.
// Keyboard (React Aria): Enter, Space or the arrow keys on the card open the menu; arrows, Home, End and
// typeahead move, Enter or Space chooses and closes; Escape closes; the focus returns to the card.
// Strings: "Alle Konten" / "All accounts", "Konto hinzufügen" / "Add account" (A7); props override them.
// Refs: forwardRef to the card button (React 18.3 and 19).
import { forwardRef, useState } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { initialsOf } from './Avatar.js';
import { ChevronDownIcon, PlusIcon, UsersIcon } from './icons.js';
import { Menu, MenuItem, MenuSection, MenuSeparator, MenuTrigger } from './Menu.js';
import { useStrings } from './strings.js';
import { cx } from './internal/cx.js';
import { hasContent } from './internal/Field.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

// The menu keys of "All accounts" (null outside: `value` and `onChange`) and of "Add account".
const ALL = 'pklnx:all-accounts';
const ADD = 'pklnx:add-account';

export const AccountSwitcher = /* @__PURE__ */ forwardRef(function AccountSwitcher({
  accounts = [], value, defaultValue = null, onChange, onAddAccount, allAccounts = true, allCount,
  accountsLabel, allAccountsLabel, addAccountLabel, isOpen, defaultOpen, onOpenChange, className, ...rest
}, ref) {
  const markerRef = useAriaStyleMarker(ref);
  const strings = useStrings();
  const list = Array.isArray(accounts) ? accounts : [];
  const [own, setOwn] = useState(defaultValue);
  const chosen = value !== undefined ? value : own;
  const current = chosen === null || chosen === undefined ? null : list.find((a) => a.id === chosen) ?? null;
  const all = allAccountsLabel || strings.allAccounts;
  const showAll = allAccounts !== false;
  const name = current ? current.name : all;
  const count = current ? current.count : allCount;
  const choose = (keys) => {
    const [key] = keys;
    if (key === undefined) return;
    const next = key === ALL ? null : key;
    if (next === chosen) return;
    if (value === undefined) setOwn(next);
    if (onChange) onChange(next);
  };
  const trigger = {};
  if (isOpen !== undefined) trigger.isOpen = isOpen;
  if (defaultOpen !== undefined) trigger.defaultOpen = defaultOpen;
  if (onOpenChange !== undefined) trigger.onOpenChange = onOpenChange;
  return (
    <MenuTrigger {...trigger}>
      <AriaButton {...rest} ref={markerRef} className={cx('pklnx-account-switcher', className)}>
        <span className="pklnx-account-switcher__tile" aria-hidden="true">{current ? (current.initials ?? initialsOf(current.name)) : <UsersIcon />}</span>
        <span className="pklnx-account-switcher__name">{name}</span>
        {/* A space between name and count: the accessible name reads "Privat 12"; a flex container draws no
            white-space-only item. */}
        {hasContent(count) ? <>{' '}<span className="pklnx-account-switcher__count">{count}</span></> : null}
        <span className="pklnx-account-switcher__chevron" aria-hidden="true"><ChevronDownIcon /></span>
      </AriaButton>
      <Menu className="pklnx-account-switcher__menu">
        <MenuSection aria-label={accountsLabel || strings.accounts} selectionMode="single" disallowEmptySelection selectedKeys={[current ? current.id : ALL]} onSelectionChange={choose}>
          {showAll ? <MenuItem id={ALL} textValue={all}>{all}</MenuItem> : null}
          {list.map((a) => <MenuItem key={a.id} id={a.id} textValue={a.name}>{a.name}</MenuItem>)}
        </MenuSection>
        {onAddAccount ? <MenuSeparator /> : null}
        {onAddAccount ? <MenuItem id={ADD} icon={<PlusIcon />} onAction={onAddAccount}>{addAccountLabel || strings.addAccount}</MenuItem> : null}
      </Menu>
    </MenuTrigger>
  );
});
