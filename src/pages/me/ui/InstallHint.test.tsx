import { render, screen } from "@testing-library/react";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { i18n } from "@/shared/i18n";
import { InstallHint } from "./InstallHint";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const standalone = (matches: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: matches && query === "(display-mode: standalone)",
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));

test("in the browser, suggests adding the app to the home screen", () => {
  standalone(false);
  render(<InstallHint />);
  expect(
    screen.getByText("Thêm DisasterWatch vào màn hình chính để dùng được khi mất mạng."),
  ).toBeInTheDocument();
});

test("hidden once opened from the home screen", () => {
  standalone(true);
  const { container } = render(<InstallHint />);
  expect(container).toBeEmptyDOMElement();
});
