// Tabs (plan, part 5): React Aria `Tabs`, `TabList`, `Tab` and `TabPanel`. A tab is a label, with an
// optional icon before it, in `pklnx-control` type; an unselected tab is `text-secondary` (`text` under the
// pointer), the selected one `text` with weight 600 and the 2px `accent` indicator below it (the tab
// indicator of plan A5; 3:1 and more on every ground around it). The focus ring lies outside the tab (a
// control, plan A5), and the tabs keep 4px between them, so it never reaches the next one.
// Keyboard (React Aria): Tab moves into the list onto the selected tab and on to its panel; the arrow keys
// move between tabs and select (`keyboardActivation="manual"`: Enter or Space selects), Home and End jump.
// The TabList needs `aria-label` or `aria-labelledby`.
// Refs: forwardRef on Tabs, TabList, Tab and TabPanel (React 18.3 and 19).
import { forwardRef } from 'react';
import { Tab as AriaTab, TabList as AriaTabList, TabPanel as AriaTabPanel, Tabs as AriaTabs } from 'react-aria-components';
import { cx } from './internal/cx.js';
import { useAriaStyleMarker } from './internal/useAriaStyleMarker.js';

export const Tabs = /* @__PURE__ */ forwardRef(function Tabs({ className, children, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  return <AriaTabs {...rest} ref={markerRef} className={cx('pklnx-tabs', className)}>{children}</AriaTabs>;
});

export const TabList = /* @__PURE__ */ forwardRef(function TabList({ className, children, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  return <AriaTabList {...rest} ref={markerRef} className={cx('pklnx-tab-list', className)}>{children}</AriaTabList>;
});

export const Tab = /* @__PURE__ */ forwardRef(function Tab({ icon, className, children, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  return (
    <AriaTab {...rest} ref={markerRef} className={cx('pklnx-tab', className)}>
      {icon ? <span className="pklnx-tab__icon" aria-hidden="true">{icon}</span> : null}
      <span className="pklnx-tab__label">{children}</span>
    </AriaTab>
  );
});

export const TabPanel = /* @__PURE__ */ forwardRef(function TabPanel({ className, children, ...rest }, ref) {
  const markerRef = useAriaStyleMarker(ref);
  return <AriaTabPanel {...rest} ref={markerRef} className={cx('pklnx-tab-panel', className)}>{children}</AriaTabPanel>;
});
