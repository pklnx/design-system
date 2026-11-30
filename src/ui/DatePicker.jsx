// DatePicker (plan, part 7): a date field with a calendar, on React Aria `DatePicker` (`Group`, `DateInput`
// with `DateSegment`s, the calendar `Button`) and React Aria `Calendar` in the popover card of part 3
// (`PopoverSurface`; a modal overlay, plan A8: on iOS React Aria's scroll-lock style is blocked under
// `style-src 'self'`, the card sets `overscroll-behavior: contain`). The props take and return ISO date
// strings (`'2026-11-24'`), so a consumer needs no date library: `value`, `defaultValue`, `minValue`,
// `maxValue` and `placeholderValue` are strings (null or '' for no date), `onChange` receives the chosen date
// as a string or null, `isDateUnavailable` a string; they are converted with `parseDate` of
// `@internationalized/date`, which throws a RangeError on a string that is no ISO date. The day, month and year
// segments follow the locale (de-DE: TT.MM.JJJJ). The field is a field (`field` with the 1px `control-border`
// boundary, radius-l, 44px), with the calendar button at its end; label, description and error as in
// TextField; invalid turns the boundary `danger`. The focused segment and the focused calendar button are
// filled with the `accent`, their text `on-accent`; the focus ring lies outside the field while it holds the
// focus. The calendar: the month and year between the previous and next buttons (React Aria's localized
// „Zurück“ / „Weiter“), the weekdays (`text-secondary`) and the days, 36px circles: today `accent` at weight
// 600, the chosen day filled with the `accent` and `on-accent` (plan A5, FOUNDATION_PAIRS), the day under the
// keyboard or the pointer on `highlight`, keyboard focus with the outside ring of controls.
// Keyboard (React Aria): Tab moves through the segments and to the calendar button; ArrowUp and ArrowDown
// change a segment, digits type it, ArrowLeft and ArrowRight move between segments, Backspace clears one;
// Alt+ArrowDown, Enter or Space on the button open the calendar, where the arrow keys move by day and week,
// PageUp and PageDown by month, Home and End to the week's start and end, Enter or Space choose (and close),
// Escape closes; the focus returns to the field. Without a visible `label` it needs `aria-label` or
// `aria-labelledby`.
// Refs: forwardRef to the root element (React 18.3 and 19).
import { forwardRef, useMemo } from 'react';
import { parseDate } from '@internationalized/date';
import { Button as AriaButton, Calendar, CalendarCell, CalendarGrid, CalendarGridBody, CalendarGridHeader, CalendarHeaderCell, DateInput, DatePicker as AriaDatePicker, DateSegment, Dialog as AriaDialog, Group, Heading } from 'react-aria-components';
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from './icons.js';
import { PopoverSurface } from './Popover.js';
import { cx } from './internal/cx.js';
import { FieldDescription, FieldErrorText, FieldLabel, invalidOf } from './internal/Field.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

// An ISO date string as React Aria's CalendarDate: undefined stays undefined (not given), null and '' are no
// date (null), anything else goes through parseDate (a RangeError for a string that is no ISO date).
export const toCalendarDate = (iso) => (iso === undefined ? undefined : iso === null || iso === '' ? null : parseDate(iso));
// A CalendarDate (or null) as an ISO date string (or null).
export const toIsoDate = (date) => (date ? date.toString() : null);

// The limits and the placeholder take no null: not given, or no date, is undefined for React Aria.
const limit = (iso) => toCalendarDate(iso) ?? undefined;

export const DatePicker = /* @__PURE__ */ forwardRef(function DatePicker({ label, description, error, isInvalid, value, defaultValue, onChange, minValue, maxValue, placeholderValue, isDateUnavailable, className, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  const dates = useMemo(() => ({
    value: toCalendarDate(value),
    defaultValue: toCalendarDate(defaultValue),
    minValue: limit(minValue),
    maxValue: limit(maxValue),
    placeholderValue: limit(placeholderValue),
  }), [value, defaultValue, minValue, maxValue, placeholderValue]);
  const converted = {};
  for (const [k, v] of Object.entries(dates)) if (v !== undefined) converted[k] = v;
  if (onChange) converted.onChange = (date) => onChange(toIsoDate(date));
  if (isDateUnavailable) converted.isDateUnavailable = (date) => isDateUnavailable(date.toString());
  return (
    <AriaDatePicker {...rest} {...converted} ref={markerRef} isInvalid={invalidOf(isInvalid, error)} className={cx('pklnx-field', 'pklnx-date-picker', className)}>
      <FieldLabel>{label}</FieldLabel>
      <Group className="pklnx-date-picker__group">
        <DateInput className="pklnx-date-picker__input">
          {(segment) => <DateSegment segment={segment} className="pklnx-date-picker__segment" />}
        </DateInput>
        <AriaButton className="pklnx-date-picker__button"><CalendarIcon /></AriaButton>
      </Group>
      <FieldDescription>{description}</FieldDescription>
      <FieldErrorText>{error}</FieldErrorText>
      <PopoverSurface className="pklnx-popover--calendar">
        <AriaDialog className="pklnx-calendar-dialog">
          <Calendar className="pklnx-calendar">
            <div className="pklnx-calendar__header">
              <AriaButton slot="previous" className="pklnx-calendar__nav"><ChevronLeftIcon /></AriaButton>
              <Heading className="pklnx-calendar__heading" />
              <AriaButton slot="next" className="pklnx-calendar__nav"><ChevronRightIcon /></AriaButton>
            </div>
            <CalendarGrid className="pklnx-calendar__grid">
              <CalendarGridHeader>
                {(day) => <CalendarHeaderCell className="pklnx-calendar__weekday">{day}</CalendarHeaderCell>}
              </CalendarGridHeader>
              <CalendarGridBody>
                {(date) => <CalendarCell date={date} className="pklnx-calendar__cell" />}
              </CalendarGridBody>
            </CalendarGrid>
          </Calendar>
        </AriaDialog>
      </PopoverSurface>
    </AriaDatePicker>
  );
});
