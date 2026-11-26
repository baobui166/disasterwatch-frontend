// Loaded before every test file (see vite.config.ts): adds the DOM matchers
// (toBeInTheDocument, toHaveTextContent...) and unmounts after each test.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(() => {
  cleanup();
});

// jsdom has no ResizeObserver; Radix menus measure their trigger with it.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
