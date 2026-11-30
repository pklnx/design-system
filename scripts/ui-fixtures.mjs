// Fixture props for every component the library exports (design-system #4), shared by
// scripts/ui-a11y.test.mjs (accessible names) and scripts/ui-csp.test.mjs (no <style>, no style
// attribute). A new component without a fixture fails ui-a11y. The named icons (<Name>Icon) are not
// listed: the tests render each of them from src/ui/icons.list.json.
//   fixtures(ui, h): { <export name>: [() => element, ...] }, h = React.createElement
export function fixtures(ui, h) {
  return {
    Button: [
      () => h(ui.Button, { variant: 'primary' }, 'Speichern'),
      () => h(ui.Button, { variant: 'secondary', icon: h(ui.PlusIcon) }, 'Neuer Ordner'),
      () => h(ui.Button, { variant: 'plain' }, 'Abbrechen'),
      () => h(ui.Button, { variant: 'danger', size: 'l' }, 'Konto löschen'),
      () => h(ui.Button, { icon: h(ui.XIcon), 'aria-label': 'Schließen' }),
      () => h(ui.Button, { href: 'https://pklnx.space/' }, 'Zur Startseite'),
      () => h(ui.Button, { isDisabled: true }, 'Gesperrt'),
    ],
    Card: [
      () => h(ui.Card, null, h('p', null, 'Speicher: 4,2 GB von 5 GB belegt')),
      () => h(ui.Card, { as: 'section', 'aria-label': 'Konto' }, h(ui.Button, null, 'Abmelden')),
    ],
    SegmentedControl: [
      () => h(ui.SegmentedControl, { 'aria-label': 'Ansicht', items: [{ id: 'list', label: 'Liste' }, { id: 'grid', label: 'Raster' }] }),
      () => h(ui.SegmentedControl, { 'aria-label': 'Ansicht', size: 'l', items: [{ id: 'list', icon: h(ui.TextAlignStartIcon), 'aria-label': 'Liste' }, { id: 'grid', icon: h(ui.LayoutGridIcon), 'aria-label': 'Raster' }] }),
      () => h('div', null, h('span', { id: 'fx-period' }, 'Zeitraum'), h(ui.SegmentedControl, { 'aria-labelledby': 'fx-period', defaultValue: 'week', items: [{ id: 'day', label: 'Tag' }, { id: 'week', label: 'Woche' }, { id: 'month', label: 'Monat', isDisabled: true }] })),
    ],
    AppearanceSwitch: [
      () => h(ui.AppearanceSwitch, { applyToDocument: false }),
      () => h(ui.AppearanceSwitch, { applyToDocument: false, iconOnly: true }),
    ],
    Icon: [
      () => h(ui.Icon, { name: 'search', label: 'Suchen' }),
      () => h('span', null, h(ui.Icon, { name: 'inbox' }), ' Posteingang'),
    ],
    I18nProvider: [
      () => h(ui.I18nProvider, { locale: 'de-DE' }, h(ui.AppearanceSwitch, { applyToDocument: false })),
    ],
    // The overlays (part 3), closed and open (defaultOpen): an open overlay lies in a portal at the end of
    // <body>, so the tests look at the whole document, not only the render container.
    Popover: [
      () => popover(false),
      () => popover(true),
    ],
    DialogTrigger: [
      () => de(h(ui.DialogTrigger, null, h(ui.Button, null, 'Umbenennen'), h(ui.Dialog, { title: 'Ordner umbenennen' }, 'Text'))),
      () => de(h(ui.DialogTrigger, { defaultOpen: true }, h(ui.Button, null, 'Umbenennen'), h(ui.Dialog, { title: 'Ordner umbenennen', actions: h(ui.Button, { variant: 'primary' }, 'Sichern') }, 'Text'))),
    ],
    Dialog: [
      () => dialog('dialog'),
      () => dialog('sheet'),
      () => de(h(ui.Dialog, { title: 'Konto löschen?', role: 'alertdialog', defaultOpen: true, isDismissable: true, actions: [h(ui.Button, { key: 'c' }, 'Abbrechen'), h(ui.Button, { key: 'd', variant: 'danger' }, 'Löschen')] }, 'Alle Nachrichten werden gelöscht.')),
      () => h(ui.I18nProvider, { locale: 'en-US' }, h(ui.Dialog, { title: 'Rename folder', defaultOpen: true, presentation: 'sheet', isDismissable: true }, 'Text')),
    ],
    MenuTrigger: [
      () => menu(false),
      () => menu(true),
    ],
    Menu: [
      () => menu(true),
      () => de(h(ui.MenuTrigger, { defaultOpen: true }, h(ui.Button, null, 'Sortieren'), h(ui.Menu, { selectionMode: 'single', defaultSelectedKeys: ['date'] }, h(ui.MenuItem, { id: 'date' }, 'Datum'), h(ui.MenuItem, { id: 'sender' }, 'Absender')))),
    ],
    MenuItem: [
      () => de(h(ui.MenuTrigger, { defaultOpen: true }, h(ui.Button, null, 'Ansicht'), h(ui.Menu, { selectionMode: 'multiple', defaultSelectedKeys: ['preview'] }, h(ui.MenuItem, { id: 'preview', icon: h(ui.ImageIcon) }, 'Vorschau'), h(ui.MenuItem, { id: 'labels', textValue: 'Etiketten' }, h('span', null, 'Etiketten')), h(ui.MenuItem, { id: 'open', href: 'https://pklnx.space/', icon: h(ui.ExternalLinkIcon) }, 'Im Browser öffnen')))),
    ],
    MenuSection: [
      () => de(h(ui.MenuTrigger, { defaultOpen: true }, h(ui.Button, null, 'Mehr'), h(ui.Menu, null, h(ui.MenuSection, { title: 'Ablage' }, h(ui.MenuItem, { id: 'a' }, 'Archivieren')), h(ui.MenuSection, { 'aria-label': 'Gefahr' }, h(ui.MenuItem, { id: 'd', variant: 'danger' }, 'Löschen'))))),
    ],
    MenuSeparator: [
      () => de(h(ui.MenuTrigger, { defaultOpen: true }, h(ui.Button, null, 'Mehr'), h(ui.Menu, null, h(ui.MenuItem, { id: 'a' }, 'Archivieren'), h(ui.MenuSeparator), h(ui.MenuItem, { id: 'd' }, 'Löschen')))),
    ],
    // The form controls (part 4): with a label, a description, an error, disabled; the Select closed and open.
    TextField: [
      () => de(h(ui.TextField, { label: 'Name', description: 'Wie auf dem Ausweis', placeholder: 'Vor- und Nachname' })),
      () => de(h(ui.TextField, { label: 'E-Mail', type: 'email', defaultValue: 'robert@', error: 'Die Adresse ist unvollständig.' })),
      () => de(h(ui.TextField, { label: 'Notiz', multiline: true, rows: 3 })),
      () => de(h(ui.TextField, { 'aria-label': 'Betreff', isDisabled: true, defaultValue: 'Rechnung' })),
    ],
    SearchField: [
      () => de(h(ui.SearchField, { 'aria-label': 'Nachrichten durchsuchen', placeholder: 'Suchen' })),
      () => de(h(ui.SearchField, { label: 'Konten', defaultValue: 'pklnx', description: 'Name oder Adresse', error: 'Kein Konto gefunden.' })),
    ],
    Select: [
      () => select(false),
      () => select(true),
      () => de(h(ui.Select, { 'aria-label': 'Sortierung', defaultValue: 'date', error: 'Bitte wählen.' }, h(ui.SelectItem, { id: 'date' }, 'Datum'), h(ui.SelectItem, { id: 'size' }, 'Größe'))),
    ],
    SelectItem: [
      () => select(true),
    ],
    Checkbox: [
      () => de(h(ui.Checkbox, { description: 'Auch für Unterordner' }, 'Ungelesene zuerst')),
      () => de(h(ui.Checkbox, { defaultSelected: true }, 'Vorschau zeigen')),
      () => de(h(ui.Checkbox, { isIndeterminate: true }, 'Alle auswählen')),
      () => de(h(ui.Checkbox, { error: 'Bitte zustimmen.' }, 'Bedingungen gelesen')),
      () => de(h(ui.Checkbox, { 'aria-label': 'Nachricht auswählen', isDisabled: true })),
    ],
    RadioGroup: [
      () => radios({}),
      () => radios({ orientation: 'horizontal', error: 'Bitte wählen.', defaultValue: undefined }),
    ],
    Radio: [
      () => radios({ isDisabled: true }),
    ],
    Switch: [
      () => de(h(ui.Switch, { description: 'Zeigt die erste Zeile jeder Nachricht' }, 'Vorschau')),
      () => de(h(ui.Switch, { defaultSelected: true, 'aria-label': 'Benachrichtigungen' })),
      () => de(h(ui.Switch, { isDisabled: true }, 'Synchronisieren')),
    ],
  };

  function de(el) {
    return h(ui.I18nProvider, { locale: 'de-DE' }, el);
  }
  function popover(open) {
    return de(h(ui.DialogTrigger, { defaultOpen: open }, h(ui.Button, { icon: h(ui.InfoIcon), 'aria-label': 'Speicherplatz' }), h(ui.Popover, { 'aria-label': 'Speicherplatz' }, h('p', null, '4,2 GB von 5 GB belegt'), h(ui.Button, { variant: 'plain' }, 'Verwalten'))));
  }
  function dialog(presentation) {
    return de(h(ui.Dialog, { title: 'Ordner umbenennen', presentation, defaultOpen: true, actions: ({ close }) => [h(ui.Button, { key: 'c', onPress: close }, 'Abbrechen'), h(ui.Button, { key: 's', variant: 'primary', onPress: close }, 'Sichern')] }, h('p', null, 'Der Ordner behält seine Nachrichten.')));
  }
  function select(open) {
    return de(h(ui.Select, { label: 'Ordner', description: 'Wohin die Nachricht kommt', defaultOpen: open, defaultValue: 'archive' },
      h(ui.SelectItem, { id: 'inbox' }, 'Posteingang'), h(ui.SelectItem, { id: 'archive' }, 'Archiv'), h(ui.SelectItem, { id: 'receipts', isDisabled: true }, 'Belege'), h(ui.SelectItem, { id: 'news', textValue: 'Newsletter' }, h('span', null, 'Newsletter'))));
  }
  function radios(props) {
    return de(h(ui.RadioGroup, { label: 'Ansicht', description: 'Gilt für alle Ordner', defaultValue: 'list', ...props },
      h(ui.Radio, { value: 'list' }, 'Liste'), h(ui.Radio, { value: 'grid', description: 'Kacheln mit Vorschau' }, 'Raster'), h(ui.Radio, { value: 'columns', isDisabled: true }, 'Spalten')));
  }
  function menu(open) {
    return de(h(ui.MenuTrigger, { defaultOpen: open }, h(ui.Button, { icon: h(ui.EllipsisIcon), 'aria-label': 'Mehr' }), h(ui.Menu, null,
      h(ui.MenuSection, { title: 'Ablage' }, h(ui.MenuItem, { id: 'archive', icon: h(ui.ArchiveIcon), shortcut: '⌘A' }, 'Archivieren'), h(ui.MenuItem, { id: 'move', icon: h(ui.FolderIcon), isDisabled: true }, 'Verschieben')),
      h(ui.MenuSeparator),
      h(ui.MenuItem, { id: 'delete', variant: 'danger', icon: h(ui.Trash2Icon), shortcut: '⌫' }, 'Löschen'))));
  }
}

// Each exported component alone (issue 125), for scripts/ui-csp.test.mjs: drawn with React Aria's own parts
// around it where it needs them (a trigger, a menu) and one bare React Aria pressable inside or next to it,
// never another library component, so the CSP marker that keeps React Aria's <style> out can come from this
// component only. A fixture receives only the component under test (no `ui`), and `root` is the class of the
// element the component draws (null for a trigger, which draws none): ui-csp also checks that no other
// component's root is in the document, so a library component drawn inside (a Button, an icon) cannot set
// the marker in its place. The named icons are checked from src/ui/icons.list.json (root `pklnx-icon`).
//   isolated(h, aria): { <export name>: { root, inside?, elementless?, fixtures: [(Component) => element, ...] } }, aria = React Aria Components
// `inside` names the roots of library parts a component always draws inside itself (the search field's
// icons, the select's chevron): ui-csp requires them to be there (so the entry has to change when the part
// goes) and lets them be. ui-csp attributes every useAriaStyleMarker call to the component function that
// made it and neutralizes every call the component under test did not make itself, with or without an
// element (a part on its `inside` list, a library trigger or collection item drawn inside it), so the marker
// cannot come from such a part; it requires at least one call of the component's own, on its element with
// the class `root`. `elementless` (the reason) marks a component whose own call has no element: a trigger,
// which draws none, and a collection item, section or separator, whose ref holds no element yet when its
// layout effect runs; ui-csp requires that call to have none, so the entry has to change when it gets one.
// A component that does not call useAriaStyleMarker itself fails whatever it draws.
// Marks drawn only in a state (the check mark of a chosen option or a checked box) are left out by the
// fixtures, so those components are checked on their own.
// An export that is neither here nor in ISOLATION_EXEMPT fails ui-csp.
export const ISOLATION_EXEMPT = {
  AppearanceSwitch: 'draws a SegmentedControl and three named icons, whose own checks cover the marker',
  I18nProvider: 'React Aria\'s provider, re-exported; it draws no element and holds no pressable',
  setColorScheme: 'a function, not a component',
  useColorScheme: 'a hook, not a component',
};

export function isolated(h, aria) {
  const own = (label = 'Eigener Button') => h(aria.Button, null, label);
  const next = (el) => h('div', null, el, own());
  const inMenu = (...items) => next(h(aria.Menu, { 'aria-label': 'Aktionen' }, ...items));
  const dialog = (props) => (C) => h(C, { title: 'Ordner umbenennen', defaultOpen: true, hideCloseButton: true, ...props }, h('p', null, 'Text'), own());
  return {
    Button: { root: 'pklnx-button', fixtures: [(C) => next(h(C, null, 'Speichern')), (C) => next(h(C, { href: 'https://pklnx.space/' }, 'Zur Startseite'))] },
    Card: { root: 'pklnx-card', fixtures: [(C) => h(C, null, own())] },
    SegmentedControl: { root: 'pklnx-segmented', fixtures: [(C) => next(h(C, { 'aria-label': 'Ansicht', items: [{ id: 'list', label: 'Liste' }, { id: 'grid', label: 'Raster' }] }))] },
    Icon: { root: 'pklnx-icon', fixtures: [(C) => h(aria.Button, { 'aria-label': 'Suchen' }, h(C, { name: 'search' }))] },
    Popover: { root: 'pklnx-popover--dialog', fixtures: [(C) => h(aria.DialogTrigger, { defaultOpen: true }, own('Speicher'), h(C, { 'aria-label': 'Speicherplatz' }, h('p', null, '4,2 GB von 5 GB belegt'), own()))] },
    Menu: { root: 'pklnx-menu', fixtures: [(C) => h(aria.MenuTrigger, { defaultOpen: true }, own('Mehr'), h(C, null, h(aria.MenuItem, { id: 'a' }, 'Archivieren')))] },
    MenuItem: { root: 'pklnx-menu-item', elementless: 'a collection item: its ref holds no element yet when its layout effect runs', fixtures: [(C) => inMenu(h(C, { id: 'a', shortcut: '⌘A' }, 'Archivieren'), h(C, { id: 'd', variant: 'danger' }, 'Löschen'))] },
    MenuSection: { root: 'pklnx-menu-section', elementless: 'a collection section: its ref holds no element yet when its layout effect runs', fixtures: [(C) => inMenu(h(C, { title: 'Ablage' }, h(aria.MenuItem, { id: 'a' }, 'Archivieren')))] },
    MenuSeparator: { root: 'pklnx-menu-separator', elementless: 'a collection separator: its ref holds no element yet when its layout effect runs', fixtures: [(C) => inMenu(h(aria.MenuItem, { id: 'a' }, 'Archivieren'), h(C), h(aria.MenuItem, { id: 'd' }, 'Löschen'))] },
    MenuTrigger: { root: null, elementless: 'a trigger: it draws no element', fixtures: [(C) => h(C, null, own('Mehr'), h(aria.Popover, null, h(aria.Menu, { 'aria-label': 'Aktionen' }, h(aria.MenuItem, { id: 'a' }, 'Archivieren'))))] },
    // The Dialog without its close button and actions (both library Buttons): the case of issue 125.
    Dialog: { root: 'pklnx-dialog', fixtures: [dialog({ presentation: 'dialog' }), dialog({ presentation: 'sheet' }), dialog({ role: 'alertdialog' })] },
    DialogTrigger: { root: null, elementless: 'a trigger: it draws no element', fixtures: [(C) => h(C, null, own('Öffnen'), h(aria.Popover, null, h(aria.Dialog, { 'aria-label': 'Info' }, 'Text')))] },
    // Part 4. An unchecked checkbox and a Select option that is not chosen draw no check mark.
    TextField: { root: 'pklnx-text-field', fixtures: [(C) => next(h(C, { label: 'Name', description: 'Hilfe', error: 'Fehler' })), (C) => next(h(C, { label: 'Notiz', multiline: true }))] },
    SearchField: { root: 'pklnx-search-field', inside: ['pklnx-icon'], fixtures: [(C) => next(h(C, { 'aria-label': 'Suchen', defaultValue: 'Rechnung' }))] },
    Select: { root: 'pklnx-select', inside: ['pklnx-icon'], fixtures: [(C) => next(h(C, { label: 'Ordner' }, h(aria.ListBoxItem, { id: 'a' }, 'Archiv'), h(aria.ListBoxItem, { id: 'b' }, 'Belege')))] },
    SelectItem: { root: 'pklnx-select-item', elementless: 'a collection item: its ref holds no element yet when its layout effect runs', fixtures: [(C) => next(h(aria.ListBox, { 'aria-label': 'Ordner' }, h(C, { id: 'a' }, 'Archiv'), h(C, { id: 'b' }, 'Belege')))] },
    Checkbox: { root: 'pklnx-checkbox', fixtures: [(C) => next(h(C, { description: 'Hilfe' }, 'Merken'))] },
    RadioGroup: { root: 'pklnx-radio-group', fixtures: [(C) => next(h(C, { label: 'Ansicht' }, h(aria.Radio, { value: 'a' }, 'A'), h(aria.Radio, { value: 'b' }, 'B')))] },
    Radio: { root: 'pklnx-radio', fixtures: [(C) => next(h(aria.RadioGroup, { 'aria-label': 'Ansicht' }, h(C, { value: 'a' }, 'A'), h(C, { value: 'b', description: 'Hilfe' }, 'B')))] },
    Switch: { root: 'pklnx-switch', fixtures: [(C) => next(h(C, { description: 'Hilfe' }, 'Vorschau'))] },
  };
}
