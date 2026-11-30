// SegmentedControl: one choice out of a few, on React Aria `ToggleButtonGroup` (single selection,
// never empty). The track is `fill`; an unselected segment hovers on `fill-hover`; the selected one
// is the raised pill (`fill-raised`, weight 600 and `shadow-control`; plan A5, Q-P4). Arrow keys move
// the focus, Space or Enter selects.
import { useRef } from 'react';
import { ToggleButton, ToggleButtonGroup } from 'react-aria-components';
import { cx } from './internal/cx.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

export function SegmentedControl({ items, value, defaultValue, onChange, isDisabled, size = 'm', className, ref, ...rest }) {
  const markerRef = useAriaStyleMarker(ref);
  const list = Array.isArray(items) ? items : [];
  const first = list.length ? list[0].id : undefined;
  const selection = value !== undefined ? { selectedKeys: [value] } : { defaultSelectedKeys: [defaultValue !== undefined ? defaultValue : first] };
  // onChange reports a change only: React Aria reports a press of the selected segment too.
  const current = useRef(value !== undefined ? value : selection.defaultSelectedKeys[0]);
  if (value !== undefined) current.current = value;
  return (
    <ToggleButtonGroup
      {...rest}
      {...selection}
      ref={markerRef}
      selectionMode="single"
      disallowEmptySelection
      isDisabled={isDisabled}
      onSelectionChange={(keys) => {
        const [key] = keys;
        if (key === undefined || key === current.current) return;
        current.current = key;
        if (onChange) onChange(key);
      }}
      className={cx('pklnx-segmented', size === 'l' ? 'pklnx-segmented--l' : 'pklnx-segmented--m', className)}
    >
      {list.map((item) => (
        <ToggleButton
          key={item.id}
          id={item.id}
          isDisabled={item.isDisabled}
          aria-label={item['aria-label']}
          className={cx('pklnx-segment', item.icon && (item.label === undefined || item.label === null) && 'pklnx-segment--icon')}
        >
          {item.icon ? <span className="pklnx-segment__icon" aria-hidden="true">{item.icon}</span> : null}
          {item.label !== undefined && item.label !== null ? <span className="pklnx-segment__label">{item.label}</span> : null}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
