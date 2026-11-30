// The strings the components bring themselves (plan A7), in German and English. The language follows
// React Aria's useLocale(): the nearest I18nProvider, else navigator.language, never the page's
// `lang`. `de` and every `de-*` locale get German, every other locale English. Each string can be
// overridden by a prop of the component that shows it.
import { useLocale } from 'react-aria-components';

export const STRINGS = {
  de: { appearance: 'Darstellung', system: 'System', light: 'Hell', dark: 'Dunkel', close: 'Schließen', openNavigation: 'Navigation öffnen', accounts: 'Konten', allAccounts: 'Alle Konten', addAccount: 'Konto hinzufügen', loading: 'Wird geladen', info: 'Hinweis', success: 'Erfolg', warning: 'Warnung', danger: 'Fehler', noEntries: 'Keine Einträge', selection: 'Auswahl' },
  en: { appearance: 'Appearance', system: 'System', light: 'Light', dark: 'Dark', close: 'Close', openNavigation: 'Open navigation', accounts: 'Accounts', allAccounts: 'All accounts', addAccount: 'Add account', loading: 'Loading', info: 'Info', success: 'Success', warning: 'Warning', danger: 'Error', noEntries: 'No entries', selection: 'Selection' },
};

export const languageOf = (locale) => (/^de(-|$)/i.test(locale || '') ? 'de' : 'en');

export function useStrings() {
  const { locale } = useLocale();
  return STRINGS[languageOf(locale)];
}
