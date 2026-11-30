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
