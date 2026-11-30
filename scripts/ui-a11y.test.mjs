// Accessible names of the component library (pklnx/design-system-legacy#92, plan "Tests", Parts 2 to 7): every
// exported component renders with its fixtures (scripts/ui-fixtures.mjs; overlays closed and open); every
// element with an interactive role in the document has a non-empty accessible name; React Aria and React log no warning; and the
// fixture list is the list of exported components, so a new component without a fixture fails.
// Runs the built ui/index.js, what the package ships.
import { colorSchemeMedia } from './ui-dom.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import React from 'react';
import { render } from '@testing-library/react';
import { queryAllByRole } from '@testing-library/dom';
import * as ui from '../ui/index.js';
import { fixtures } from './ui-fixtures.mjs';
import { iconComponentName } from './ui-build.mjs';

const h = React.createElement;
const ICONS = JSON.parse(readFileSync(new URL('../src/ui/icons.list.json', import.meta.url), 'utf8'));
const NAMED_ICONS = ICONS.map(iconComponentName);
// The roles a user operates or that name a group of controls; a progress bar and a region (the toast region, a
// landmark) need a name too.
const ROLES = ['button', 'link', 'radio', 'radiogroup', 'checkbox', 'switch', 'textbox', 'searchbox', 'combobox', 'listbox', 'option', 'menu', 'menuitem', 'menuitemradio', 'menuitemcheckbox', 'tab', 'tablist', 'slider', 'spinbutton', 'grid', 'gridcell', 'row', 'treeitem', 'dialog', 'alertdialog', 'img', 'group', 'toolbar', 'progressbar', 'region'];
const components = Object.keys(ui).filter((n) => /^[A-Z]/.test(n) && !NAMED_ICONS.includes(n)).sort();

// Renders `element` with console.warn and console.error recorded; returns { container, logged }.
function renderLogged(element) {
  const logged = [];
  const { warn, error } = console;
  console.warn = (...a) => logged.push(`warn: ${a.join(' ')}`);
  console.error = (...a) => logged.push(`error: ${a.join(' ')}`);
  try {
    return { ...render(element), logged };
  } finally {
    console.warn = warn;
    console.error = error;
  }
}

test('ui-a11y: the fixture list is the list of exported components', () => {
  assert.ok(components.includes('Button') && components.includes('SegmentedControl'), 'the exports are read');
  assert.deepEqual(Object.keys(fixtures(ui, h)).sort(), components);
  // Every named icon export is a name of the list, and every name has its export.
  assert.deepEqual(Object.keys(ui).filter((n) => /Icon$/.test(n) && n !== 'Icon').sort(), [...NAMED_ICONS].sort());
});

for (const [name, list] of Object.entries(fixtures(ui, h))) {
  test(`ui-a11y: ${name}: every interactive element has an accessible name, and nothing is logged`, () => {
    for (const [i, fixture] of list.entries()) {
      colorSchemeMedia.dark = false;
      const { baseElement, logged, unmount } = renderLogged(fixture());
      // The whole document: an open overlay lies in a portal outside the container.
      let count = 0;
      for (const role of ROLES) {
        const all = queryRole(baseElement, role);
        const named = queryRole(baseElement, role, /\S/);
        count += all.length;
        assert.equal(named.length, all.length, `${name} fixture ${i}: ${all.length - named.length} of ${all.length} elements with role ${role} have no accessible name`);
      }
      // A Card, an AppHeader and a loaded Skeleton hold what they are given; an icon or an avatar without a label is
      // decorative and hidden; a Notification without an action is text in a live region; skeleton shapes are hidden.
      assert.ok(count > 0 || ['Card', 'Icon', 'Avatar', 'AppHeader', 'Notification', 'Skeleton', 'SkeletonShape'].includes(name), `${name} fixture ${i}: no interactive element rendered`);
      for (const svg of baseElement.querySelectorAll('svg:not([aria-label])')) assert.equal(svg.getAttribute('aria-hidden'), 'true', `${name} fixture ${i}: an icon without a label is hidden`);
      assert.deepEqual(logged, [], `${name} fixture ${i}: logged`);
      unmount();
    }
  });
}

test('ui-a11y: every named icon with a label is an image with that name; without a label it is hidden', () => {
  for (const icon of ICONS) {
    const C = ui[iconComponentName(icon)];
    const { container, unmount } = render(h('div', null, h(C, { label: `Symbol ${icon}` }), h(C)));
    assert.equal(queryRole(container, 'img', `Symbol ${icon}`).length, 1, `${icon}: one image named "Symbol ${icon}"`);
    const svgs = container.querySelectorAll('svg');
    assert.equal(svgs.length, 2);
    assert.equal(svgs[1].getAttribute('aria-hidden'), 'true', `${icon}: hidden without a label`);
    unmount();
  }
});

// The elements of `role` in container (hidden ones excluded), with an accessible name that matches `name`.
function queryRole(container, role, name) {
  return queryAllByRole(container, role, name === undefined ? {} : { name: typeof name === 'string' ? name : (n) => name.test(n) });
}
