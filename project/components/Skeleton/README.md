# Skeleton

The library's loading placeholders (`@pklnx/design-system/ui`, #4 part 6): the shape of a list or a card while its content loads.

- `Skeleton` is the container. While `isLoading` (default true) it is `aria-busy="true"`, says „Wird geladen“ / „Loading“ to assistive technology (visually hidden; `label` overrides it) and draws `shapes`, hidden from assistive technology. Once `isLoading` is false it draws its children in the same element, without `aria-busy`, so a screen reader reads what came.
- `SkeletonShape`: `variant` `text` (default; `lines` lines, the last one 60 % wide), `circle` (32px, an avatar) or `rect` (100 % x 80px, an image or a card); `width` and `height` as px numbers or CSS lengths. Always hidden from assistive technology.
- Look (plan A5): the shapes in `fill`, text lines with radius 8px, a rect with radius 12px, a circle round; they pulse gently (1.6s there and back); under reduced motion they stand still. The shapes are exempt from contrast (hidden, plan A5).
- For a list, a card or a reading pane that loads: the shapes show where the content will be. A short wait without a layout is a Spinner.
- The ref reaches the container; a shape's ref its element (or the group of lines).
