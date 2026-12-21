import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => {
  cleanup();
});

// jsdom does no layout, so every element measures 0x0 and the virtualized list would render no
// rows. Give elements a fixed box: a 320px-tall scroller whose rows are 44px high.
Object.defineProperties(HTMLElement.prototype, {
  offsetHeight: { configurable: true, get: () => 44 },
  offsetWidth: { configurable: true, get: () => 300 },
  clientHeight: { configurable: true, get: () => 320 },
  clientWidth: { configurable: true, get: () => 300 },
});
Element.prototype.getBoundingClientRect = () => ({
  x: 0,
  y: 0,
  top: 0,
  left: 0,
  right: 300,
  bottom: 44,
  width: 300,
  height: 44,
  toJSON: () => ({}),
});
