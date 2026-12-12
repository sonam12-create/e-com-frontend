import '@testing-library/jest-dom/vitest';

import { cleanup, configure } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, vi } from 'vitest';

import { __resetClientForTests } from '@/api/client';

import { server } from './server';

// Full-route renders (header, footer, lazy pages) can take over 1 s under a loaded test run.
configure({ asyncUtilTimeout: 3000 });

// jsdom has no ResizeObserver; Radix (radio group, select) measures with it.
function noop() {
  return undefined;
}
class ResizeObserverStub {
  observe = noop;
  unobserve = noop;
  disconnect = noop;
}
vi.stubGlobal('ResizeObserver', ResizeObserverStub);

// Radix Select uses pointer capture and scrollIntoView, which jsdom lacks.
Object.assign(Element.prototype, {
  hasPointerCapture: () => false,
  setPointerCapture: noop,
  releasePointerCapture: noop,
  scrollIntoView: noop,
});

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});
afterEach(() => {
  cleanup();
  server.resetHandlers();
  __resetClientForTests();
});
afterAll(() => {
  server.close();
});
