# Avatar

The library's avatar (`@pklnx/design-system/ui`, #4 part 5): a person's or an account's initials.

- `name` gives the initials (the first letters of its first two words, „Robert Pöhler“ → „RP“); `initials` sets them.
- With `aria-label` the avatar is an image with that name; without it, it is hidden from assistive technology, for an avatar next to the name it shows.
- Look (plan A5): the initials `on-accent` (weight 600) on the `accent`, round; `size` `m` 32px (default), `l` 40px (the header of a menu).
- The ref reaches the element.
