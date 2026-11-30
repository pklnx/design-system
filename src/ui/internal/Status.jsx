// The status of a Notification and of a toast (plan, part 6): an icon and a word, so the status is never
// told by colour alone. `info` (the accent; plan A5: info notifications use the accent), `success`,
// `warning` and `danger`; an unknown status is `info`. The word is a built-in string (A7: "Hinweis",
// "Erfolg", "Warnung", "Fehler" / "Info", "Success", "Warning", "Error"), overridden by `label`.
import { CircleAlertIcon, CircleCheckIcon, InfoIcon, TriangleAlertIcon } from '../icons.js';
import { useStrings } from '../strings.js';

export const STATUSES = ['info', 'success', 'warning', 'danger'];
const ICONS = { info: InfoIcon, success: CircleCheckIcon, warning: TriangleAlertIcon, danger: CircleAlertIcon };

export const statusOf = (status) => (STATUSES.includes(status) ? status : 'info');

// The icon of a status, hidden from assistive technology (the word says the same), with the class `<base>__icon`.
export function StatusIcon({ status, base }) {
  const Shape = ICONS[statusOf(status)];
  return <span className={`${base}__icon`} aria-hidden="true"><Shape /></span>;
}

// The word of a status, with the class `<base>__status`.
export function StatusWord({ status, label, base }) {
  const strings = useStrings();
  return <span className={`${base}__status`}>{label || strings[statusOf(status)]}</span>;
}
