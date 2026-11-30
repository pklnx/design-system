// Select (plan, part 4): one choice out of a list, on React Aria `Select`. The trigger is a field (`field`
// with the 1px `control-border` boundary, 3:1, radius-l, 44px high) that shows the chosen option's text, or
// the placeholder in `text-secondary`, and a chevron; it opens the list in the popover card of part 3
// (`PopoverSurface`, at least as wide as the trigger), a modal overlay (plan A8: on iOS React Aria's
// scroll-lock style is blocked under `style-src 'self'`; the card sets `overscroll-behavior: contain`).
// The options are `SelectItem`s: the chosen one carries a check mark (`accent`, the non-colour cue of the
// selected state), the one under the keyboard or the pointer lies on `highlight`, keyboard focus adds the
// inset ring of rows (plan A5). Label, description and error as in TextField; invalid turns the boundary
// `danger`. Keyboard (React Aria): Enter, Space, ArrowDown or ArrowUp on the trigger open the list; typing
// letters on the closed trigger chooses the next option that starts with them, in the open list it moves
// there; arrows move, Home and End jump, Enter or Space chooses and closes, Escape closes; the focus returns
// to the trigger. Without a visible `label` it needs `aria-label` or `aria-labelledby`.
// Refs: forwardRef on Select (the root element) and SelectItem (the option element), React 18.3 and 19.
import { forwardRef } from 'react';
import { Button as AriaButton, ListBox, ListBoxItem, Select as AriaSelect, SelectValue, Text } from 'react-aria-components';
import { CheckIcon, ChevronDownIcon } from './icons.js';
import { PopoverSurface } from './Popover.js';
import { cx } from './internal/cx.js';
import { FieldDescription, FieldErrorText, FieldLabel, invalidOf } from './internal/Field.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

// React Aria's Popover sets --trigger-width on the popover; the list is at least as wide as the trigger.
// Written through CSSOM (element.style), which `style-src 'self'` allows, like React Aria's positioning.
const TRIGGER_WIDTH = { minWidth: 'var(--trigger-width)' };

// The trigger shows the chosen option's text (its textValue), or the placeholder.
const value = ({ isPlaceholder, selectedText, defaultChildren }) => (isPlaceholder ? defaultChildren : selectedText);

export const Select = /* @__PURE__ */ forwardRef(function Select({ label, description, error, isInvalid, children, className, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  return (
    <AriaSelect {...rest} ref={markerRef} isInvalid={invalidOf(isInvalid, error)} className={cx('pklnx-field', 'pklnx-select', className)}>
      <FieldLabel>{label}</FieldLabel>
      <AriaButton className="pklnx-select__button">
        <SelectValue className="pklnx-select__value">{value}</SelectValue>
        <span className="pklnx-select__chevron" aria-hidden="true"><ChevronDownIcon /></span>
      </AriaButton>
      <FieldDescription>{description}</FieldDescription>
      <FieldErrorText>{error}</FieldErrorText>
      <PopoverSurface className="pklnx-popover--select" style={TRIGGER_WIDTH}>
        <ListBox className="pklnx-listbox">{children}</ListBox>
      </PopoverSurface>
    </AriaSelect>
  );
});

export const SelectItem = /* @__PURE__ */ forwardRef(function SelectItem({ textValue, children, className, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  // Typeahead and the trigger's text read textValue; a plain string label is its own.
  const text = textValue !== undefined && textValue !== null ? textValue : typeof children === 'string' ? children : undefined;
  return (
    <ListBoxItem {...rest} ref={markerRef} textValue={text} className={cx('pklnx-select-item', className)}>
      {({ isSelected }) => (
        <>
          <span className="pklnx-select-item__check" aria-hidden="true">{isSelected ? <CheckIcon /> : null}</span>
          <Text slot="label" className="pklnx-select-item__label">{children}</Text>
        </>
      )}
    </ListBoxItem>
  );
});
