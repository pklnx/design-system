// A consumer of @pklnx/design-system/ui (design-system #92), type-checked by scripts/ui-types.test.mjs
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
