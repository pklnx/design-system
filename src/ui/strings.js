// The strings the components bring themselves (plan A7), in German and English. The language follows
// React Aria's useLocale(): the nearest I18nProvider, else navigator.language, never the page's
// `lang`. `de` and every `de-*` locale get German, every other locale English. Each string can be
// overridden by a prop of the component that shows it.
import { useLocale } from 'react-aria-components';

export const STRINGS = {
  de: { appearance: 'Darstellung', system: 'System', light: 'Hell', dark: 'Dunkel', close: 'Schließen' },
  en: { appearance: 'Appearance', system: 'System', light: 'Light', dark: 'Dark', close: 'Close' },
};

export const languageOf = (locale) => (/^de(-|$)/i.test(locale || '') ? 'de' : 'en');

export function useStrings() {
  const { locale } = useLocale();
  return STRINGS[languageOf(locale)];
}
