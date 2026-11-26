import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, beforeAll, expect, test } from "vitest";
import { i18n } from "@/shared/i18n";
import { LanguageSwitcher } from "./LanguageSwitcher";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});
afterAll(async () => {
  await i18n.changeLanguage("vi");
});

test("short: the code on the button; the menu lists each language under its own name", async () => {
  const user = userEvent.setup();
  render(<LanguageSwitcher short />);
  const button = screen.getByRole("button", { name: "Ngôn ngữ: VI" });
  expect(button).toHaveTextContent("VI");

  button.focus();
  await user.keyboard("{Enter}");
  expect(screen.getByRole("menuitemradio", { name: /Tiếng Việt/ })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  expect(screen.getByRole("menuitemradio", { name: /English/ })).toHaveAttribute(
    "aria-checked",
    "false",
  );
});

test("picking a language switches to it", async () => {
  const user = userEvent.setup();
  render(<LanguageSwitcher />);
  const button = screen.getByRole("button", { name: "Ngôn ngữ: Tiếng Việt" });
  button.focus();
  await user.keyboard("{Enter}");
  await user.click(screen.getByRole("menuitemradio", { name: /English/ }));
  expect(i18n.resolvedLanguage).toBe("en");
  expect(screen.getByRole("button", { name: "Language: English" })).toBeInTheDocument();
});
