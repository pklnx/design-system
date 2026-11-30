# TagGroup

The library's tags (`@pklnx/design-system/ui`, #4 part 6) on React Aria `TagGroup`, `TagList` and `Tag`: labels of a message or a file („Rechnung“, „Steuer 2026“), removable or selectable as filters.

- `TagGroup` holds the `Tag`s and needs `label`, `aria-label` or `aria-labelledby`; `description` adds a help text below. `Tag` needs an `id`; `textValue` names a tag whose label is not a string.
- Removing: with `onRemove(keys)` every tag carries an x (React Aria's label „Entfernen“ / „Remove“, named after its tag), and Delete or Backspace removes the focused tag. Removing the tag from the list is the app's job. `renderEmptyState` shows what is left without tags.
- Selecting: `selectionMode` (`single` or `multiple`), `selectedKeys` and `onSelectionChange`, or `defaultSelectedKeys`; `disabledKeys` or `isDisabled` on a tag.
- Look (plan A5): a pill 24px high, padding 2px 10px, Inter 13px at weight 600 (`pklnx-footnote`), `tag` on its own `tag-fill`, 6px between tags. A selected tag is filled with the `accent`, its label `on-accent`. The x is 18px, in the tag's colour. The 2px `focus` ring lies outside the tag. Disabled at 40 %. 32px tags on a touch screen.
- Keyboard (React Aria): Tab enters the group at a tag; ArrowLeft and ArrowRight move, Home and End jump; Delete or Backspace removes (with `onRemove`); Space selects (with `selectionMode`). The x is out of the tab order and takes no keyboard focus (the pointer uses it); Tab from a tag leaves the group.
- In the light theme `tag-fill` is the lavender of the page ground, so on the ground a tag shows as coloured text; on a surface (a card, a row) it is a pill.
- The ref reaches the group element; a tag's ref its element.
