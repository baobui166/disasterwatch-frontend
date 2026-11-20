import { render, screen } from "@testing-library/react";
import { beforeAll, expect, test } from "vitest";
import { i18n } from "@/shared/i18n";
import { LanguageSwitcher } from "./LanguageSwitcher";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

test("shows each language's own name by default", () => {
  render(<LanguageSwitcher />);
  expect(screen.getByRole("option", { name: "Tiếng Việt" })).toBeInTheDocument();
  expect(screen.getByRole("option", { name: "English" })).toBeInTheDocument();
});

test("short: the codes only, to leave room for the app name on a phone", () => {
  render(<LanguageSwitcher short />);
  expect(screen.getByRole("option", { name: "VI" })).toBeInTheDocument();
  expect(screen.getByRole("option", { name: "EN" })).toBeInTheDocument();
  expect(screen.getByRole("combobox", { name: "Ngôn ngữ" })).toBeInTheDocument();
});
