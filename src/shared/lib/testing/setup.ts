// Loaded before every test file (see vite.config.ts): adds the DOM matchers
// (toBeInTheDocument, toHaveTextContent...) and unmounts after each test.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

afterEach(() => {
  cleanup();
});

// jsdom has no ResizeObserver; Radix menus measure their trigger with it.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// No test opens a real realtime socket: pages get one that never connects.
vi.mock("socket.io-client", () => {
  const socket = {
    on: () => socket,
    off: () => socket,
    connect: () => socket,
    disconnect: () => socket,
  };
  return { io: () => socket };
});

// Nor the pointer capture and scrolling Radix Select uses to open its list
// and bring the chosen item into view.
Element.prototype.hasPointerCapture ??= () => false;
// Sonner captures the pointer when a toast is pressed (to swipe it away).
Element.prototype.setPointerCapture ??= () => {};
Element.prototype.releasePointerCapture ??= () => {};
Element.prototype.scrollIntoView ??= () => {};
