// Dialog (plan, part 3): a modal dialog with a title, a close button, a body and actions, drawn as a
// centred dialog (React Aria `ModalOverlay`, `Modal`, `Dialog`) or as a bottom sheet (React Aria
// `SheetOverlay` with `position="bottom"`, `SheetBackdrop`, `Sheet`, `SheetContent`). `presentation`:
// `auto` (default) draws the sheet below the `compact` breakpoint (640px, matchMedia) and the dialog above
// it, decided when the dialog opens: an open dialog keeps its presentation until it closes, also when the
// viewport crosses the breakpoint (the two are different React trees, so a switch would remount it and lose
// what the user typed and the focus; issue 123), and the next opening decides again. `dialog` and `sheet`
// force one. Behind both lies the scrim (`pklnx-scrim`).
// Dismissing: Escape closes, unless `isKeyboardDismissDisabled`; with `isDismissable` a press outside (on
// the scrim) closes too. A sheet can also be swiped down, also without `isDismissable`. On a sheet
// `isKeyboardDismissDisabled` stops the swipe and the press on the scrim as well (React Aria's
// `preventDismissal` is one switch for all three), and without `isDismissable` a press outside it does
// nothing; on the centred dialog `isDismissable` still closes it on the scrim (issue 126).
// Focus (React Aria): it moves into the dialog on open, Tab and Shift+Tab stay inside, and it returns to
// the trigger on close. The body scrolls inside itself with `overscroll-behavior: contain` (plan A8).
// Open state: inside a DialogTrigger (its first child is the pressable), or `isOpen` / `defaultOpen` /
// `onOpenChange` on the Dialog itself. Refs: forwardRef to the dialog element (React 18.3 and 19).
import { forwardRef, useContext, useState } from 'react';
import {
  Dialog as AriaDialog, DialogTrigger as AriaDialogTrigger, Heading, Modal, ModalOverlay, OverlayTriggerStateContext,
  Sheet, SheetBackdrop, SheetContent, SheetOverlay,
} from 'react-aria-components';
import { Button } from './Button.js';
import { XIcon } from './icons.js';
import { useStrings } from './strings.js';
import { cx } from './internal/cx.js';
import { COMPACT_QUERY, useMediaQuery } from './internal/useMediaQuery.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

export const DIALOG_PRESENTATIONS = ['auto', 'dialog', 'sheet'];

// The trigger renders no element of its own: its first child is the pressable (a Button), the second the
// Dialog or the Popover it opens.
export function DialogTrigger(props) {
  useAriaStyleMarker();
  return <AriaDialogTrigger {...props} />;
}

const render = (content, close) => (typeof content === 'function' ? content({ close }) : content);

export const Dialog = /* @__PURE__ */ forwardRef(function Dialog({
  title, children, actions, presentation = 'auto', isDismissable = false, isKeyboardDismissDisabled = false,
  isOpen, defaultOpen, onOpenChange, closeLabel, hideCloseButton = false, role = 'dialog', className, ...rest
}, ref) {
  const markerRef = useAriaStyleMarker(ref);
  const strings = useStrings();
  const compact = useMediaQuery(COMPACT_QUERY);
  const mode = DIALOG_PRESENTATIONS.includes(presentation) ? presentation : 'auto';
  // Whether the dialog is open, by React Aria's rule for ModalOverlay and SheetOverlay: their own state when
  // isOpen or defaultOpen is given or no trigger is around, else the trigger's (OverlayTriggerStateContext).
  // Their own uncontrolled state is followed through onOpenChange.
  const trigger = useContext(OverlayTriggerStateContext);
  const ownState = isOpen !== undefined || defaultOpen !== undefined || !trigger;
  const [ownOpen, setOwnOpen] = useState(defaultOpen === true);
  const open = !ownState ? trigger.isOpen : isOpen !== undefined ? isOpen === true : ownOpen;
  // `auto`: the breakpoint as it was when the dialog last opened (or mounted open), so an open dialog does
  // not switch between the two trees (issue 123); set during render, before the opening is committed.
  const [openedCompact, setOpenedCompact] = useState(compact);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setOpenedCompact(compact);
  }
  const sheet = mode === 'sheet' || (mode === 'auto' && openedCompact);
  // Open-state props only when given, so a DialogTrigger around the Dialog keeps the state.
  const state = {};
  if (isOpen !== undefined) state.isOpen = isOpen;
  if (defaultOpen !== undefined) state.defaultOpen = defaultOpen;
  if (ownState) {
    state.onOpenChange = (next) => {
      setOwnOpen(next);
      if (onOpenChange !== undefined) onOpenChange(next);
    };
  } else if (onOpenChange !== undefined) state.onOpenChange = onOpenChange;
  const Content = sheet ? SheetContent : AriaDialog;
  const dialog = (
    <Content {...rest} ref={markerRef} role={role === 'alertdialog' ? 'alertdialog' : 'dialog'} className={cx('pklnx-dialog', sheet ? 'pklnx-dialog--sheet' : 'pklnx-dialog--dialog', className)}>
      {({ close }) => (
        <>
          <div className="pklnx-dialog__header">
            <Heading slot="title" className="pklnx-dialog__title">{title}</Heading>
            {hideCloseButton ? null : <Button variant="plain" icon={<XIcon />} aria-label={closeLabel || strings.close} onPress={close} className="pklnx-dialog__close" />}
          </div>
          <div className="pklnx-dialog__body">{render(children, close)}</div>
          {actions !== undefined && actions !== null ? <div className="pklnx-dialog__actions">{render(actions, close)}</div> : null}
        </>
      )}
    </Content>
  );
  if (sheet) {
    return (
      <SheetOverlay
        {...state}
        position="bottom"
        preventDismissal={isKeyboardDismissDisabled}
        shouldCloseOnInteractOutside={isDismissable ? undefined : () => false}
        className="pklnx-sheet-overlay"
      >
        <SheetBackdrop className="pklnx-scrim pklnx-sheet-backdrop" />
        <Sheet className="pklnx-sheet">{dialog}</Sheet>
      </SheetOverlay>
    );
  }
  return (
    <ModalOverlay {...state} isDismissable={isDismissable} isKeyboardDismissDisabled={isKeyboardDismissDisabled} className="pklnx-scrim pklnx-modal-overlay">
      <Modal className="pklnx-modal">{dialog}</Modal>
    </ModalOverlay>
  );
});
