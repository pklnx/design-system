# AccountSwitcher

The library's account switcher (`@pklnx/design-system/ui`, #4 part 5; draft variant A): a card button with the chosen account that opens a menu of the accounts.

- `accounts`: `{ id, name, count?, initials? }`. `value` is the chosen account's `id`, or `null` for all accounts (`defaultValue` uncontrolled); `onChange` reports a new choice. Remembering it is the app's job.
- The menu (the library's `Menu`, part 3): „Alle Konten“ (`allAccounts={false}` leaves it out; `allCount` is its count on the card), the accounts, a separator and „Konto hinzufügen“ (shown when `onAddAccount` is given; it runs on its press). One choice at a time: the chosen entry carries the check mark. The labels are German or English after the locale; `allAccountsLabel`, `accountsLabel` (the name of the group of accounts) and `addAccountLabel` override them.
- Look (plan A5): the card is `surface` with radius-xl and the card shadow, padding 10px 12px; the tile 30px with radius 9px, the initials (or the users icon for all accounts) `on-accent` on the `accent`; the name `text` at weight 600, the count `text-secondary`, a chevron. Under the pointer the card lies on `highlight`. The 2px `focus` ring lies outside the card; the menu entries draw it inside.
- Keyboard (React Aria): Enter, Space or ArrowDown on the card opens the menu; the arrow keys move, Home and End jump, typing letters moves to the next account; Enter or Space chooses and closes; Escape closes; the focus returns to the card.
- Its place is the top of the sidebar. The card's accessible name is the chosen account and its count („Privat 12“).
- The ref reaches the card button.
