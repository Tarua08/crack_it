/**
 * Vitest global test setup file.
 *
 * Loaded before every test file via vitest.config.js `setupFiles`.
 * Sets up jest-dom matchers and mocks browser APIs that jsdom
 * does not implement.
 */

import '@testing-library/jest-dom';

// ── Mock window.matchMedia ───────────────────────────────────────────
// jsdom does not implement matchMedia, but many UI components and
// libraries (e.g., Tailwind dark-mode detection) rely on it.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),    // deprecated but still used by some libs
    removeListener: vi.fn(), // deprecated but still used by some libs
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// ── Mock IntersectionObserver ────────────────────────────────────────
// Used by lazy-loading images, infinite scroll, animations, etc.
class MockIntersectionObserver {
  constructor(callback) {
    this.callback = callback;
    this.entries = [];
  }

  observe() {
    return null;
  }

  unobserve() {
    return null;
  }

  disconnect() {
    return null;
  }
}

Object.defineProperty(window, 'IntersectionObserver', {
  writable: true,
  value: MockIntersectionObserver,
});

// ── Mock ResizeObserver ──────────────────────────────────────────────
// Used by recharts and other layout-dependent components.
class MockResizeObserver {
  observe() {
    return null;
  }

  unobserve() {
    return null;
  }

  disconnect() {
    return null;
  }
}

Object.defineProperty(window, 'ResizeObserver', {
  writable: true,
  value: MockResizeObserver,
});

// ── Mock scrollTo ────────────────────────────────────────────────────
// jsdom does not implement scrollTo.
window.scrollTo = vi.fn();

// ── Mock localStorage ────────────────────────────────────────────────
// jsdom provides a basic localStorage, but we make sure it's available.
if (!window.localStorage) {
  const store = {};
  Object.defineProperty(window, 'localStorage', {
    value: {
      getItem: (key) => store[key] ?? null,
      setItem: (key, value) => { store[key] = String(value); },
      removeItem: (key) => { delete store[key]; },
      clear: () => { Object.keys(store).forEach((key) => delete store[key]); },
    },
  });
}
