// AppearanceSwitch (plan A6): a SegmentedControl with System, Light and Dark (monitor, sun, moon).
// It shows the scheme of the document (useColorScheme) unless `value` is given, applies a choice with
// setColorScheme unless `applyToDocument` is false, and reports it through `onChange`, so the app can
// remember it.
import { SegmentedControl } from './SegmentedControl.js';
import { MonitorIcon, MoonIcon, SunIcon } from './icons.js';
import { setColorScheme, useColorScheme } from './colorScheme.js';
import { useStrings } from './strings.js';

export function AppearanceSwitch({ value, onChange, applyToDocument = true, iconOnly = false, labels, 'aria-label': ariaLabel, ...rest }) {
  const strings = { ...useStrings(), ...(labels || {}) };
  const { scheme } = useColorScheme();
  const item = (id, Icon) => ({ id, icon: <Icon />, label: iconOnly ? undefined : strings[id], 'aria-label': iconOnly ? strings[id] : undefined });
  return (
    <SegmentedControl
      {...rest}
      aria-label={ariaLabel || strings.appearance}
      items={[item('system', MonitorIcon), item('light', SunIcon), item('dark', MoonIcon)]}
      {...(value !== undefined ? { value } : applyToDocument ? { value: scheme } : { defaultValue: scheme })}
      onChange={(next) => {
        if (applyToDocument) setColorScheme(next);
        if (onChange) onChange(next);
      }}
    />
  );
}
