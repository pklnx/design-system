/** pklnx component library (design-system #4): `@pklnx/design-system/ui`. React 18.3 or 19, on React Aria Components. */
import type * as React from 'react';

/** A press of a Button, from React Aria (mouse, pen, touch, keyboard or a screen reader's virtual click). */
export interface PressEvent { type: 'pressstart' | 'pressend' | 'pressup' | 'press'; pointerType: 'mouse' | 'pen' | 'touch' | 'keyboard' | 'virtual'; target: Element; shiftKey: boolean; ctrlKey: boolean; metaKey: boolean; altKey: boolean; }

export type ButtonVariant = 'primary' | 'secondary' | 'plain' | 'danger';
/** The props every Button takes. `href` renders a link (React Aria `Link`), else a button (React Aria `Button`). */
export interface ButtonBaseProps { variant?: ButtonVariant; size?: 'm' | 'l'; icon?: React.ReactNode; href?: string; target?: string; rel?: string; onPress?: (e: PressEvent) => void; isDisabled?: boolean; type?: 'button' | 'submit' | 'reset'; form?: string; autoFocus?: boolean; id?: string; className?: string; 'aria-label'?: string; 'aria-describedby'?: string; 'aria-expanded'?: boolean; 'aria-haspopup'?: boolean | 'menu' | 'dialog' | 'listbox'; }
/** Button: primary, secondary (default), plain or danger; size m (36px) or l (44px). A label, or an icon alone with `aria-label`. */
export type ButtonProps = ButtonBaseProps & ({ children: React.ReactNode } | { children?: undefined; icon: React.ReactNode; 'aria-label': string });
export declare function Button(props: ButtonProps): React.ReactElement;

/** Card: a surface with radius-xl and shadow-card. */
export interface CardProps { as?: 'div' | 'section' | 'article' | 'aside'; id?: string; className?: string; children?: React.ReactNode; 'aria-label'?: string; 'aria-labelledby'?: string; }
export declare function Card(props: CardProps): React.ReactElement;

/** A segment: a label, or an icon alone with `aria-label`. */
export type SegmentedItem<K extends string = string> = { id: K; isDisabled?: boolean } & ({ label: React.ReactNode; icon?: React.ReactNode; 'aria-label'?: string } | { label?: undefined; icon: React.ReactNode; 'aria-label': string });
/** SegmentedControl: one of a few choices, never none (React Aria ToggleButtonGroup). Needs `aria-label` or `aria-labelledby`. */
export type SegmentedControlProps<K extends string = string> = { items: SegmentedItem<K>[]; value?: NoInfer<K>; defaultValue?: NoInfer<K>; onChange?: (value: K) => void; isDisabled?: boolean; size?: 'm' | 'l'; id?: string; className?: string } & ({ 'aria-label': string } | { 'aria-labelledby': string });
export declare function SegmentedControl<K extends string = string>(props: SegmentedControlProps<K>): React.ReactElement;

export type ColorScheme = 'system' | 'light' | 'dark';
/** AppearanceSwitch: System, Light, Dark. Shows and sets the document's scheme unless `value` or `applyToDocument={false}`; `onChange` reports the choice. Labels in German or English after the locale; `labels` overrides them. */
export interface AppearanceSwitchProps { value?: ColorScheme; onChange?: (scheme: ColorScheme) => void; applyToDocument?: boolean; iconOnly?: boolean; labels?: { appearance?: string; system?: string; light?: string; dark?: string }; size?: 'm' | 'l'; isDisabled?: boolean; id?: string; className?: string; 'aria-label'?: string; }
export declare function AppearanceSwitch(props: AppearanceSwitchProps): React.ReactElement;

/** Lucide icon by name, 24px grid drawn at `size` (default 20). With `label` an image with that name, else hidden from assistive technology. Apps import the named icons (`SearchIcon`), which tree-shake. */
export interface IconProps { name: IconName; size?: number | string; label?: string; className?: string; }
export declare function Icon(props: IconProps): React.ReactElement | null;

/** A key of a menu item or section (React Aria). */
export type Key = string | number;
/** A selection of menu items: the keys, or every item. */
export type Selection = 'all' | Set<Key>;
/** Where a popover or menu opens next to its trigger (React Aria's placements). */
export type Placement = 'bottom' | 'bottom start' | 'bottom end' | 'top' | 'top start' | 'top end' | 'start' | 'start top' | 'start bottom' | 'end' | 'end top' | 'end bottom' | 'left' | 'left top' | 'left bottom' | 'right' | 'right top' | 'right bottom';
/** What an overlay's content receives when it is a function: `close` closes the overlay. */
export interface OverlayRenderProps { close: () => void; }

/** DialogTrigger: opens the Dialog or Popover it holds when its first child, a Button, is pressed. */
export interface DialogTriggerProps { children: React.ReactNode; isOpen?: boolean; defaultOpen?: boolean; onOpenChange?: (isOpen: boolean) => void; }
export declare function DialogTrigger(props: DialogTriggerProps): React.ReactElement;

/** Popover: a floating card next to its trigger (inside a DialogTrigger) whose content is a dialog. Needs `aria-label` or `aria-labelledby`. The ref reaches the popover element. */
export type PopoverProps = { children: React.ReactNode | ((props: OverlayRenderProps) => React.ReactNode); placement?: Placement; offset?: number; id?: string; className?: string; isNonModal?: boolean } & ({ 'aria-label': string } | { 'aria-labelledby': string });
export declare function Popover(props: PopoverProps & React.RefAttributes<HTMLElement>): React.ReactElement;

export type DialogPresentation = 'auto' | 'dialog' | 'sheet';
/** Dialog: a modal dialog with a title, a close button, a body and actions; `presentation` `auto` (default: a bottom sheet below 640px, else a centred dialog; decided when it opens and kept until it closes), `dialog` or `sheet`. Dismissing depends on the presentation: see `isDismissable` and `isKeyboardDismissDisabled`. The ref reaches the dialog element. */
export interface DialogProps {
  title: React.ReactNode;
  children?: React.ReactNode | ((props: OverlayRenderProps) => React.ReactNode);
  actions?: React.ReactNode | ((props: OverlayRenderProps) => React.ReactNode);
  /** `auto` (default): a bottom sheet below 640px, else a centred dialog, decided when the dialog opens and kept until it closes; `dialog` and `sheet` force one. */
  presentation?: DialogPresentation;
  /** A press on the scrim closes the dialog. Centred dialog: also with `isKeyboardDismissDisabled`. Sheet: not with `isKeyboardDismissDisabled`, which blocks it there (React Aria's `preventDismissal`). Default false. */
  isDismissable?: boolean;
  /** Escape does not close the dialog. On a sheet it also stops the swipe down and the press on the scrim (even with `isDismissable`). Only Dialog declares it: Escape always closes a Popover or a Menu. Default false. */
  isKeyboardDismissDisabled?: boolean;
  isOpen?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  closeLabel?: string;
  hideCloseButton?: boolean;
  /** `alertdialog` for a destructive confirmation; give it `aria-describedby` with the id of its message. */
  role?: 'dialog' | 'alertdialog';
  id?: string;
  className?: string;
  /** The id of the element that describes the dialog; an `alertdialog` sets it on its message. */
  'aria-describedby'?: string;
}
export declare function Dialog(props: DialogProps & React.RefAttributes<HTMLElement>): React.ReactElement;

/** MenuTrigger: opens the Menu it holds when its first child, a Button, is pressed (or on ArrowDown and ArrowUp). */
export interface MenuTriggerProps { children: React.ReactNode; isOpen?: boolean; defaultOpen?: boolean; onOpenChange?: (isOpen: boolean) => void; trigger?: 'press' | 'longPress'; }
export declare function MenuTrigger(props: MenuTriggerProps): React.ReactElement;

/** Menu: the list of a MenuTrigger, in the popover card; React Aria names it after its trigger. `onAction` reports the pressed item; with `selectionMode` the items carry a check mark. The ref reaches the menu element. */
export interface MenuProps { children: React.ReactNode; onAction?: (key: Key) => void; selectionMode?: 'none' | 'single' | 'multiple'; selectedKeys?: 'all' | Iterable<Key>; defaultSelectedKeys?: 'all' | Iterable<Key>; onSelectionChange?: (keys: Selection) => void; disallowEmptySelection?: boolean; disabledKeys?: Iterable<Key>; shouldCloseOnSelect?: boolean; placement?: Placement; autoFocus?: boolean | 'first' | 'last'; id?: string; className?: string; 'aria-label'?: string; }
export declare function Menu(props: MenuProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

/** MenuItem: a label with an optional icon before it and a shortcut after it; `variant="danger"` for destructive actions. A label that is not a plain string needs `textValue` (typeahead). The ref reaches the item element. */
export interface MenuItemProps { children: React.ReactNode; id?: Key; icon?: React.ReactNode; shortcut?: string; variant?: 'default' | 'danger'; textValue?: string; isDisabled?: boolean; onAction?: () => void; href?: string; target?: string; className?: string; 'aria-label'?: string; }
export declare function MenuItem(props: MenuItemProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

/** MenuSection: a group of items with a header (`title`), or with `aria-label` when it has none; it can have a selection of its own. */
export type MenuSectionProps = { children: React.ReactNode; id?: Key; selectionMode?: 'none' | 'single' | 'multiple'; selectedKeys?: 'all' | Iterable<Key>; defaultSelectedKeys?: 'all' | Iterable<Key>; onSelectionChange?: (keys: Selection) => void; disallowEmptySelection?: boolean; className?: string } & ({ title: React.ReactNode; 'aria-label'?: string } | { title?: undefined; 'aria-label': string });
export declare function MenuSection(props: MenuSectionProps & React.RefAttributes<HTMLElement>): React.ReactElement;

/** MenuSeparator: a hairline between items or sections. */
export interface MenuSeparatorProps { className?: string; }
export declare function MenuSeparator(props: MenuSeparatorProps & React.RefAttributes<HTMLElement>): React.ReactElement;

/** How a field is named: a visible `label`, or `aria-label` or `aria-labelledby` when it shows none. */
export type FieldLabelProps = { label: React.ReactNode; 'aria-label'?: string; 'aria-labelledby'?: string } | { label?: undefined; 'aria-label': string; 'aria-labelledby'?: string } | { label?: undefined; 'aria-label'?: string; 'aria-labelledby': string };
/** What every field takes besides its name. */
export interface FieldBaseProps {
  /** Help text below the field, in `text-secondary`, linked to the field (aria-describedby). */
  description?: React.ReactNode;
  /** An error text: the field is invalid (its boundary `danger`) and shows the text below it in `danger`, linked to the field. */
  error?: React.ReactNode;
  /** Marks the field invalid with or without an `error` text; `false` keeps it valid although an `error` is given. */
  isInvalid?: boolean;
  isDisabled?: boolean;
  isRequired?: boolean;
  name?: string;
  autoFocus?: boolean;
  /** Where the id goes: on the input of TextField, SearchField and Checkbox, on the trigger button of Select, on the group element (`role="radiogroup"`) of RadioGroup. */
  id?: string;
  className?: string;
  'aria-describedby'?: string;
}

/** The props of TextField without its name. */
export interface TextFieldBaseProps extends FieldBaseProps {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** A text area (React Aria `TextArea`) instead of a one-line input; `rows` sets its height (default 4). */
  multiline?: boolean;
  rows?: number;
  type?: 'text' | 'email' | 'password' | 'tel' | 'url';
  placeholder?: string;
  isReadOnly?: boolean;
  autoComplete?: string;
  inputMode?: 'none' | 'text' | 'tel' | 'url' | 'email' | 'numeric' | 'decimal' | 'search';
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  onFocus?: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  /** Reaches the input or the textarea (the component's ref reaches its root element). */
  inputRef?: React.Ref<HTMLInputElement | HTMLTextAreaElement>;
}
/** TextField: a label, the field, a description and an error (React Aria TextField); `multiline` for a text area. Needs `label`, `aria-label` or `aria-labelledby`. The ref reaches the root element. */
export type TextFieldProps = TextFieldBaseProps & FieldLabelProps;
export declare function TextField(props: TextFieldProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

/** The props of SearchField without its name. */
export interface SearchFieldBaseProps extends FieldBaseProps {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Enter in the field. */
  onSubmit?: (value: string) => void;
  /** Escape or the clear button emptied the field. */
  onClear?: () => void;
  placeholder?: string;
  isReadOnly?: boolean;
  /** The label of the clear button; default React Aria's ("Suche zurücksetzen", "Clear search", localized). */
  clearLabel?: string;
  /** Reaches the input (the component's ref reaches its root element). */
  inputRef?: React.Ref<HTMLInputElement>;
}
/** SearchField: the search icon, the input and a clear button on the fill ground with the 3:1 boundary; Escape clears it. Needs `label`, `aria-label` or `aria-labelledby`. The ref reaches the root element. */
export type SearchFieldProps = SearchFieldBaseProps & FieldLabelProps;
export declare function SearchField(props: SearchFieldProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

/** The props of Select without its name. */
export interface SelectBaseProps extends FieldBaseProps {
  /** The options: SelectItem elements. */
  children: React.ReactNode;
  /** The chosen option's id (controlled); null for none. */
  value?: Key | null;
  defaultValue?: Key | null;
  onChange?: (value: Key | null) => void;
  /** Shown while no option is chosen, in `text-secondary`; default React Aria's (localized). */
  placeholder?: string;
  disabledKeys?: Iterable<Key>;
  isOpen?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
}
/** Select: a field that opens a list of options in the popover card (a modal overlay); the chosen option carries a check mark. Needs `label`, `aria-label` or `aria-labelledby`. The ref reaches the root element. */
export type SelectProps = SelectBaseProps & FieldLabelProps;
export declare function Select(props: SelectProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

/** SelectItem: an option of a Select. A label that is not a plain string needs `textValue` (the trigger shows it; typeahead reads it). The ref reaches the option element. */
export interface SelectItemProps { id: Key; children: React.ReactNode; textValue?: string; isDisabled?: boolean; className?: string; 'aria-label'?: string; }
export declare function SelectItem(props: SelectItemProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

/** The props of Checkbox without its name. */
export interface CheckboxBaseProps extends FieldBaseProps {
  isSelected?: boolean;
  defaultSelected?: boolean;
  onChange?: (isSelected: boolean) => void;
  /** "Some of them": a dash instead of the check mark (the input's `indeterminate`, read as mixed). */
  isIndeterminate?: boolean;
  isReadOnly?: boolean;
  /** The value sent with a form. */
  value?: string;
}
/** Checkbox: a box with its label (children); checked and indeterminate fill it with the accent. Needs children or `aria-label`. The ref reaches the root element. */
export type CheckboxProps = CheckboxBaseProps & ({ children: React.ReactNode; 'aria-label'?: string } | { children?: undefined; 'aria-label': string });
export declare function Checkbox(props: CheckboxProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

/** The props of RadioGroup without its name. */
export interface RadioGroupBaseProps extends FieldBaseProps {
  /** The Radio elements. */
  children: React.ReactNode;
  /** The chosen radio's value (controlled); null for none. */
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (value: string) => void;
  /** `vertical` (default) stacks the options, `horizontal` lines them up. */
  orientation?: 'vertical' | 'horizontal';
  isReadOnly?: boolean;
}
/** RadioGroup: one choice out of a few visible options (Radio). Needs `label`, `aria-label` or `aria-labelledby`. The ref reaches the root element. */
export type RadioGroupProps = RadioGroupBaseProps & FieldLabelProps;
export declare function RadioGroup(props: RadioGroupProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

/** Radio: an option of a RadioGroup, with its label (children) and an optional description. Needs children or `aria-label`. The ref reaches the root element. */
export type RadioProps = { value: string; description?: React.ReactNode; isDisabled?: boolean; autoFocus?: boolean; id?: string; className?: string } & ({ children: React.ReactNode; 'aria-label'?: string } | { children?: undefined; 'aria-label': string });
export declare function Radio(props: RadioProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

/** Switch: an on/off setting that takes effect at once, with its label (children) and an optional description. Needs children or `aria-label`. The ref reaches the root element. */
export type SwitchProps = { isSelected?: boolean; defaultSelected?: boolean; onChange?: (isSelected: boolean) => void; description?: React.ReactNode; isDisabled?: boolean; isReadOnly?: boolean; name?: string; value?: string; autoFocus?: boolean; id?: string; className?: string; 'aria-describedby'?: string } & ({ children: React.ReactNode; 'aria-label'?: string } | { children?: undefined; 'aria-label': string });
export declare function Switch(props: SwitchProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

/** List: rows on React Aria GridList, in ListSections with a header; the default list draws a selected row as the `selected` surface, `variant="message"` (the message list) on `accent-subtle`. Arrow keys, Home, End and typeahead move; Space selects, Enter selects or runs `onAction`. Needs `aria-label` or `aria-labelledby`. The ref reaches the grid element. */
export type ListProps = {
  children: React.ReactNode;
  /** `default`: the `selected` surface for a selected row; `message`: `accent-subtle`, hairlines between rows. */
  variant?: 'default' | 'message';
  selectionMode?: 'none' | 'single' | 'multiple';
  /** `toggle` (default): a press adds or removes a row; `replace`: a press or an arrow key replaces the selection. */
  selectionBehavior?: 'toggle' | 'replace';
  selectedKeys?: 'all' | Iterable<Key>;
  defaultSelectedKeys?: 'all' | Iterable<Key>;
  onSelectionChange?: (keys: Selection) => void;
  disallowEmptySelection?: boolean;
  disabledKeys?: Iterable<Key>;
  /** Enter or a press on a row (when it does not select). */
  onAction?: (key: Key) => void;
  autoFocus?: boolean;
  id?: string;
  className?: string;
} & ({ 'aria-label': string } | { 'aria-labelledby': string });
export declare function List(props: ListProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

/** ListSection: a group of rows with a header (`title`), or with `aria-label` when it has none. */
export type ListSectionProps = { children: React.ReactNode; id?: Key; className?: string } & ({ title: React.ReactNode; 'aria-label'?: string } | { title?: undefined; 'aria-label': string });
export declare function ListSection(props: ListSectionProps & React.RefAttributes<HTMLElement>): React.ReactElement;

/** ListItem: a row with an optional icon, its label, an optional second line (`description`), an optional count and an optional chevron. A label that is not a plain string needs `textValue` (typeahead and the row's name). A count joins the row's name ("Posteingang 12") unless `aria-label` is given. `href` makes the row a link. The ref reaches the row element. */
export interface ListItemProps { children: React.ReactNode; id?: Key; icon?: React.ReactNode; description?: React.ReactNode; count?: React.ReactNode; chevron?: boolean; textValue?: string; isDisabled?: boolean; onAction?: () => void; href?: string; target?: string; className?: string; 'aria-label'?: string; }
export declare function ListItem(props: ListItemProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

/** Tabs: a TabList and the TabPanels it switches between (React Aria Tabs). The ref reaches the root element. */
export interface TabsProps { children: React.ReactNode; selectedKey?: Key | null; defaultSelectedKey?: Key; onSelectionChange?: (key: Key) => void; disabledKeys?: Iterable<Key>; isDisabled?: boolean; /** `automatic` (default): the arrow keys select; `manual`: they move the focus, Enter or Space selects. */ keyboardActivation?: 'automatic' | 'manual'; orientation?: 'horizontal' | 'vertical'; id?: string; className?: string; }
export declare function Tabs(props: TabsProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

/** TabList: the row of Tabs. Needs `aria-label` or `aria-labelledby`. */
export type TabListProps = { children: React.ReactNode; className?: string } & ({ 'aria-label': string } | { 'aria-labelledby': string });
export declare function TabList(props: TabListProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

/** Tab: a label with an optional icon before it; `id` matches its TabPanel. */
export interface TabProps { id: Key; children: React.ReactNode; icon?: React.ReactNode; isDisabled?: boolean; href?: string; className?: string; 'aria-label'?: string; }
export declare function Tab(props: TabProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

/** TabPanel: the content of the Tab with the same `id`; it is drawn while its tab is selected. */
export interface TabPanelProps { id: Key; children: React.ReactNode; shouldForceMount?: boolean; className?: string; }
export declare function TabPanel(props: TabPanelProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

export type SidebarPresentation = 'auto' | 'sidebar' | 'drawer';
/** NavigationSidebar: a `<nav>` landmark with NavigationSections of NavigationLinks; below 640px (`presentation="auto"`, the default) a drawer from the left, opened by its button. Needs `aria-label`. The ref reaches the `<nav>` in the sidebar layout and while the drawer is open; it is `null` while the drawer is closed (the `<nav>` is mounted only inside the open drawer). */
export interface NavigationSidebarProps {
  children: React.ReactNode;
  'aria-label': string;
  /** `auto` (default): the drawer below 640px, else the sidebar; `sidebar` and `drawer` force one. */
  presentation?: SidebarPresentation;
  isDrawerOpen?: boolean;
  defaultDrawerOpen?: boolean;
  onDrawerOpenChange?: (isOpen: boolean) => void;
  /** Leaves out the button that opens the drawer (the app opens it with `isDrawerOpen` from a button of its own). */
  hideDrawerButton?: boolean;
  /** The label of the button that opens the drawer; default "Navigation öffnen" / "Open navigation". */
  openLabel?: string;
  /** The label of the drawer's close button; default "Schließen" / "Close". */
  closeLabel?: string;
  id?: string;
  className?: string;
}
export declare function NavigationSidebar(props: NavigationSidebarProps & React.RefAttributes<HTMLElement>): React.ReactElement;

/** NavigationSection: a list of links with a header (`title`), or with `aria-label` when it has none. */
export type NavigationSectionProps = { children: React.ReactNode; id?: string; className?: string } & ({ title: React.ReactNode; 'aria-label'?: string } | { title?: undefined; 'aria-label': string });
export declare function NavigationSection(props: NavigationSectionProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

/** NavigationLink: a link of the sidebar with an optional icon and count; `isCurrent` marks the current page (`aria-current="page"`, the `selected` surface). In the drawer a press closes the drawer. The ref reaches the link element. */
export interface NavigationLinkProps { href: string; children: React.ReactNode; icon?: React.ReactNode; count?: React.ReactNode; isCurrent?: boolean; onPress?: (e: PressEvent) => void; target?: string; rel?: string; isDisabled?: boolean; className?: string; 'aria-label'?: string; }
export declare function NavigationLink(props: NavigationLinkProps & React.RefAttributes<HTMLAnchorElement>): React.ReactElement;

/** An account of the AccountSwitcher: its id, name, optional count and initials (default: from the name). */
export interface Account { id: string; name: string; count?: React.ReactNode; initials?: string; }
/** AccountSwitcher: a card button with the chosen account's tile, name and count that opens a menu: "All accounts", the accounts, "Add account". `value` is the chosen account's id or null for all accounts; `onChange` reports a new choice (remembering it is the app's job). The ref reaches the card button. */
export interface AccountSwitcherProps {
  accounts: Account[];
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (value: string | null) => void;
  /** Shows "Add account" after a separator; runs on its press. */
  onAddAccount?: () => void;
  /** Shows "All accounts" (default true). */
  allAccounts?: boolean;
  /** The count shown while all accounts are chosen. */
  allCount?: React.ReactNode;
  /** The name of the group of accounts in the menu; default "Konten" / "Accounts". */
  accountsLabel?: string;
  /** Default "Alle Konten" / "All accounts". */
  allAccountsLabel?: string;
  /** Default "Konto hinzufügen" / "Add account". */
  addAccountLabel?: string;
  isOpen?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  isDisabled?: boolean;
  id?: string;
  className?: string;
}
export declare function AccountSwitcher(props: AccountSwitcherProps & React.RefAttributes<HTMLButtonElement>): React.ReactElement;

/** Avatar: initials on the accent, round; `m` 32px (default), `l` 40px. With `aria-label` an image with that name, else hidden from assistive technology. The ref reaches the element. */
export type AvatarProps = { size?: 'm' | 'l'; id?: string; className?: string; 'aria-label'?: string } & ({ name: string; initials?: string } | { name?: string; initials: string });
export declare function Avatar(props: AvatarProps & React.RefAttributes<HTMLSpanElement>): React.ReactElement;

/** AppHeader: the translucent top bar, a `<header>` landmark with the slots `brand`, `search` and `actions` (children go between search and actions). The ref reaches the `<header>`. */
export interface AppHeaderProps { brand?: React.ReactNode; search?: React.ReactNode; actions?: React.ReactNode; children?: React.ReactNode; id?: string; className?: string; 'aria-label'?: string; }
export declare function AppHeader(props: AppHeaderProps & React.RefAttributes<HTMLElement>): React.ReactElement;

/** TagGroup: tags in a row (React Aria TagGroup). With `onRemove` every tag carries a remove button and Delete or Backspace removes the focused tag; with `selectionMode` tags can be selected. Needs `label`, `aria-label` or `aria-labelledby`. The ref reaches the group element. */
export type TagGroupProps = {
  children: React.ReactNode;
  /** Called with the keys of the tags to remove (the remove button, Delete or Backspace); removing them is the app's job. */
  onRemove?: (keys: Set<Key>) => void;
  selectionMode?: 'none' | 'single' | 'multiple';
  selectedKeys?: 'all' | Iterable<Key>;
  defaultSelectedKeys?: 'all' | Iterable<Key>;
  onSelectionChange?: (keys: Selection) => void;
  disallowEmptySelection?: boolean;
  disabledKeys?: Iterable<Key>;
  description?: React.ReactNode;
  /** What the group shows without tags. */
  renderEmptyState?: () => React.ReactNode;
  id?: string;
  className?: string;
} & FieldLabelProps;
export declare function TagGroup(props: TagGroupProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

/** Tag: one tag of a TagGroup; `textValue` names a tag whose label is not a string. The ref reaches the tag element. */
export interface TagProps { id: Key; children: React.ReactNode; textValue?: string; isDisabled?: boolean; href?: string; className?: string; 'aria-label'?: string; }
export declare function Tag(props: TagProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

/** The status of a Notification or a toast: drawn with its icon and word; `info` in the accent. */
export type NotificationStatus = 'info' | 'success' | 'warning' | 'danger';
/** Notification: an inline message with a status icon and word; `role="status"` for info and success, `role="alert"` for warning and danger. `action` is drawn after the message; `onClose` adds a close button ("Schließen" / "Close"; removing the notification is the app's job). The ref reaches the notification element. */
export interface NotificationProps {
  children: React.ReactNode;
  /** Default `info`. */
  status?: NotificationStatus;
  /** Overrides the status word ("Hinweis", "Erfolg", "Warnung", "Fehler" / "Info", "Success", "Warning", "Error"). */
  statusLabel?: string;
  action?: React.ReactNode;
  onClose?: () => void;
  /** The label of the close button; default "Schließen" / "Close". */
  closeLabel?: string;
  id?: string;
  className?: string;
}
export declare function Notification(props: NotificationProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

/** A toast: its status (default `info`), an optional title, a description, and an override of the status word. */
export interface Toast { status?: NotificationStatus; title?: React.ReactNode; description?: React.ReactNode; statusLabel?: string; }
/** The options of one toast: `timeout` closes it after so many ms (5000 or more; paused while the pointer is over the region or the focus is in it); `onClose` runs when it closes. */
export interface ToastOptions { timeout?: number; onClose?: () => void; }
/** A queue of toasts for a ToastRegion. `add` shows a toast and returns its key; `close` closes it. */
export interface ToastQueue { add(toast: Toast, options?: ToastOptions): string; close(key: string): void; }
/** The options of createToastQueue: `maxVisibleToasts` (default 3) toasts are shown at a time, the rest wait. */
export interface CreateToastQueueOptions { maxVisibleToasts?: number; }
/** Makes a queue for a ToastRegion. */
export declare function createToastQueue(options?: CreateToastQueueOptions): ToastQueue;
/** ToastRegion: draws the toasts of its queue at the bottom right of the page, in a landmark region; each toast is announced (React Aria). The ref reaches the region element while a toast is shown. */
export interface ToastRegionProps { queue: ToastQueue; id?: string; className?: string; 'aria-label'?: string; }
export declare function ToastRegion(props: ToastRegionProps & React.RefAttributes<HTMLDivElement>): React.ReactElement | null;

/** ProgressBar: determinate (`value` from `minValue` to `maxValue`, default 0 to 100) or indeterminate, with a label and the value text. Needs `label`, `aria-label` or `aria-labelledby`. The ref reaches the progress bar element. */
export type ProgressBarProps = {
  value?: number;
  minValue?: number;
  maxValue?: number;
  isIndeterminate?: boolean;
  /** Shows the value text next to the label (default true; never for an indeterminate bar). */
  showValueLabel?: boolean;
  /** The value text instead of the formatted value ("3 von 10"). */
  valueLabel?: string;
  /** How the value is formatted (Intl.NumberFormat options; default a percentage). */
  formatOptions?: Intl.NumberFormatOptions;
  id?: string;
  className?: string;
} & FieldLabelProps;
export declare function ProgressBar(props: ProgressBarProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

/** Spinner: work of unknown length; `s` 16px, `m` 20px (default), `l` 32px. Named "Wird geladen" / "Loading" unless `aria-label` or `aria-labelledby`. The ref reaches the progress bar element. */
export interface SpinnerProps { size?: 's' | 'm' | 'l'; id?: string; className?: string; 'aria-label'?: string; 'aria-labelledby'?: string; }
export declare function Spinner(props: SpinnerProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

/** Skeleton: while `isLoading` (default true) it is `aria-busy`, says "Wird geladen" / "Loading" (`label`) and draws `shapes`, hidden from assistive technology; then it draws its children. The ref reaches the container. */
export interface SkeletonProps { isLoading?: boolean; shapes?: React.ReactNode; label?: string; children?: React.ReactNode; id?: string; className?: string; }
export declare function Skeleton(props: SkeletonProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

/** SkeletonShape: a placeholder shape, hidden from assistive technology: `text` (default; `lines` lines, the last shorter), `circle` or `rect`; `width` and `height` as px numbers or CSS lengths. The ref reaches the shape (or the group of lines). */
export interface SkeletonShapeProps { variant?: 'text' | 'circle' | 'rect'; width?: number | string; height?: number | string; lines?: number; className?: string; }
export declare function SkeletonShape(props: SkeletonShapeProps & React.RefAttributes<HTMLSpanElement>): React.ReactElement;

/** The sorted column and its direction (React Aria). */
export interface SortDescriptor { column: Key; direction: 'ascending' | 'descending'; }
/** Table: column headers, sortable columns (`aria-sort`), rows with an optional selection (a checkbox per row, the selected row on `accent-subtle` at weight 600), an empty state; every cell `tabular-nums` (React Aria Table). Needs `aria-label` or `aria-labelledby`, and one TableColumn with `isRowHeader`. It draws no scroll container. The ref reaches the `<table>`. */
export type TableProps = {
  children: React.ReactNode;
  selectionMode?: 'none' | 'single' | 'multiple';
  selectedKeys?: 'all' | Iterable<Key>;
  defaultSelectedKeys?: 'all' | Iterable<Key>;
  onSelectionChange?: (keys: Selection) => void;
  disallowEmptySelection?: boolean;
  disabledKeys?: Iterable<Key>;
  /** The sorted column (controlled); the app sorts the rows. */
  sortDescriptor?: SortDescriptor;
  onSortChange?: (descriptor: SortDescriptor) => void;
  /** Enter or a press on a row (when it does not select). */
  onRowAction?: (key: Key) => void;
  id?: string;
  className?: string;
} & ({ 'aria-label': string; 'aria-labelledby'?: string } | { 'aria-label'?: string; 'aria-labelledby': string });
export declare function Table(props: TableProps & React.RefAttributes<HTMLTableElement>): React.ReactElement;

/** TableHeader: the TableColumns; with a selection it adds the first column with the "select all" checkbox (`multiple`). `columns` with a function as children renders them from data. */
export type TableHeaderProps<T extends object = object> = { className?: string } & ({ children: React.ReactNode; columns?: undefined } | { columns: Iterable<T>; children: (column: T) => React.ReactElement });
export declare function TableHeader<T extends object = object>(props: TableHeaderProps<T> & React.RefAttributes<HTMLTableSectionElement>): React.ReactElement;

/** TableColumn: a column header. `isRowHeader` on the column whose cells name the rows; `allowsSorting` makes it sortable (a press or Enter; the sorted one shows a chevron); `align="end"` right-aligns it and its cells set the same. */
export interface TableColumnProps { children: React.ReactNode; id?: Key; isRowHeader?: boolean; allowsSorting?: boolean; align?: 'start' | 'end'; textValue?: string; width?: number | string; className?: string; }
export declare function TableColumn(props: TableColumnProps & React.RefAttributes<HTMLTableCellElement>): React.ReactElement;

/** TableBody: the TableRows; without rows it shows `renderEmptyState()`, else `emptyLabel`, else "Keine Einträge" / "No entries". `items` with a function as children renders the rows from data. */
export type TableBodyProps<T extends object = object> = { renderEmptyState?: () => React.ReactNode; emptyLabel?: React.ReactNode; className?: string } & ({ children?: React.ReactNode; items?: undefined } | { items: Iterable<T>; children: (item: T) => React.ReactElement });
export declare function TableBody<T extends object = object>(props: TableBodyProps<T> & React.RefAttributes<HTMLTableSectionElement>): React.ReactElement;

/** TableRow: a row of TableCells, one per column; with a selection it adds the checkbox cell first. `id` identifies it for the selection; `textValue` names it for typeahead. */
export interface TableRowProps { id: Key; children: React.ReactNode; textValue?: string; isDisabled?: boolean; onAction?: () => void; href?: string; className?: string; }
export declare function TableRow(props: TableRowProps & React.RefAttributes<HTMLTableRowElement>): React.ReactElement;

/** TableCell: one cell; `align="end"` as its column. */
export interface TableCellProps { children?: React.ReactNode; align?: 'start' | 'end'; textValue?: string; colSpan?: number; className?: string; }
export declare function TableCell(props: TableCellProps & React.RefAttributes<HTMLTableCellElement>): React.ReactElement;

/** An ISO date, `'2026-11-24'`. */
export type IsoDate = string;
/** The props of DatePicker without its name. Every date is an ISO date string; a string that is no ISO date throws an Error ("Invalid ISO 8601 date string"). */
export interface DatePickerBaseProps extends FieldBaseProps {
  /** The chosen date (controlled); null or '' for none. */
  value?: IsoDate | null;
  defaultValue?: IsoDate | null;
  /** The chosen date as an ISO string, or null when the field was cleared. */
  onChange?: (value: IsoDate | null) => void;
  minValue?: IsoDate | null;
  maxValue?: IsoDate | null;
  /** The date the empty segments and the calendar start from (default today). */
  placeholderValue?: IsoDate | null;
  /** Days that cannot be chosen (struck through in the calendar). */
  isDateUnavailable?: (date: IsoDate) => boolean;
  /** The first day of the week in the calendar; default after the locale. */
  firstDayOfWeek?: 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat';
  isReadOnly?: boolean;
  isOpen?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
}
/** DatePicker: a date field (day, month and year segments after the locale) with a calendar in the popover card (a modal overlay); takes and returns ISO date strings. Needs `label`, `aria-label` or `aria-labelledby`. The ref reaches the root element. */
export type DatePickerProps = DatePickerBaseProps & FieldLabelProps;
export declare function DatePicker(props: DatePickerProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

/** Tree: TreeItems in levels that expand and collapse, with an optional selection (React Aria Tree), for the folder tree. Needs `aria-label` or `aria-labelledby`. The ref reaches the tree element. */
export type TreeProps = {
  children: React.ReactNode;
  selectionMode?: 'none' | 'single' | 'multiple';
  /** `toggle` (default): a press adds or removes a row; `replace`: a press or an arrow key replaces the selection. */
  selectionBehavior?: 'toggle' | 'replace';
  selectedKeys?: 'all' | Iterable<Key>;
  defaultSelectedKeys?: 'all' | Iterable<Key>;
  onSelectionChange?: (keys: Selection) => void;
  disallowEmptySelection?: boolean;
  disabledKeys?: Iterable<Key>;
  /** The expanded rows (controlled). */
  expandedKeys?: Iterable<Key>;
  defaultExpandedKeys?: Iterable<Key>;
  onExpandedChange?: (keys: Set<Key>) => void;
  /** Enter or a press on a row (when it does not select). */
  onAction?: (key: Key) => void;
  id?: string;
  className?: string;
} & ({ 'aria-label': string; 'aria-labelledby'?: string } | { 'aria-label'?: string; 'aria-labelledby': string });
export declare function Tree(props: TreeProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

/** TreeItem: a row with its label, an optional icon and count; its children are the TreeItems of the next level (it then carries the chevron). A count joins the row's name; `textValue` names a row whose label is not a string. The ref reaches the row element. */
export type TreeItemProps = { id: Key; children?: React.ReactNode; icon?: React.ReactNode; count?: React.ReactNode; isDisabled?: boolean; onAction?: () => void; href?: string; className?: string; style?: React.CSSProperties } & ({ label: string; textValue?: string } | { label: React.ReactNode; textValue: string });
export declare function TreeItem(props: TreeItemProps & React.RefAttributes<HTMLDivElement>): React.ReactElement;

/** React Aria's I18nProvider: sets the locale of the components below it (built-in strings and React Aria's own). Without it they follow navigator.language. */
export interface I18nProviderProps { locale?: string; children: React.ReactNode; }
export declare function I18nProvider(props: I18nProviderProps): React.ReactElement;

// --- package only (not on window.Pklnx) ---

/** Sets `data-theme` on <html> ('light', 'dark') or removes it ('system'). */
export declare function setColorScheme(scheme: ColorScheme): void;
/** The document's scheme and the theme it resolves to; follows `data-theme` on <html> and the system setting. */
export declare function useColorScheme(): { scheme: ColorScheme; resolved: 'light' | 'dark' };

/** The props of a named icon (`SearchIcon`): IconProps without `name`. */
export type NamedIconProps = Omit<IconProps, 'name'>;

// --- generated from src/ui/icons.list.json ---
/** The names of the Lucide icons (src/ui/icons.list.json). */
export type IconName = 'search' | 'layout-grid' | 'folder' | 'folders' | 'inbox' | 'send' | 'receipt' | 'file-signature' | 'newspaper' | 'archive' | 'plus' | 'minus' | 'mail' | 'hard-drive' | 'scroll-text' | 'users' | 'chevron-right' | 'chevron-left' | 'chevron-down' | 'chevron-up' | 'paperclip' | 'trash-2' | 'ellipsis' | 'file-text' | 'file' | 'sliders-horizontal' | 'refresh-cw' | 'x' | 'panel-left' | 'panel-left-close' | 'panel-left-open' | 'arrow-left' | 'funnel' | 'download' | 'messages-square' | 'code' | 'image' | 'text-align-start' | 'database' | 'history' | 'settings' | 'clock' | 'circle-user' | 'id-card' | 'triangle-alert' | 'moon' | 'sun' | 'monitor' | 'keyboard' | 'log-out' | 'check' | 'calendar' | 'info' | 'circle-check' | 'circle-alert' | 'circle-x' | 'key-round' | 'user-round' | 'external-link' | 'copy' | 'lock';
export declare const SearchIcon: (props: NamedIconProps) => React.ReactElement;
export declare const LayoutGridIcon: (props: NamedIconProps) => React.ReactElement;
export declare const FolderIcon: (props: NamedIconProps) => React.ReactElement;
export declare const FoldersIcon: (props: NamedIconProps) => React.ReactElement;
export declare const InboxIcon: (props: NamedIconProps) => React.ReactElement;
export declare const SendIcon: (props: NamedIconProps) => React.ReactElement;
export declare const ReceiptIcon: (props: NamedIconProps) => React.ReactElement;
export declare const FileSignatureIcon: (props: NamedIconProps) => React.ReactElement;
export declare const NewspaperIcon: (props: NamedIconProps) => React.ReactElement;
export declare const ArchiveIcon: (props: NamedIconProps) => React.ReactElement;
export declare const PlusIcon: (props: NamedIconProps) => React.ReactElement;
export declare const MinusIcon: (props: NamedIconProps) => React.ReactElement;
export declare const MailIcon: (props: NamedIconProps) => React.ReactElement;
export declare const HardDriveIcon: (props: NamedIconProps) => React.ReactElement;
export declare const ScrollTextIcon: (props: NamedIconProps) => React.ReactElement;
export declare const UsersIcon: (props: NamedIconProps) => React.ReactElement;
export declare const ChevronRightIcon: (props: NamedIconProps) => React.ReactElement;
export declare const ChevronLeftIcon: (props: NamedIconProps) => React.ReactElement;
export declare const ChevronDownIcon: (props: NamedIconProps) => React.ReactElement;
export declare const ChevronUpIcon: (props: NamedIconProps) => React.ReactElement;
export declare const PaperclipIcon: (props: NamedIconProps) => React.ReactElement;
export declare const Trash2Icon: (props: NamedIconProps) => React.ReactElement;
export declare const EllipsisIcon: (props: NamedIconProps) => React.ReactElement;
export declare const FileTextIcon: (props: NamedIconProps) => React.ReactElement;
export declare const FileIcon: (props: NamedIconProps) => React.ReactElement;
export declare const SlidersHorizontalIcon: (props: NamedIconProps) => React.ReactElement;
export declare const RefreshCwIcon: (props: NamedIconProps) => React.ReactElement;
export declare const XIcon: (props: NamedIconProps) => React.ReactElement;
export declare const PanelLeftIcon: (props: NamedIconProps) => React.ReactElement;
export declare const PanelLeftCloseIcon: (props: NamedIconProps) => React.ReactElement;
export declare const PanelLeftOpenIcon: (props: NamedIconProps) => React.ReactElement;
export declare const ArrowLeftIcon: (props: NamedIconProps) => React.ReactElement;
export declare const FunnelIcon: (props: NamedIconProps) => React.ReactElement;
export declare const DownloadIcon: (props: NamedIconProps) => React.ReactElement;
export declare const MessagesSquareIcon: (props: NamedIconProps) => React.ReactElement;
export declare const CodeIcon: (props: NamedIconProps) => React.ReactElement;
export declare const ImageIcon: (props: NamedIconProps) => React.ReactElement;
export declare const TextAlignStartIcon: (props: NamedIconProps) => React.ReactElement;
export declare const DatabaseIcon: (props: NamedIconProps) => React.ReactElement;
export declare const HistoryIcon: (props: NamedIconProps) => React.ReactElement;
export declare const SettingsIcon: (props: NamedIconProps) => React.ReactElement;
export declare const ClockIcon: (props: NamedIconProps) => React.ReactElement;
export declare const CircleUserIcon: (props: NamedIconProps) => React.ReactElement;
export declare const IdCardIcon: (props: NamedIconProps) => React.ReactElement;
export declare const TriangleAlertIcon: (props: NamedIconProps) => React.ReactElement;
export declare const MoonIcon: (props: NamedIconProps) => React.ReactElement;
export declare const SunIcon: (props: NamedIconProps) => React.ReactElement;
export declare const MonitorIcon: (props: NamedIconProps) => React.ReactElement;
export declare const KeyboardIcon: (props: NamedIconProps) => React.ReactElement;
export declare const LogOutIcon: (props: NamedIconProps) => React.ReactElement;
export declare const CheckIcon: (props: NamedIconProps) => React.ReactElement;
export declare const CalendarIcon: (props: NamedIconProps) => React.ReactElement;
export declare const InfoIcon: (props: NamedIconProps) => React.ReactElement;
export declare const CircleCheckIcon: (props: NamedIconProps) => React.ReactElement;
export declare const CircleAlertIcon: (props: NamedIconProps) => React.ReactElement;
export declare const CircleXIcon: (props: NamedIconProps) => React.ReactElement;
export declare const KeyRoundIcon: (props: NamedIconProps) => React.ReactElement;
export declare const UserRoundIcon: (props: NamedIconProps) => React.ReactElement;
export declare const ExternalLinkIcon: (props: NamedIconProps) => React.ReactElement;
export declare const CopyIcon: (props: NamedIconProps) => React.ReactElement;
export declare const LockIcon: (props: NamedIconProps) => React.ReactElement;
