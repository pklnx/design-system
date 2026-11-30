// The pklnx components on claude.ai and the site (window.Pklnx): the component library of #4 (ui/, the
// files the package ships, built from src/ui/ by scripts/build.mjs), the brand parts (Logo, Prompt), and
// the Carbon React components with pklnx defaults. Three Carbon components gave their names to the library
// and are CarbonButton, CarbonTextField and CarbonIcon until #5 removes them (pklnx/design-system-legacy#92, A4). Built into one
// classic script by scripts/build.mjs. src/ui/ itself never touches window.
import React from 'react';
import {
  AppearanceSwitch, Button, Card, Checkbox, Dialog, DialogTrigger, I18nProvider, Icon, Menu, MenuItem, MenuSection, MenuSeparator, MenuTrigger,
  Popover, Radio, RadioGroup, SearchField, SegmentedControl, Select, SelectItem, Switch, TextField,
  List, ListItem, ListSection, Tabs, TabList, Tab, TabPanel, NavigationSidebar, NavigationSection, NavigationLink, AccountSwitcher, Avatar, AppHeader,
  TagGroup, Tag, Notification, ToastRegion, createToastQueue, ProgressBar, Spinner, Skeleton, SkeletonShape,
  Table, TableHeader, TableColumn, TableBody, TableRow, TableCell, DatePicker, Tree, TreeItem,
} from '../ui/index.js';
import {
  Button as CButton, CodeSnippet, Tile, Link, TextInput, TextArea,
  Header, HeaderName, HeaderNavigation, HeaderMenuItem, SkipToContent,
  preview__IconIndicator as IconIndicator,
} from '@carbon/react';
import {
  Terminal, BareMetalServer, Email, Cloud, Security, Password, Earth, ArrowRight,
  Launch, Checkmark, Close, Copy, DataBase, Locked,
} from '@carbon/icons-react';

/* global __PKLNX_LOGO__ */
const GEO = __PKLNX_LOGO__;
const cx = (...a) => a.filter(Boolean).join(' ');

/**
 * Wordmark, mark or lockup (the plates in front of the wordmark). The text follows CSS `color`;
 * the dot and the plates are always `--star`, unless `mono`.
 */
export function Logo({ variant = 'wordmark', height, mono = false, title = 'pklnx.space', className }) {
  const vbText = variant === 'mark' ? GEO.mark.viewBox : variant === 'lockup' ? GEO.lockup.viewBox : GEO.word.viewBox;
  const vb = vbText.split(' ').map(Number);
  const h = height || (variant === 'wordmark' ? 40 : 48);
  const w = Math.round((h * vb[2]) / vb[3] * 100) / 100;
  const accent = { fill: mono ? 'currentColor' : 'var(--star)' };
  const plates = GEO.mark.plates.map((d) => <path key={d} style={accent} d={d} />);
  const word = [<path key="text" fill="currentColor" d={GEO.word.text} />, <path key="star" style={accent} d={GEO.word.star} />];
  return (
    <svg viewBox={vbText} width={w} height={h} role="img" aria-label={title} className={cx('pk-logo', className)}>
      {variant === 'mark' ? plates : null}
      {variant === 'lockup' ? <g transform={GEO.lockup.transform}>{plates}</g> : null}
      {variant === 'mark' ? null : word}
    </svg>
  );
}

const ICONS = {
  terminal: Terminal, server: BareMetalServer, mail: Email, cloud: Cloud, shield: Security, key: Password,
  globe: Earth, 'arrow-right': ArrowRight, external: Launch, check: Checkmark, close: Close, copy: Copy,
  database: DataBase, lock: Locked,
};

/** Carbon icon by pklnx name. 16, 20, 24 or 32px. The star is no icon (pklnx/design-system-legacy#91). */
export function CarbonIcon({ name, size = 20, label, className }) {
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };
  const C = ICONS[name];
  return C ? <C size={size} className={cx('pk-icon', className)} {...a11y} /> : null;
}

/** Carbon Button. `kind` primary at most once per view. `icon` is a pklnx icon name. */
export function CarbonButton({ kind, variant, icon, size = 'lg', children, ...rest }) {
  const k = kind || ({ primary: 'primary', secondary: 'secondary', ghost: 'ghost' })[variant] || 'secondary';
  const C = icon ? ICONS[icon] : undefined;
  return <CButton kind={k} size={size} renderIcon={C} {...rest}>{children}</CButton>;
}

/** Section heading as a shell prompt: `$ ls ./services`. */
export function Prompt({ cmd, as = 'h2', id, className, children }) {
  const Tag = as;
  return (
    <Tag id={id} className={cx('pk-prompt', as === 'h3' && 'pk-prompt--h3', className)}>
      <span className="pk-prompt__sign" aria-hidden="true">$</span> {cmd || children}
    </Tag>
  );
}

const STATUS = {
  ok: ['succeeded', 'läuft'], warn: ['caution-minor', 'Wartung'], err: ['failed', 'gestört'], off: ['not-started', 'aus'],
  info: ['informative', 'Hinweis'],
};
/** Carbon icon indicator: shape, color and word. Never color alone. */
export function StatusBadge({ status = 'ok', children, size = 16, className }) {
  const [kind, word] = STATUS[status] || STATUS.ok;
  return <IconIndicator kind={kind} label={children || word} size={size} className={className} />;
}

/** A service or project as a Carbon tile: name, status, host link, one sentence. */
export function ServiceCard({ name, host, href, status, children, className }) {
  return (
    <Tile className={cx('pk-card', className)}>
      <div className="pk-card__head">
        <h3 className="pk-card__title">{name}</h3>
        {status ? <StatusBadge status={status} /> : null}
      </div>
      {children ? <p className="pk-card__body">{children}</p> : null}
      {host ? (
        <div className="pk-card__foot">
          <Link className="pk-card__host" href={href || `https://${host}`} renderIcon={Launch}>{host}</Link>
        </div>
      ) : null}
    </Tile>
  );
}

/** Carbon code snippet with a label above. Single line for one command, multi for blocks. */
export function CodeBlock({ code = '', label, type, copyable = true, className }) {
  const t = type || (code.includes('\n') ? 'multi' : 'single');
  return (
    <div className={cx('pk-code', className)}>
      {label ? <span className="pk-code__label">{label}</span> : null}
      <CodeSnippet type={t} hideCopyButton={!copyable} feedback="Kopiert" copyButtonDescription="Code kopieren"
        aria-label={label || 'Code'} showMoreText="Mehr anzeigen" showLessText="Weniger anzeigen" wrapText={false}>
        {code}
      </CodeSnippet>
    </div>
  );
}

/** Carbon text input or text area with label, helper text and error. */
export function CarbonTextField({ id, label, hint, error, multiline = false, ...rest }) {
  const C = multiline ? TextArea : TextInput;
  return <C id={id} labelText={label} helperText={hint} invalid={!!error} invalidText={error} size={multiline ? undefined : 'lg'} {...rest} />;
}

/** Carbon UI shell header with the wordmark and up to five links. `fixed` pins it to the top. */
export function SiteHeader({ links = [], homeHref = '/', logoHeight = 22, fixed = false, contentId = 'main', className }) {
  return (
    <Header aria-label="pklnx.space" className={cx(!fixed && 'pk-header', className)}>
      <SkipToContent href={`#${contentId}`}>Zum Inhalt springen</SkipToContent>
      <HeaderName href={homeHref} prefix="">
        <Logo height={logoHeight} title="pklnx.space, Startseite" />
      </HeaderName>
      {links.length ? (
        <HeaderNavigation aria-label="Hauptnavigation">
          {links.map((l) => (
            <HeaderMenuItem key={l.href} href={l.href} isActive={!!l.current} aria-current={l.current ? 'page' : undefined}>{l.label}</HeaderMenuItem>
          ))}
        </HeaderNavigation>
      ) : null}
    </Header>
  );
}

window.Pklnx = Object.assign(window.Pklnx || {}, { Logo, Button, Card, SegmentedControl, AppearanceSwitch, Popover, DialogTrigger, Dialog, MenuTrigger, Menu, MenuItem, MenuSection, MenuSeparator, TextField, SearchField, Select, SelectItem, Checkbox, RadioGroup, Radio, Switch, List, ListItem, ListSection, Tabs, TabList, Tab, TabPanel, NavigationSidebar, NavigationSection, NavigationLink, AccountSwitcher, Avatar, AppHeader, TagGroup, Tag, Notification, ToastRegion, createToastQueue, ProgressBar, Spinner, Skeleton, SkeletonShape, Table, TableHeader, TableColumn, TableBody, TableRow, TableCell, DatePicker, Tree, TreeItem, Icon, I18nProvider, Prompt, StatusBadge, ServiceCard, CodeBlock, SiteHeader, CarbonButton, CarbonTextField, CarbonIcon });
