# Logo

The brand as inline SVG: `wordmark` (pklnx✦space, the star as its dot), `mark` (three stacked plates) or `lockup` (the plates in front of the wordmark).

- The wordmark is set in IBM Plex Mono SemiBold and converted to paths, at a pitch of 0.59 em. The star is the dot between `pklnx` and `space`: 0.42 em wide, its centre 0.19 em above the baseline.
- The lockup: the plates 1.6 em wide, centred 0.375 em above the baseline, 0.575 em before the pen of the `p` (the visible gap to the `p` is 0.644 em).
- The text follows CSS `color` (default `text-primary`). The dot and the plates are always `star`, except with `mono`.
- Height in px through `height` (default 40 for the wordmark, 48 for the mark and the lockup). Minimum height: wordmark 16px, lockup 24px, mark 16px painted. `height` is the box height, and the mark paints 50.4 of its 64 units, so the mark needs `height` 20.32 (about 20.3) for 16px painted.
- Clear space all around: the height of the dot (42 of the wordmark's 94 units, 0.42 em: 0.45 × the wordmark's height, 0.31 × the lockup's); around the mark a quarter of its painted width. All rules: card `LogoUsage`.
- For files (email, print, social) use the SVGs from the Logos group, not the inline SVG.
- The consumer only provides the height and, if needed, a `title` for screen readers.
