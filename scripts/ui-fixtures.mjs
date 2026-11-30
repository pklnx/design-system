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
    // Navigation (part 5): the list with sections (default and message list), tabs, the sidebar (also as the
    // drawer, closed and open), the account switcher (closed and open), the avatar and the app header.
    List: [
      () => list({ selectionMode: 'single', defaultSelectedKeys: ['inbox'] }),
      () => de(h(ui.List, { 'aria-label': 'Nachrichten', variant: 'message', selectionMode: 'single', defaultSelectedKeys: ['m2'] },
        h(ui.ListItem, { id: 'm1', description: 'Die Rechnung für November liegt bei.', count: '09:41' }, 'Stadtwerke'),
        h(ui.ListItem, { id: 'm2', description: 'Wir sehen uns am Freitag.', count: 'Gestern' }, 'Anna'),
        h(ui.ListItem, { id: 'm3', textValue: 'Newsletter', isDisabled: true }, h('span', null, 'Newsletter')))),
    ],
    ListItem: [
      () => de(h(ui.List, { 'aria-label': 'Links', onAction: () => {} }, h(ui.ListItem, { id: 'a', href: 'https://pklnx.space/', icon: h(ui.ExternalLinkIcon), chevron: true }, 'Startseite'), h(ui.ListItem, { id: 'b', count: 3, 'aria-label': 'Entwürfe, 3 Nachrichten' }, 'Entwürfe'))),
    ],
    ListSection: [
      () => list({ selectionMode: 'multiple' }),
      () => de(h(ui.List, { 'aria-label': 'Ordner' }, h(ui.ListSection, { 'aria-label': 'Ohne Titel' }, h(ui.ListItem, { id: 'x' }, 'Belege')))),
    ],
    Tabs: [
      () => tabs({}),
      () => tabs({ defaultSelectedKey: 'source', orientation: 'horizontal' }),
    ],
    TabList: [
      () => tabs({ keyboardActivation: 'manual' }),
    ],
    Tab: [
      () => tabs({ disabledKeys: ['html'] }),
    ],
    TabPanel: [
      () => tabs({}),
    ],
    NavigationSidebar: [
      () => sidebar({ presentation: 'sidebar' }),
      () => sidebar({ presentation: 'drawer' }),
      () => sidebar({ presentation: 'drawer', defaultDrawerOpen: true }),
      () => h(ui.I18nProvider, { locale: 'en-US' }, h(ui.NavigationSidebar, { 'aria-label': 'Mailboxes', presentation: 'drawer', defaultDrawerOpen: true }, h(ui.NavigationSection, { title: 'Mail' }, h(ui.NavigationLink, { href: '#inbox', isCurrent: true }, 'Inbox')))),
    ],
    NavigationSection: [
      () => sidebar({ presentation: 'sidebar' }),
      () => de(h(ui.NavigationSidebar, { 'aria-label': 'Postfächer', presentation: 'sidebar' }, h(ui.NavigationSection, { 'aria-label': 'Ohne Titel' }, h(ui.NavigationLink, { href: '#a' }, 'Alle')))),
    ],
    NavigationLink: [
      () => sidebar({ presentation: 'sidebar' }),
    ],
    AccountSwitcher: [
      () => accounts({}),
      () => accounts({ defaultOpen: true }),
      () => accounts({ value: null, allCount: 20, onAddAccount: undefined }),
    ],
    Avatar: [
      () => h(ui.Avatar, { name: 'Robert Pöhler', 'aria-label': 'Robert Pöhler' }),
      () => h('span', null, h(ui.Avatar, { name: 'Anna Schmidt', size: 'l' }), ' Anna Schmidt'),
    ],
    AppHeader: [
      () => de(h(ui.AppHeader, { brand: 'pklnx', search: h(ui.SearchField, { 'aria-label': 'Suchen', placeholder: 'Suchen' }), actions: [h(ui.Button, { key: 'n', variant: 'plain', icon: h(ui.PlusIcon), 'aria-label': 'Neue Nachricht' }), h(ui.Avatar, { key: 'a', name: 'Robert Pöhler', 'aria-label': 'Robert Pöhler' })] })),
      () => de(h(ui.AppHeader, { 'aria-label': 'Kopfzeile' }, h('span', null, 'Speicher'))),
    ],
    // Feedback (part 6): tags (plain, removable, selectable), the notification in each status (with an action
    // and a close button), the toast region with toasts, the progress bar (determinate and indeterminate), the
    // spinner, the skeleton loading and loaded.
    TagGroup: [
      () => tags({}),
      () => tags({ onRemove: () => {}, description: 'Entfernen mit Entf' }),
      () => de(h(ui.TagGroup, { 'aria-label': 'Filter', selectionMode: 'multiple', defaultSelectedKeys: ['pdf'] }, h(ui.Tag, { id: 'pdf' }, 'PDF'), h(ui.Tag, { id: 'img' }, 'Bilder'), h(ui.Tag, { id: 'zip', isDisabled: true }, 'Archive'))),
    ],
    Tag: [
      () => tags({ onRemove: () => {} }),
      () => de(h(ui.TagGroup, { label: 'Links' }, h(ui.Tag, { id: 'a', href: 'https://pklnx.space/' }, 'pklnx.space'), h(ui.Tag, { id: 'b', textValue: 'Rechnung' }, h('span', null, 'Rechnung')))),
    ],
    Notification: [
      () => de(h(ui.Notification, null, 'Die Synchronisation läuft im Hintergrund.')),
      () => de(h(ui.Notification, { status: 'success', onClose: () => {} }, 'Die Nachricht wurde gesendet.')),
      () => de(h(ui.Notification, { status: 'warning', action: h(ui.Button, { variant: 'plain' }, 'Aufräumen') }, 'Der Speicher ist fast voll.')),
      () => de(h(ui.Notification, { status: 'danger', statusLabel: 'Verbindung', onClose: () => {}, closeLabel: 'Ausblenden' }, 'Der Server antwortet nicht.')),
    ],
    ToastRegion: [
      () => toasts([{ description: 'Drei neue Nachrichten.' }]),
      () => toasts([{ status: 'success', title: 'Gesendet', description: 'Die Nachricht ist unterwegs.' }, { status: 'danger', description: 'Der Anhang ist zu groß.' }]),
      () => h(ui.I18nProvider, { locale: 'en-US' }, h(ui.ToastRegion, { queue: queueOf([{ status: 'warning', title: 'Storage almost full' }]) })),
    ],
    ProgressBar: [
      () => de(h(ui.ProgressBar, { label: 'Hochladen', value: 40 })),
      () => de(h(ui.ProgressBar, { 'aria-label': 'Synchronisation', isIndeterminate: true })),
      () => de(h(ui.ProgressBar, { label: 'Speicher', value: 4.2, maxValue: 5, valueLabel: '4,2 GB von 5 GB' })),
    ],
    Spinner: [
      () => de(h(ui.Spinner)),
      () => de(h(ui.Spinner, { size: 'l', 'aria-label': 'Nachrichten werden geladen' })),
    ],
    Skeleton: [
      () => skeleton(true),
      () => skeleton(false),
    ],
    SkeletonShape: [
      () => de(h(ui.Skeleton, { shapes: [h(ui.SkeletonShape, { key: 'c', variant: 'circle' }), h(ui.SkeletonShape, { key: 'r', variant: 'rect', height: 120 }), h(ui.SkeletonShape, { key: 't', width: '50%' })] })),
    ],
    // Data (part 7): the table (plain, sortable, with single and multiple selection, empty), the date picker
    // (empty, with a date, invalid, open, without a visible label) and the tree (expanded, with a selection).
    Table: [
      () => table({}),
      () => table({ selectionMode: 'multiple', defaultSelectedKeys: ['a'] }),
      () => table({ selectionMode: 'single' }),
      () => de(h(ui.Table, { 'aria-label': 'Leer' }, h(ui.TableHeader, null, h(ui.TableColumn, { isRowHeader: true }, 'Name')), h(ui.TableBody, null))),
    ],
    TableHeader: [
      () => table({ selectionMode: 'multiple' }),
    ],
    TableColumn: [
      () => table({ sortDescriptor: { column: 'size', direction: 'descending' } }),
    ],
    TableBody: [
      () => de(h(ui.Table, { 'aria-label': 'Leer' }, h(ui.TableHeader, null, h(ui.TableColumn, { isRowHeader: true }, 'Name')), h(ui.TableBody, { renderEmptyState: () => 'Keine Dateien' }))),
    ],
    TableRow: [
      () => table({ selectionMode: 'multiple', disabledKeys: ['b'] }),
    ],
    TableCell: [
      () => table({}),
    ],
    DatePicker: [
      () => de(h(ui.DatePicker, { label: 'Datum', description: 'TT.MM.JJJJ' })),
      () => de(h(ui.DatePicker, { label: 'Fällig am', defaultValue: '2026-11-24', minValue: '2026-11-01', maxValue: '2026-12-31' })),
      () => de(h(ui.DatePicker, { label: 'Datum', defaultValue: '2026-11-24', error: 'Das Datum liegt in der Vergangenheit.' })),
      () => de(h(ui.DatePicker, { label: 'Datum', defaultValue: '2026-11-24', defaultOpen: true, isDateUnavailable: (d) => d === '2026-11-25' })),
      () => h(ui.I18nProvider, { locale: 'en-US' }, h(ui.DatePicker, { 'aria-label': 'Due date', defaultOpen: true })),
    ],
    Tree: [
      () => tree({}),
      () => tree({ selectionMode: 'single', defaultSelectedKeys: ['receipts'] }),
    ],
    TreeItem: [
      () => tree({ selectionMode: 'multiple', disabledKeys: ['news'] }),
    ],
  };

  function table(props) {
    return de(h(ui.Table, { 'aria-label': 'Anhänge', ...props },
      h(ui.TableHeader, null, h(ui.TableColumn, { id: 'name', isRowHeader: true, allowsSorting: true }, 'Name'), h(ui.TableColumn, { id: 'size', align: 'end', allowsSorting: true }, 'Größe'), h(ui.TableColumn, { id: 'date' }, 'Datum')),
      h(ui.TableBody, null,
        h(ui.TableRow, { id: 'a' }, h(ui.TableCell, null, 'Rechnung.pdf'), h(ui.TableCell, { align: 'end' }, '1,2 MB'), h(ui.TableCell, null, '24.11.2026')),
        h(ui.TableRow, { id: 'b' }, h(ui.TableCell, null, 'Foto.jpg'), h(ui.TableCell, { align: 'end' }, '3,4 MB'), h(ui.TableCell, null, '23.11.2026')))));
  }
  function tree(props) {
    return de(h(ui.Tree, { 'aria-label': 'Ordner', defaultExpandedKeys: ['inbox'], ...props },
      h(ui.TreeItem, { id: 'inbox', label: 'Posteingang', icon: h(ui.InboxIcon), count: 12 },
        h(ui.TreeItem, { id: 'receipts', label: 'Belege', icon: h(ui.FolderIcon), count: '38' }),
        h(ui.TreeItem, { id: 'news', label: 'Newsletter', icon: h(ui.FolderIcon) })),
      h(ui.TreeItem, { id: 'archive', label: 'Archiv', icon: h(ui.ArchiveIcon) },
        h(ui.TreeItem, { id: '2025', label: '2025' })),
      h(ui.TreeItem, { id: 'sent', textValue: 'Gesendet', label: h('span', null, 'Gesendet'), icon: h(ui.SendIcon) })));
  }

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
  function list(props) {
    return de(h(ui.List, { 'aria-label': 'Ordner', ...props },
      h(ui.ListSection, { title: 'Postfächer' },
        h(ui.ListItem, { id: 'inbox', icon: h(ui.InboxIcon), count: 12, chevron: true }, 'Posteingang'),
        h(ui.ListItem, { id: 'sent', icon: h(ui.SendIcon) }, 'Gesendet')),
      h(ui.ListSection, { title: 'Ordner' },
        h(ui.ListItem, { id: 'archive', icon: h(ui.ArchiveIcon), description: '1 240 Nachrichten' }, 'Archiv'),
        h(ui.ListItem, { id: 'receipts', icon: h(ui.ReceiptIcon), isDisabled: true }, 'Belege'))));
  }
  function tabs(props) {
    return de(h(ui.Tabs, props,
      h(ui.TabList, { 'aria-label': 'Ansicht' }, h(ui.Tab, { id: 'text', icon: h(ui.TextAlignStartIcon) }, 'Text'), h(ui.Tab, { id: 'html' }, 'HTML'), h(ui.Tab, { id: 'source', icon: h(ui.CodeIcon) }, 'Quelle')),
      h(ui.TabPanel, { id: 'text' }, h('p', null, 'Hallo Robert')), h(ui.TabPanel, { id: 'html' }, h(ui.Button, null, 'Bilder laden')), h(ui.TabPanel, { id: 'source' }, h('pre', null, 'From: anna@example.org'))));
  }
  function sidebar(props) {
    return de(h(ui.NavigationSidebar, { 'aria-label': 'Postfächer', ...props },
      h(ui.NavigationSection, { title: 'Mail' },
        h(ui.NavigationLink, { href: '#inbox', icon: h(ui.InboxIcon), count: 12, isCurrent: true }, 'Posteingang'),
        h(ui.NavigationLink, { href: '#sent', icon: h(ui.SendIcon) }, 'Gesendet')),
      h(ui.NavigationSection, { title: 'Ablage' },
        h(ui.NavigationLink, { href: '#archive', icon: h(ui.ArchiveIcon), count: '1 240' }, 'Archiv'))));
  }
  function accounts(props) {
    return de(h(ui.AccountSwitcher, { accounts: [{ id: 'private', name: 'Privat', count: 12 }, { id: 'work', name: 'Arbeit', count: 3, initials: 'AR' }], defaultValue: 'private', onAddAccount: () => {}, ...props }));
  }
  function tags(props) {
    return de(h(ui.TagGroup, { label: 'Etiketten', ...props }, h(ui.Tag, { id: 'invoice' }, 'Rechnung'), h(ui.Tag, { id: 'tax' }, 'Steuer 2026'), h(ui.Tag, { id: 'travel' }, 'Reise')));
  }
  function queueOf(list) {
    const queue = ui.createToastQueue();
    for (const t of list) queue.add(t);
    return queue;
  }
  function toasts(list) {
    return de(h(ui.ToastRegion, { queue: queueOf(list) }));
  }
  function skeleton(isLoading) {
    return de(h(ui.Skeleton, { isLoading, shapes: [h(ui.SkeletonShape, { key: 'a', variant: 'circle' }), h(ui.SkeletonShape, { key: 'b', lines: 3 })] }, h(ui.Button, null, 'Posteingang öffnen')));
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
//   isolated(h, aria, { createToastQueue }): { <export name>: { root, inside?, elementless?, fixtures: [(Component) => element, ...] } },
//   aria = React Aria Components; createToastQueue (a function, no component) makes the queue a ToastRegion draws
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
  createToastQueue: 'a function, not a component (ToastRegion\'s check uses it)',
};

export function isolated(h, aria, { createToastQueue }) {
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
    // Part 5. The rows of a bare React Aria GridList and the tabs of bare React Aria Tabs are its pressables.
    List: { root: 'pklnx-list', fixtures: [(C) => next(h(C, { 'aria-label': 'Ordner', selectionMode: 'single' }, h(aria.GridListItem, { id: 'a', textValue: 'Archiv' }, 'Archiv'), h(aria.GridListItem, { id: 'b', textValue: 'Belege' }, 'Belege')))] },
    ListItem: { root: 'pklnx-list-item', elementless: 'a collection item: its ref holds no element yet when its layout effect runs', fixtures: [(C) => next(h(aria.GridList, { 'aria-label': 'Ordner' }, h(C, { id: 'a', count: 3 }, 'Archiv'), h(C, { id: 'b', description: 'Hilfe' }, 'Belege')))] },
    ListSection: { root: 'pklnx-list-section', elementless: 'a collection section: its ref holds no element yet when its layout effect runs', fixtures: [(C) => next(h(aria.GridList, { 'aria-label': 'Ordner' }, h(C, { title: 'Ablage' }, h(aria.GridListItem, { id: 'a', textValue: 'Archiv' }, 'Archiv'))))] },
    Tabs: { root: 'pklnx-tabs', fixtures: [(C) => next(h(C, null, h(aria.TabList, { 'aria-label': 'Ansicht' }, h(aria.Tab, { id: 'a' }, 'Text'), h(aria.Tab, { id: 'b' }, 'HTML')), h(aria.TabPanel, { id: 'a' }, 'T'), h(aria.TabPanel, { id: 'b' }, 'H')))] },
    TabList: { root: 'pklnx-tab-list', fixtures: [(C) => next(h(aria.Tabs, null, h(C, { 'aria-label': 'Ansicht' }, h(aria.Tab, { id: 'a' }, 'Text'), h(aria.Tab, { id: 'b' }, 'HTML')), h(aria.TabPanel, { id: 'a' }, 'T'), h(aria.TabPanel, { id: 'b' }, 'H')))] },
    Tab: { root: 'pklnx-tab', elementless: 'a collection item: its ref holds no element yet when its layout effect runs', fixtures: [(C) => next(h(aria.Tabs, null, h(aria.TabList, { 'aria-label': 'Ansicht' }, h(C, { id: 'a' }, 'Text'), h(C, { id: 'b' }, 'HTML')), h(aria.TabPanel, { id: 'a' }, 'T'), h(aria.TabPanel, { id: 'b' }, 'H')))] },
    TabPanel: { root: 'pklnx-tab-panel', elementless: 'React Aria draws a tab panel only once the tab list\'s state exists, after its first render: its ref holds no element yet when its layout effect runs', fixtures: [(C) => next(h(aria.Tabs, null, h(aria.TabList, { 'aria-label': 'Ansicht' }, h(aria.Tab, { id: 'a' }, 'Text'), h(aria.Tab, { id: 'b' }, 'HTML')), h(C, { id: 'a' }, own()), h(C, { id: 'b' }, 'H')))] },
    // The sidebar presentation: the drawer draws a library Button (its opener) outside the <nav>.
    NavigationSidebar: { root: 'pklnx-sidebar', fixtures: [(C) => next(h(C, { 'aria-label': 'Postfächer', presentation: 'sidebar' }, h('ul', null, h('li', null, h(aria.Link, { href: '#a' }, 'Posteingang')))))] },
    NavigationSection: { root: 'pklnx-sidebar-section', fixtures: [(C) => next(h(C, { title: 'Mail' }, h('li', null, h(aria.Link, { href: '#a' }, 'Posteingang'))))] },
    NavigationLink: { root: 'pklnx-sidebar-link', fixtures: [(C) => next(h('ul', null, h(C, { href: '#a', count: 12, isCurrent: true }, 'Posteingang'), h(C, { href: '#b' }, 'Gesendet')))] },
    // Closed: the card with the tile, the name, the count and the chevron (an icon); the menu opens when operated.
    AccountSwitcher: { root: 'pklnx-account-switcher', inside: ['pklnx-icon'], fixtures: [(C) => next(h(C, { accounts: [{ id: 'p', name: 'Privat', count: 12 }, { id: 'w', name: 'Arbeit' }], defaultValue: 'p' }))] },
    Avatar: { root: 'pklnx-avatar', fixtures: [(C) => next(h(C, { name: 'Robert Pöhler', 'aria-label': 'Robert Pöhler' }))] },
    AppHeader: { root: 'pklnx-app-header', fixtures: [(C) => h(C, { brand: 'pklnx', actions: own() })] },
    // Part 6. The tags of a bare React Aria TagGroup are its pressables; a toast always draws its status icon and
    // its close Button; a notification its status icon (without onClose: no Button).
    TagGroup: { root: 'pklnx-tag-group', fixtures: [(C) => next(h(C, { 'aria-label': 'Etiketten', onRemove: () => {} }, h(aria.Tag, { id: 'a' }, 'Rechnung'), h(aria.Tag, { id: 'b' }, 'Reise')))] },
    Tag: { root: 'pklnx-tag', elementless: 'a collection item: its ref holds no element yet when its layout effect runs', fixtures: [(C) => next(h(aria.TagGroup, { 'aria-label': 'Etiketten' }, h(aria.TagList, null, h(C, { id: 'a' }, 'Rechnung'), h(C, { id: 'b' }, 'Reise'))))] },
    Notification: { root: 'pklnx-notification', inside: ['pklnx-icon'], fixtures: [(C) => next(h(C, { status: 'warning' }, 'Der Speicher ist fast voll.'))] },
    ToastRegion: { root: 'pklnx-toast-region', inside: ['pklnx-icon', 'pklnx-button'], fixtures: [(C) => {
      const queue = createToastQueue();
      queue.add({ status: 'success', title: 'Gesendet', description: 'Die Nachricht ist unterwegs.' });
      return next(h(C, { queue }));
    }] },
    ProgressBar: { root: 'pklnx-progress', fixtures: [(C) => next(h(C, { label: 'Hochladen', value: 40 })), (C) => next(h(C, { 'aria-label': 'Synchronisation', isIndeterminate: true }))] },
    Spinner: { root: 'pklnx-spinner', fixtures: [(C) => next(h(C))] },
    Skeleton: { root: 'pklnx-skeleton', fixtures: [(C) => next(h(C, { shapes: h('span', null, 'Platzhalter') })), (C) => h(C, { isLoading: false }, own())] },
    // A group of lines (lines > 1) is drawn as .pklnx-skeleton-lines; the fixtures of ui-a11y render it.
    SkeletonShape: { root: 'pklnx-skeleton-shape', fixtures: [(C) => next(h(C, { variant: 'circle' })), (C) => next(h(C, { width: '50%' }))] },
    // Part 7. The rows of a bare React Aria table, grid list or tree are its pressables; without a selection the
    // table parts draw no Checkbox; the date picker always draws its calendar icon; a tree row without children
    // draws no chevron.
    Table: { root: 'pklnx-table', fixtures: [(C) => next(h(C, { 'aria-label': 'Anhänge' }, ariaTableParts(aria, h)))] },
    TableHeader: { root: 'pklnx-table__header', elementless: 'a collection section: its ref holds no element yet when its layout effect runs', fixtures: [(C) => next(ariaTable(aria, h, { header: (cols) => h(C, null, cols) }))] },
    TableColumn: { root: 'pklnx-table__column', elementless: 'a collection item: its ref holds no element yet when its layout effect runs', fixtures: [(C) => next(ariaTable(aria, h, { column: C }))] },
    TableBody: { root: 'pklnx-table__body', elementless: 'a collection section: its ref holds no element yet when its layout effect runs', fixtures: [(C) => next(ariaTable(aria, h, { body: (rows) => h(C, null, rows) }))] },
    TableRow: { root: 'pklnx-table__row', elementless: 'a collection item: its ref holds no element yet when its layout effect runs', fixtures: [(C) => next(ariaTable(aria, h, { row: C }))] },
    TableCell: { root: 'pklnx-table__cell', elementless: 'a collection item: its ref holds no element yet when its layout effect runs', fixtures: [(C) => next(ariaTable(aria, h, { cell: C }))] },
    DatePicker: { root: 'pklnx-date-picker', inside: ['pklnx-icon'], fixtures: [(C) => next(h(C, { label: 'Datum', defaultValue: '2026-11-24' }))] },
    Tree: { root: 'pklnx-tree', fixtures: [(C) => next(h(C, { 'aria-label': 'Ordner', selectionMode: 'single' }, h(aria.TreeItem, { id: 'a', textValue: 'Archiv' }, h(aria.TreeItemContent, null, 'Archiv')), h(aria.TreeItem, { id: 'b', textValue: 'Belege' }, h(aria.TreeItemContent, null, 'Belege'))))] },
    TreeItem: { root: 'pklnx-tree-item', elementless: 'a collection item: its ref holds no element yet when its layout effect runs', fixtures: [(C) => next(h(aria.Tree, { 'aria-label': 'Ordner', selectionMode: 'single' }, h(C, { id: 'a', label: 'Archiv', count: 3 }), h(C, { id: 'b', label: 'Belege' })))] },
  };
}

// A bare React Aria table (selectable, so its rows are pressables) with one library part in place of React
// Aria's own: `header` and `body` wrap the columns and the rows, `column`, `row` and `cell` replace them.
function ariaTable(aria, h, { header, column = aria.Column, body, row = aria.Row, cell = aria.Cell }) {
  const cols = [h(column, { key: 'n', id: 'n', isRowHeader: true }, 'Name'), h(column, { key: 's', id: 's' }, 'Größe')];
  const rows = ['a', 'b'].map((id) => h(row, { key: id, id }, h(cell, null, id === 'a' ? 'Rechnung.pdf' : 'Foto.jpg'), h(cell, null, '1 MB')));
  return h(aria.Table, { 'aria-label': 'Anhänge', selectionMode: 'single', selectionBehavior: 'replace' },
    header ? header(cols) : h(aria.TableHeader, null, cols),
    body ? body(rows) : h(aria.TableBody, null, rows));
}
// The header and the body of a bare React Aria table, for the library Table around them.
function ariaTableParts(aria, h) {
  return [
    h(aria.TableHeader, { key: 'h' }, h(aria.Column, { id: 'n', isRowHeader: true }, 'Name')),
    h(aria.TableBody, { key: 'b' }, h(aria.Row, { id: 'a' }, h(aria.Cell, null, 'Rechnung.pdf'))),
  ];
}
