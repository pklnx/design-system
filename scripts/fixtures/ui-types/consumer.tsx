// A consumer of @pklnx/design-system/ui (design-system #4), type-checked by scripts/ui-types.test.mjs
// with `tsc --noEmit --strict`: every export with typical props, and one @ts-expect-error per required
// prop and per wrong value, so a declaration that loses a requirement fails the check.
import { useRef, useState } from 'react';
import {
  AppearanceSwitch, Button, Card, I18nProvider, Icon, SegmentedControl, setColorScheme, useColorScheme,
  Dialog, DialogTrigger, Menu, MenuItem, MenuSection, MenuSeparator, MenuTrigger, Popover,
  Checkbox, Radio, RadioGroup, SearchField, Select, SelectItem, Switch, TextField,
  SearchIcon, PlusIcon, Trash2Icon, TextAlignStartIcon, LayoutGridIcon,
} from '@pklnx/design-system/ui';
import type { ButtonProps, ColorScheme, DialogPresentation, IconName, Key, Placement, PressEvent, SegmentedItem, Selection } from '@pklnx/design-system/ui';
import type { CheckboxProps, FieldLabelProps, SelectProps, TextFieldProps } from '@pklnx/design-system/ui';
import {
  AccountSwitcher, AppHeader, Avatar, List, ListItem, ListSection, NavigationLink, NavigationSection, NavigationSidebar, Tab, TabList, TabPanel, Tabs,
  InboxIcon, SendIcon,
} from '@pklnx/design-system/ui';
import type { Account, ListProps, NavigationSidebarProps, SidebarPresentation } from '@pklnx/design-system/ui';
import {
  Notification, ProgressBar, Skeleton, SkeletonShape, Spinner, Tag, TagGroup, ToastRegion, createToastQueue,
} from '@pklnx/design-system/ui';
import type { CreateToastQueueOptions, NotificationStatus, Toast, ToastQueue } from '@pklnx/design-system/ui';
import {
  DatePicker, Table, TableBody, TableCell, TableColumn, TableHeader, TableRow, Tree, TreeItem, FolderIcon,
} from '@pklnx/design-system/ui';
import type { DatePickerProps, IsoDate, SortDescriptor, TableProps, TreeProps } from '@pklnx/design-system/ui';

// Part 7: data, with refs.
interface File { id: string; name: string; size: string }
export function Data() {
  const tableRef = useRef<HTMLTableElement>(null);
  const rowRef = useRef<HTMLTableRowElement>(null);
  const cellRef = useRef<HTMLTableCellElement>(null);
  const sectionRef = useRef<HTMLTableSectionElement>(null);
  const divRef = useRef<HTMLDivElement>(null);
  const [sort, setSort] = useState<SortDescriptor>({ column: 'name', direction: 'ascending' });
  const [due, setDue] = useState<IsoDate | null>('2026-11-24');
  const files: File[] = [{ id: 'a', name: 'Rechnung.pdf', size: '1,2 MB' }];
  const columns = [{ id: 'name', name: 'Name' }, { id: 'size', name: 'Größe' }];
  const tableProps: TableProps = { 'aria-label': 'Anhänge', children: null };
  const pickerProps: DatePickerProps = { label: 'Datum' };
  const treeProps: TreeProps = { 'aria-labelledby': 'folders', children: null };
  return (
    <I18nProvider locale="de-DE">
      <Table ref={tableRef} aria-label="Anhänge" selectionMode="multiple" onSelectionChange={(keys: Selection) => keys} sortDescriptor={sort} onSortChange={setSort} onRowAction={(key: Key) => key}>
        <TableHeader ref={sectionRef}>
          <TableColumn id="name" isRowHeader allowsSorting ref={cellRef}>Name</TableColumn>
          <TableColumn id="size" align="end">Größe</TableColumn>
        </TableHeader>
        <TableBody ref={sectionRef} items={files} renderEmptyState={() => 'Keine Dateien'}>
          {(file) => <TableRow id={file.id} ref={rowRef}><TableCell ref={cellRef}>{file.name}</TableCell><TableCell align="end">{file.size}</TableCell></TableRow>}
        </TableBody>
      </Table>
      <Table {...tableProps}>
        <TableHeader columns={columns}>{(c) => <TableColumn id={c.id} isRowHeader={c.id === 'name'}>{c.name}</TableColumn>}</TableHeader>
        <TableBody emptyLabel="Leer" />
      </Table>
      <DatePicker ref={divRef} label="Fällig am" value={due} onChange={(v: IsoDate | null) => setDue(v)} minValue="2026-11-01" maxValue={null} isDateUnavailable={(d: IsoDate) => d.endsWith('-25')} description="TT.MM.JJJJ" error="Zu spät" firstDayOfWeek="mon" />
      <DatePicker {...pickerProps} defaultValue="" defaultOpen />
      <Tree ref={divRef} aria-label="Ordner" selectionMode="single" defaultExpandedKeys={['inbox']} onExpandedChange={(keys: Set<Key>) => keys} onAction={(key: Key) => key}>
        <TreeItem id="inbox" label="Posteingang" icon={<InboxIcon />} count={12} ref={divRef}>
          <TreeItem id="receipts" label="Belege" icon={<FolderIcon />} />
        </TreeItem>
        <TreeItem id="sent" label={<b>Gesendet</b>} textValue="Gesendet" />
      </Tree>
      <Tree {...treeProps} />
      {/* @ts-expect-error a Table needs aria-label or aria-labelledby */}
      <Table><TableHeader><TableColumn isRowHeader>Name</TableColumn></TableHeader><TableBody /></Table>
      {/* @ts-expect-error a TableRow needs an id */}
      <Table aria-label="X"><TableHeader><TableColumn isRowHeader>Name</TableColumn></TableHeader><TableBody><TableRow><TableCell>A</TableCell></TableRow></TableBody></Table>
      {/* @ts-expect-error no such alignment */}
      <TableColumn align="center">Name</TableColumn>
      {/* @ts-expect-error a DatePicker takes ISO strings, not Dates */}
      <DatePicker label="Datum" value={new Date()} />
      {/* @ts-expect-error a DatePicker needs a label, aria-label or aria-labelledby */}
      <DatePicker value="2026-11-24" />
      {/* @ts-expect-error onChange receives a string */}
      <DatePicker label="Datum" onChange={(d: Date) => d} />
      {/* @ts-expect-error a Tree needs aria-label or aria-labelledby */}
      <Tree><TreeItem id="a" label="A" /></Tree>
      {/* @ts-expect-error a TreeItem whose label is no string needs textValue */}
      <Tree aria-label="X"><TreeItem id="a" label={<b>A</b>} /></Tree>
      {/* @ts-expect-error a TreeItem needs an id */}
      <Tree aria-label="X"><TreeItem label="A" /></Tree>
    </I18nProvider>
  );
}

// Part 6: feedback, with refs.
const queueOptions: CreateToastQueueOptions = { maxVisibleToasts: 2 };
const toasts: ToastQueue = createToastQueue(queueOptions);
const sent: Toast = { status: 'success', title: 'Gesendet', description: 'Die Nachricht ist unterwegs.' };
const sentKey: string = toasts.add(sent, { timeout: 5000, onClose: () => {} });
toasts.close(sentKey);
export function Feedback() {
  const groupRef = useRef<HTMLDivElement>(null);
  const shapeRef = useRef<HTMLSpanElement>(null);
  const [labels, setLabels] = useState<string[]>(['Rechnung', 'Reise']);
  const status: NotificationStatus = 'warning';
  return (
    <I18nProvider locale="de-DE">
      <TagGroup ref={groupRef} label="Etiketten" description="Entfernen mit Entf" onRemove={(keys: Set<Key>) => setLabels(labels.filter((l) => !keys.has(l)))} renderEmptyState={() => 'Keine'}>
        {labels.map((l) => <Tag key={l} id={l} ref={groupRef}>{l}</Tag>)}
      </TagGroup>
      <TagGroup aria-label="Filter" selectionMode="multiple" defaultSelectedKeys={['pdf']} onSelectionChange={(keys: Selection) => keys}>
        <Tag id="pdf" textValue="PDF"><span>PDF</span></Tag>
      </TagGroup>
      <Notification ref={groupRef} status={status} statusLabel="Achtung" action={<Button variant="plain">Aufräumen</Button>} onClose={() => {}} closeLabel="Ausblenden">Der Speicher ist fast voll.</Notification>
      <ToastRegion queue={toasts} ref={groupRef} />
      <ProgressBar ref={groupRef} label="Hochladen" value={40} />
      <ProgressBar aria-label="Synchronisation" isIndeterminate />
      <ProgressBar label="Speicher" value={4.2} maxValue={5} valueLabel="4,2 GB von 5 GB" showValueLabel formatOptions={{ style: 'percent' }} />
      <Spinner ref={groupRef} size="l" aria-label="Nachrichten werden geladen" />
      <Skeleton ref={groupRef} isLoading={labels.length === 0} label="Wird geladen" shapes={<SkeletonShape ref={shapeRef} variant="circle" />}>Inhalt</Skeleton>
      <SkeletonShape lines={3} width="60%" height={12} />
      {/* @ts-expect-error a TagGroup needs a label, aria-label or aria-labelledby */}
      <TagGroup><Tag id="a">A</Tag></TagGroup>
      {/* @ts-expect-error a Tag needs an id */}
      <TagGroup aria-label="X"><Tag>A</Tag></TagGroup>
      {/* @ts-expect-error no such status */}
      <Notification status="error">Text</Notification>
      {/* @ts-expect-error a Notification needs its message */}
      <Notification status="info" />
      {/* @ts-expect-error a ToastRegion needs its queue */}
      <ToastRegion />
      {/* @ts-expect-error a ProgressBar needs a label, aria-label or aria-labelledby */}
      <ProgressBar value={40} />
      {/* @ts-expect-error no such spinner size */}
      <Spinner size="xl" />
      {/* @ts-expect-error no such shape */}
      <SkeletonShape variant="square" />
    </I18nProvider>
  );
}
// @ts-expect-error a toast's status is one of the four
toasts.add({ status: 'error' });

// Part 5: navigation, with refs.
export function Navigation() {
  const gridRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const linkRef = useRef<HTMLAnchorElement>(null);
  const cardRef = useRef<HTMLButtonElement>(null);
  const avatarRef = useRef<HTMLSpanElement>(null);
  const [account, setAccount] = useState<string | null>(null);
  const [folders, setFolders] = useState<Selection>(new Set<Key>(['inbox']));
  const [tab, setTab] = useState<Key>('text');
  const [drawer, setDrawer] = useState(false);
  const accounts: Account[] = [{ id: 'private', name: 'Privat', count: 12 }, { id: 'work', name: 'Arbeit', initials: 'AR' }];
  const list: ListProps = { 'aria-label': 'Ordner', variant: 'message', children: <ListItem id="m">Anna</ListItem> };
  const presentation: SidebarPresentation = 'auto';
  const sidebar: NavigationSidebarProps = { 'aria-label': 'Postfächer', presentation, isDrawerOpen: drawer, onDrawerOpenChange: (open: boolean) => setDrawer(open), children: null };
  return (
    <I18nProvider locale="de-DE">
      <AppHeader brand="pklnx" search={<SearchField aria-label="Suchen" />} actions={<Avatar ref={avatarRef} name="Robert Pöhler" aria-label="Robert Pöhler" />} />
      <NavigationSidebar {...sidebar} ref={navRef} hideDrawerButton openLabel="Menü" closeLabel="Zu">
        <NavigationSection title="Mail">
          <NavigationLink ref={linkRef} href="#inbox" icon={<InboxIcon />} count={12} isCurrent onPress={(e: PressEvent) => e.pointerType}>Posteingang</NavigationLink>
        </NavigationSection>
        <NavigationSection aria-label="Weitere">
          <NavigationLink href="#sent" icon={<SendIcon />}>Gesendet</NavigationLink>
        </NavigationSection>
      </NavigationSidebar>
      <AccountSwitcher ref={cardRef} accounts={accounts} value={account} onChange={(v: string | null) => setAccount(v)} onAddAccount={() => {}} allCount={15} />
      <List ref={gridRef} aria-label="Ordner" selectionMode="single" selectionBehavior="replace" selectedKeys={folders} onSelectionChange={(keys: Selection) => setFolders(keys)} onAction={(k: Key) => k}>
        <ListSection title="Postfächer">
          <ListItem id="inbox" icon={<InboxIcon />} count={12} chevron>Posteingang</ListItem>
          <ListItem id="labels" textValue="Etiketten" description="Zweite Zeile"><span>Etiketten</span></ListItem>
        </ListSection>
      </List>
      <List {...list} />
      <Tabs selectedKey={tab} onSelectionChange={(k: Key) => setTab(k)} keyboardActivation="manual">
        <TabList aria-label="Ansicht">
          <Tab id="text" icon={<InboxIcon />}>Text</Tab>
          <Tab id="html">HTML</Tab>
        </TabList>
        <TabPanel id="text">T</TabPanel>
        <TabPanel id="html">H</TabPanel>
      </Tabs>
      <Avatar initials="RP" size="l" />
      {/* @ts-expect-error a List needs aria-label or aria-labelledby */}
      <List><ListItem id="a">A</ListItem></List>
      {/* @ts-expect-error no such list variant */}
      <List aria-label="X" variant="cards"><ListItem id="a">A</ListItem></List>
      {/* @ts-expect-error a section without a title needs aria-label */}
      <ListSection><ListItem id="a">A</ListItem></ListSection>
      {/* @ts-expect-error a TabList needs aria-label or aria-labelledby */}
      <TabList><Tab id="a">A</Tab></TabList>
      {/* @ts-expect-error a Tab needs an id */}
      <Tab>A</Tab>
      {/* @ts-expect-error a TabPanel needs an id */}
      <TabPanel>A</TabPanel>
      {/* @ts-expect-error a NavigationSidebar needs aria-label */}
      <NavigationSidebar>{null}</NavigationSidebar>
      {/* @ts-expect-error no such presentation */}
      <NavigationSidebar aria-label="X" presentation="sheet">{null}</NavigationSidebar>
      {/* @ts-expect-error a NavigationLink needs an href */}
      <NavigationLink>Posteingang</NavigationLink>
      {/* @ts-expect-error an AccountSwitcher needs its accounts */}
      <AccountSwitcher />
      {/* @ts-expect-error an account needs a name */}
      <AccountSwitcher accounts={[{ id: 'a' }]} />
      {/* @ts-expect-error an Avatar needs a name or initials */}
      <Avatar />
      {/* @ts-expect-error no such avatar size */}
      <Avatar name="A" size="xl" />
    </I18nProvider>
  );
}

// Part 4: the form controls, with refs.
export function Forms() {
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const optionRef = useRef<HTMLDivElement>(null);
  const [name, setName] = useState('');
  const [folder, setFolder] = useState<Key | null>(null);
  const [view, setView] = useState<string | null>('list');
  const [on, setOn] = useState(false);
  const named: FieldLabelProps = { 'aria-label': 'Betreff' };
  const text: TextFieldProps = { label: 'Name', value: name, onChange: (v: string) => setName(v) };
  const select: SelectProps = { label: 'Ordner', value: folder, onChange: (k: Key | null) => setFolder(k), children: <SelectItem id="sent">Gesendet</SelectItem> };
  const box: CheckboxProps = { children: 'Merken', isIndeterminate: true };
  return (
    <>
      <TextField {...text} ref={rootRef} inputRef={inputRef} description="Wie auf dem Ausweis" error={name ? undefined : 'Pflichtfeld'} isRequired autoComplete="name" />
      <TextField label="Notiz" multiline rows={3} inputRef={areaRef} placeholder="Ein paar Worte" />
      <TextField {...named} type="email" isInvalid={false} />
      <SearchField aria-label="Suchen" placeholder="Suchen" onSubmit={(v: string) => v} onClear={() => setName('')} clearLabel="Leeren" inputRef={inputRef} />
      <Select {...select} />
      <Select label="Ordner" value={folder} onChange={(k: Key | null) => setFolder(k)} ref={rootRef} placeholder="Wählen" description="Ziel" error={folder === null ? 'Bitte wählen.' : undefined}>
        <SelectItem id="inbox" ref={optionRef}>Posteingang</SelectItem>
        <SelectItem id="news" textValue="Newsletter"><span>Newsletter</span></SelectItem>
      </Select>
      <Checkbox {...box} ref={rootRef} onChange={(v: boolean) => setOn(v)} />
      <Checkbox aria-label="Nachricht auswählen" isSelected={on} error="Bitte zustimmen." />
      <RadioGroup label="Ansicht" value={view} onChange={(v: string) => setView(v)} orientation="horizontal" ref={rootRef}>
        <Radio value="list" ref={rootRef}>Liste</Radio>
        <Radio value="grid" description="Kacheln" isDisabled>Raster</Radio>
      </RadioGroup>
      <Switch isSelected={on} onChange={(v: boolean) => setOn(v)} description="Vorschau" ref={rootRef}>Vorschau</Switch>
      {/* @ts-expect-error a TextField needs a label, aria-label or aria-labelledby */}
      <TextField />
      {/* @ts-expect-error no such input type */}
      <TextField label="Zahl" type="number" />
      {/* @ts-expect-error onChange of a TextField reports a string */}
      <TextField label="X" onChange={(v: number) => v} />
      {/* @ts-expect-error a SearchField needs a label, aria-label or aria-labelledby */}
      <SearchField placeholder="Suchen" />
      {/* @ts-expect-error a Select needs a label, aria-label or aria-labelledby */}
      <Select><SelectItem id="a">A</SelectItem></Select>
      {/* @ts-expect-error a Select needs its options */}
      <Select label="Leer" />
      {/* @ts-expect-error a SelectItem needs an id */}
      <SelectItem>A</SelectItem>
      {/* @ts-expect-error a Checkbox needs a label or aria-label */}
      <Checkbox />
      {/* @ts-expect-error a RadioGroup needs a label, aria-label or aria-labelledby */}
      <RadioGroup><Radio value="a">A</Radio></RadioGroup>
      {/* @ts-expect-error no such orientation */}
      <RadioGroup label="X" orientation="diagonal"><Radio value="a">A</Radio></RadioGroup>
      {/* @ts-expect-error a Radio needs a value */}
      <Radio>A</Radio>
      {/* @ts-expect-error a Switch needs a label or aria-label */}
      <Switch />
    </>
  );
}

// Part 3: the overlays, with refs.
export function Overlays() {
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const popoverRef = useRef<HTMLElement>(null);
  const [sort, setSort] = useState<Selection>(new Set<Key>(['date']));
  const [open, setOpen] = useState(false);
  const presentation: DialogPresentation = 'auto';
  const placement: Placement = 'bottom end';
  return (
    <>
      <DialogTrigger>
        <Button>Info</Button>
        <Popover aria-label="Speicher" placement={placement} ref={popoverRef}>{({ close }) => <Button onPress={close}>OK</Button>}</Popover>
      </DialogTrigger>
      <MenuTrigger onOpenChange={(o: boolean) => o}>
        <Button icon={<PlusIcon />} aria-label="Mehr" />
        <Menu ref={menuRef} onAction={(key: Key) => key} placement="bottom start">
          <MenuSection title="Ablage">
            <MenuItem id="archive" ref={itemRef} icon={<PlusIcon />} shortcut="⌘A">Archivieren</MenuItem>
            <MenuItem id="labels" textValue="Etiketten"><span>Etiketten</span></MenuItem>
          </MenuSection>
          <MenuSeparator />
          <MenuSection aria-label="Gefahr"><MenuItem id="delete" variant="danger" isDisabled={false}>Löschen</MenuItem></MenuSection>
        </Menu>
      </MenuTrigger>
      <MenuTrigger>
        <Button>Sortieren</Button>
        <Menu aria-label="Sortierung" selectionMode="single" selectedKeys={sort} onSelectionChange={(keys: Selection) => setSort(keys)}>
          <MenuItem id="date">Datum</MenuItem>
        </Menu>
      </MenuTrigger>
      <DialogTrigger isOpen={open} onOpenChange={setOpen}>
        <Button>Umbenennen</Button>
        <Dialog ref={dialogRef} title="Ordner umbenennen" presentation={presentation} isDismissable actions={({ close }) => <Button variant="primary" onPress={close}>Sichern</Button>}>Text</Dialog>
      </DialogTrigger>
      <Dialog title="Konto löschen?" role="alertdialog" defaultOpen presentation="sheet" isKeyboardDismissDisabled closeLabel="Fertig" hideCloseButton={false}>Text</Dialog>
      {/* @ts-expect-error a Dialog needs a title */}
      <Dialog>Text</Dialog>
      {/* @ts-expect-error no such presentation */}
      <Dialog title="T" presentation="drawer" />
      {/* @ts-expect-error a Popover needs aria-label or aria-labelledby */}
      <Popover>Text</Popover>
      {/* @ts-expect-error a MenuItem needs its label */}
      <MenuItem id="x" />
      {/* @ts-expect-error no such item variant */}
      <MenuItem variant="warning">X</MenuItem>
      {/* @ts-expect-error a section without a title needs aria-label */}
      <MenuSection><MenuItem>X</MenuItem></MenuSection>
      {/* @ts-expect-error no such selection mode */}
      <Menu selectionMode="some"><MenuItem>X</MenuItem></Menu>
      {/* @ts-expect-error DialogTrigger needs its trigger and overlay */}
      <DialogTrigger />
    </>
  );
}

export function App() {
  const [view, setView] = useState<'list' | 'grid'>('list');
  const { scheme, resolved } = useColorScheme();
  const s: ColorScheme = scheme;
  const r: 'light' | 'dark' = resolved;
  const name: IconName = 'trash-2';
  const items: SegmentedItem<'list' | 'grid'>[] = [{ id: 'list', label: 'Liste' }, { id: 'grid', icon: <LayoutGridIcon />, 'aria-label': 'Raster' }];
  const props: ButtonProps = { variant: 'primary', children: 'Speichern' };
  setColorScheme('dark');
  setColorScheme(s);
  return (
    <I18nProvider locale="de-DE">
      <Card as="section" aria-label="Konto">
        <Button {...props} />
        <Button variant="secondary" size="l" icon={<PlusIcon />} onPress={(e: PressEvent) => e.pointerType}>Neuer Ordner</Button>
        <Button icon={<Trash2Icon size={16} />} aria-label="Löschen" variant="danger" />
        <Button href="https://pklnx.space/" variant="plain" isDisabled={false}>Start</Button>
        <SegmentedControl aria-label="Ansicht" items={items} value={view} onChange={(v) => setView(v)} />
        <SegmentedControl aria-labelledby="period" items={[{ id: 'a', label: 'A' }, { id: 'b', icon: <TextAlignStartIcon />, 'aria-label': 'B' }]} defaultValue="a" size="l" />
        <AppearanceSwitch onChange={(v: ColorScheme) => setColorScheme(v)} />
        <AppearanceSwitch value="light" applyToDocument={false} iconOnly labels={{ light: 'Tag' }} aria-label="Modus" />
        <Icon name={name} size={20} label={r} />
        <SearchIcon label="Suchen" className="x" />
      </Card>
      {/* @ts-expect-error a Button needs a label or an aria-label */}
      <Button icon={<PlusIcon />} />
      {/* @ts-expect-error an icon-only Button needs its icon */}
      <Button aria-label="Leer" />
      {/* @ts-expect-error no such variant */}
      <Button variant="ghost">Alt</Button>
      {/* @ts-expect-error no such size */}
      <Button size="xl">Groß</Button>
      {/* @ts-expect-error SegmentedControl needs items */}
      <SegmentedControl aria-label="Ansicht" />
      {/* @ts-expect-error SegmentedControl needs aria-label or aria-labelledby */}
      <SegmentedControl items={items} />
      {/* @ts-expect-error an icon-only segment needs aria-label */}
      <SegmentedControl aria-label="X" items={[{ id: 'a', icon: <PlusIcon /> }]} />
      {/* @ts-expect-error value must be one of the item ids */}
      <SegmentedControl aria-label="X" items={items} value="cols" />
      {/* @ts-expect-error Icon needs a name */}
      <Icon />
      {/* @ts-expect-error not a name of the list */}
      <Icon name="star" />
      {/* @ts-expect-error no such scheme */}
      <AppearanceSwitch value="sepia" />
      {/* @ts-expect-error I18nProvider needs children */}
      <I18nProvider locale="en-US" />
      {/* @ts-expect-error Card has no element "script" */}
      <Card as="script" />
    </I18nProvider>
  );
}

// @ts-expect-error no such scheme
setColorScheme('auto');
