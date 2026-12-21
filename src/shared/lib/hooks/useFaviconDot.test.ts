import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";
import { useFaviconDot } from "./useFaviconDot";

let icon: HTMLLinkElement;

beforeEach(() => {
  icon = document.createElement("link");
  icon.rel = "icon";
  icon.type = "image/svg+xml";
  icon.setAttribute("href", "/favicon.svg");
  document.head.append(icon);
});

afterEach(() => {
  icon.remove();
});

test("the favicon carries a dot while there is something to do, and loses it after", () => {
  const { rerender, unmount } = renderHook(({ on }) => useFaviconDot(on), {
    initialProps: { on: false },
  });
  expect(icon.getAttribute("href")).toBe("/favicon.svg");

  rerender({ on: true });
  expect(icon.getAttribute("href")).toBe("/favicon-dot.svg");

  rerender({ on: false });
  expect(icon.getAttribute("href")).toBe("/favicon.svg");

  rerender({ on: true });
  unmount();
  expect(icon.getAttribute("href")).toBe("/favicon.svg");
});
