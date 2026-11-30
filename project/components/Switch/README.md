# Switch

The library's switch (`@pklnx/design-system/ui`, #92 part 4) on React Aria `SwitchField` and `SwitchButton`: an on/off setting that takes effect at once.

- The label is the children; without one, `aria-label`. `isSelected` and `onChange` or `defaultSelected`; `description` below the label, linked to the switch.
- Keyboard: Space toggles it; a press on the track or the label too.
- Look (plan A5, „Switch“; Q-P4): a 40 × 24px track, `control-border` when off (3:1 on the ground) and the `accent` when on; the thumb is `on-accent` on both (dark 4.55 on the off track, 6.79 on the on track) with `shadow-control`. The 2px `focus` ring lies outside the track. Disabled at 40 %. 44px rows on a touch screen.
- For settings that apply at once („Bilder automatisch laden“). A choice that is saved with a form is a Checkbox.
- The ref reaches the root element.
