// A jsdom window as the globals of a `node --test` process, for the tests of the component library
// (design-system #92, part 2: scripts/ui-*.test.mjs). No browser and no network: jsdom only parses
// and runs what the tests render. Import it first, before react-dom, @testing-library/* or ui/, so
// those modules see the DOM when they load:
//
//   import { colorSchemeMedia } from './ui-dom.mjs';
//   import { render } from '@testing-library/react';
//
// It sets window, document, navigator, CSS (React Aria's getMetaValue reads it), every HTML*, SVG*
// and *Event constructor of the window, MutationObserver, getComputedStyle and requestAnimationFrame;
// a matchMedia stub whose (prefers-color-scheme: dark) and other queries the tests switch
// (colorSchemeMedia, media); Element.prototype.scrollTo and scrollIntoView; an IntersectionObserver that never reports (jsdom has none and no layout;
// React Aria's Sheet observes its content to close it once it is swiped out of view); and React's act
// environment. After each test of the importing file the rendered trees are unmounted and the stubs are
// reset.
// It never sets NODE_ENV: React Aria skips its pressable <style> under NODE_ENV=test (plan A8), so
// the tests must run with the value the consumer's bundle has, which is not `test`.
import { afterEach } from 'node:test';
import { JSDOM } from 'jsdom';

export const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
const { window } = dom;

const define = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true, enumerable: false });
const NAMES = /^(HTML\w*Element|SVG\w*Element|\w*Event|Event\w*|Node|NodeList|NodeFilter|Element|Text|Comment|Document|DocumentFragment|ShadowRoot|Range|Selection|DOMRect|DOMParser|MutationObserver|MutationRecord|CustomElementRegistry|CSSStyleDeclaration|DataTransfer|File|FileList|Blob|HTMLCollection|getComputedStyle|requestAnimationFrame|cancelAnimationFrame|getSelection|CSS)$/;
for (const name of Object.getOwnPropertyNames(window)) {
  if (NAMES.test(name) && window[name] !== undefined) define(name, typeof window[name] === 'function' && /^[a-z]/.test(name) ? window[name].bind(window) : window[name]);
}
define('window', window);
define('document', window.document);
define('navigator', window.navigator);
define('IS_REACT_ACT_ENVIRONMENT', true);

// matchMedia: jsdom has none. `(prefers-color-scheme: dark)` follows colorSchemeMedia.dark; any other
// query matches when media.set(query, true) switched it on (compared without spaces), else not.
// Listeners of either API (addEventListener, addListener) are called on a switch of their query.
const lists = new Set();
export const colorSchemeMedia = {
  dark: false,
  set(dark) {
    this.dark = dark;
    for (const l of lists) l.notify();
  },
};
const squash = (query) => String(query).replace(/\s+/g, '');
export const media = {
  on: new Set(),
  set(query, matches) {
    if (matches) this.on.add(squash(query));
    else this.on.delete(squash(query));
    for (const l of lists) l.notify(squash(query));
  },
};
const DARK = /\(\s*prefers-color-scheme\s*:\s*dark\s*\)/;
function matchMedia(query) {
  const listeners = new Set();
  const mql = {
    media: query,
    get matches() { return DARK.test(query) ? colorSchemeMedia.dark : media.on.has(squash(query)); },
    onchange: null,
    addEventListener: (type, fn) => { if (type === 'change') listeners.add(fn); },
    removeEventListener: (type, fn) => { if (type === 'change') listeners.delete(fn); },
    addListener: (fn) => listeners.add(fn),
    removeListener: (fn) => listeners.delete(fn),
    dispatchEvent: () => true,
    notify(changed) {
      if (changed === undefined ? !DARK.test(query) : squash(query) !== changed) return;
      const event = { matches: mql.matches, media: query };
      for (const fn of listeners) fn.call(mql, event);
      if (typeof mql.onchange === 'function') mql.onchange.call(mql, event);
    },
  };
  lists.add(mql);
  return mql;
}
window.matchMedia = matchMedia;
define('matchMedia', matchMedia);

// Element scrolling: jsdom has no Element.prototype.scrollTo and scrollIntoView (React Aria's collections
// scroll the focused item into view). scrollTo sets scrollTop and scrollLeft; scrollIntoView does nothing.
const ElementProto = window.Element.prototype;
if (typeof ElementProto.scrollTo !== 'function') {
  ElementProto.scrollTo = function scrollTo(x, y) {
    const to = x !== null && typeof x === 'object' ? x : { left: x, top: y };
    if (Number.isFinite(to.top)) this.scrollTop = to.top;
    if (Number.isFinite(to.left)) this.scrollLeft = to.left;
  };
}
if (typeof ElementProto.scrollIntoView !== 'function') ElementProto.scrollIntoView = function scrollIntoView() {};

// IntersectionObserver: observes nothing and never calls back (jsdom lays nothing out).
class IntersectionObserver {
  constructor(callback, options = {}) {
    this.callback = callback;
    this.root = options.root ?? null;
    this.rootMargin = options.rootMargin ?? '0px';
    this.thresholds = [].concat(options.threshold ?? 0);
  }
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() { return []; }
}
window.IntersectionObserver = IntersectionObserver;
define('IntersectionObserver', IntersectionObserver);

// After every test: unmount what @testing-library/react rendered (imported lazily, so this module
// stays the first one to load), reset the system theme and drop data-theme from <html>.
afterEach(async () => {
  const { cleanup } = await import('@testing-library/react');
  cleanup();
  colorSchemeMedia.dark = false;
  media.on.clear();
  window.document.documentElement.removeAttribute('data-theme');
});
